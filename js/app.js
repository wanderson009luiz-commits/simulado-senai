// Torque · Simulado SENAI — telas e navegação. Regras ficam em engine.js; dados em data/.
import { NOTA_MINIMA, montarSimulado, montarTreino, prepararQuestao, corrigir, registrar, estatisticas, prontidao, segundosRestantes, formatarTempo, fmtNum, lerNumero, embaralhar, paraRevisar, planoDiario, chaveDia, sequenciaDias, enxugarHistorico } from './engine.js?v=dev';
import { AREAS, PESOS_GERAIS, TIPOS_SIMULADO, GERADAS } from './areas.js?v=dev';
import { LETRAS, aplicarBarras, avisar, barra, esc, medidor, nomeArea, pctTxt, tela, voltar } from './ui.js?v=dev';
import { htmlBoletim } from './boletim.js?v=dev';
import { telaResumo, telaResumos } from './tela-resumo.js?v=dev';
import { acaoOficina, telaCaso, telaLista } from './tela-oficina.js?v=dev';
import { BANCO } from './banco.js?v=dev';
import { GERADORES, gerarQuestao, valorPaquimetro, valorMicrometro, RES_PAQUIMETRO } from './geradores.js?v=dev';
import { svgFigura, svgPaquimetro, svgMicrometro } from './figuras.js?v=dev';
import './geradores-extra.js?v=dev';
import { carregar, salvar, exportar, importar, estadoNovo } from './storage.js?v=dev';
import { PRATICA, GERAIS } from '../data/pratica.js?v=dev';
import { BARALHOS } from '../data/cartoes.js?v=dev';

const VERSAO = 'dev';
const app = document.getElementById('app');
let estado = carregar();
let relogio = null;
let bancada = null; // leitura de instrumento em andamento (não precisa sobreviver ao recarregar)
let sequencia = null; // jogo "monte a sequência" da prova prática
let flip = { deck: null, i: 0, virado: false, ordem: [] };

function guardar() {
  if (!salvar(estado)) avisar('Não consegui salvar no aparelho. Baixe uma cópia em "Meu desempenho".');
}

function ir(rota) {
  if (location.hash === rota) render();
  else location.hash = rota;
}

// Toda resposta passa por aqui: domínio, revisão espaçada e contagem do dia.
function anotar(id, ok, agora = Date.now()) {
  estado.progresso = registrar(estado.progresso, id, ok, agora);
  const dia = chaveDia(agora);
  estado.dias[dia] = (estado.dias[dia] ?? 0) + 1;
}

// Tempo em cada questão do simulado, contado só com a tela à mostra.
let vendo = null;
function fecharTempo() {
  const s = estado.simulado;
  if (s && vendo && vendo.sim === s.inicio) {
    s.tempos ??= Array(s.questoes.length).fill(0);
    s.tempos[vendo.i] = (s.tempos[vendo.i] ?? 0) + (Date.now() - vendo.desde) / 1000;
  }
  vendo = null;
}
function abrirTempo() {
  const s = estado.simulado;
  if (s && document.visibilityState !== 'hidden') vendo = { sim: s.inicio, i: s.atual, desde: Date.now() };
}

// Plano do dia: a meta é fixada na primeira olhada do dia, para não andar enquanto se estuda.
function planoDeHoje() {
  const hoje = chaveDia();
  const feitas = estado.dias[hoje] ?? 0;
  const vistas = BANCO.filter((q) => estado.progresso[q.id]).length;
  const revisar = paraRevisar(BANCO, estado.progresso).length;
  const plano = planoDiario({ dataProva: estado.prefs.dataProva, novas: BANCO.length - vistas, revisar });
  const guardada = estado.prefs.metaDia;
  let meta = guardada?.dia === hoje && guardada.data === estado.prefs.dataProva ? guardada.meta : null;
  if (meta == null) {
    meta = plano?.meta || 20;
    estado.prefs.metaDia = { dia: hoje, data: estado.prefs.dataProva, meta };
    guardar();
  }
  return { feitas, meta, revisar, dias: plano?.dias ?? null, seguidos: sequenciaDias(estado.dias) };
}

// A parte do cartão "Hoje" que muda com a data (o campo de data fica fora, para o seletor não fechar).
function htmlPlano() {
  const p = planoDeHoje();
  // p.dias conta os dias de estudo que restam, incluindo hoje (1 = a prova é hoje).
  let prazo = 'Informe a data da prova para receber uma meta diária.';
  if (p.dias === 0) prazo = 'A data informada já passou. Atualize quando marcar a nova.';
  else if (p.dias === 1) prazo = 'A prova é hoje: revise o que errou e faça com calma.';
  else if (p.dias === 2) prazo = 'A prova é amanhã: revise os erros e durma bem.';
  else if (p.dias > 2) prazo = `Faltam ${p.dias - 1} dias para a prova.`;
  return `<p><strong>${p.feitas}</strong> de ${p.meta} questões · ${p.seguidos} ${p.seguidos === 1 ? 'dia seguido' : 'dias seguidos'}</p>
    ${barra((p.feitas / p.meta) * 100, p.feitas >= p.meta ? 'ok' : '')}
    <p class="nota">${prazo}</p>
    ${p.revisar ? `<div class="acoes"><button class="btn" data-acao="revisao-dia">Revisão do dia (${p.revisar})</button></div>` : ''}`;
}

function htmlHoje() {
  return `<section class="cartao hoje"><h2>Hoje</h2>
      <div id="plano">${htmlPlano()}</div>
      <label class="data-prova">Data da prova <input type="date" id="data-prova" value="${esc(estado.prefs.dataProva)}"></label>
    </section>`;
}

// ---------- Início ----------
function rInicio() {
  const stats = estatisticas(BANCO, estado.progresso);
  const pront = prontidao(stats, PESOS_GERAIS);
  const vistas = Object.values(stats).reduce((s, x) => s + x.vistas, 0);
  const erros = Object.values(stats).reduce((s, x) => s + x.erradas, 0);
  const ultimo = estado.historico[0];
  const continuar = estado.simulado
    ? `<a class="faixa faixa-alerta" href="#/prova"><strong>Simulado em andamento</strong><span>Continuar · ${formatarTempo(segundosRestantes(estado.simulado))} restantes</span></a>`
    : '';
  tela(`
    <section class="hero">
      <div class="hero-txt">
        <p class="sobre">Certificação por competência</p>
        <h1>Técnico em Manutenção Automotiva</h1>
        <p>${BANCO.length} questões no estilo da prova escrita do SENAI, cálculos infinitos, leitura de paquímetro e micrômetro, oficina virtual de diagnóstico e roteiros da prova prática.</p>
      </div>
      <div class="hero-med">${medidor(pront, 'Prontidão')}<p class="med-rot">Prontidão · meta ${NOTA_MINIMA}%</p></div>
    </section>
    ${continuar}
    ${htmlHoje()}
    <div class="numeros">
      <div><strong>${vistas}</strong><span>questões vistas</span></div>
      <div><strong>${ultimo ? pctTxt(ultimo.pct) : '—'}</strong><span>último simulado</span></div>
      <div><strong>${erros}</strong><span>erradas</span></div>
    </div>
    <nav class="ladrilhos" aria-label="O que você quer fazer">
      <a class="ladrilho destaque" href="#/simulados"><span class="ic">⏱</span><strong>Fazer simulado</strong><small>20 questões, 2 horas, nota mínima 60%</small></a>
      <a class="ladrilho" href="#/treino"><span class="ic">◎</span><strong>Treinar por assunto</strong><small>Com explicação na hora</small></a>
      <a class="ladrilho" href="#/erros"><span class="ic">↺</span><strong>Revisar erros</strong><small>${erros} ${erros === 1 ? 'questão errada' : 'questões erradas'}</small></a>
      <a class="ladrilho" href="#/bancada"><span class="ic">⌗</span><strong>Bancada de medição</strong><small>Paquímetro, micrômetro e cálculos</small></a>
      <a class="ladrilho destaque" href="#/oficina"><span class="ic">🔧</span><strong>Oficina virtual</strong><small>Diagnostique defeitos como na prática</small></a>
      <a class="ladrilho" href="#/pratica"><span class="ic">⚙</span><strong>Prova prática</strong><small>Roteiros e itens que reprovam</small></a>
      <a class="ladrilho" href="#/resumo"><span class="ic">≡</span><strong>Resumos</strong><small>O essencial e as pegadinhas</small></a>
      <a class="ladrilho" href="#/cartoes"><span class="ic">▣</span><strong>Cartões de memória</strong><small>Bornes, siglas, códigos, NRs</small></a>
      <a class="ladrilho" href="#/desempenho"><span class="ic">▤</span><strong>Meu desempenho</strong><small>Por área e histórico</small></a>
      <a class="ladrilho" href="#/info"><span class="ic">i</span><strong>Como é a prova</strong><small>Regras, critérios e dicas</small></a>
    </nav>`);
}

// ---------- Simulados ----------
function rSimulados() {
  const itens = Object.entries(TIPOS_SIMULADO).map(([k, t]) => `
    <button class="opcao-sim" data-acao="iniciar-sim" data-tipo="${k}">
      <strong>${esc(t.nome)}</strong><small>${esc(t.descricao)}</small></button>`).join('');
  tela(`${voltar()}<h1>Escolha o simulado</h1>
    <p class="nota">No simulado as respostas só aparecem no final, como na prova. Para aprender com explicação na hora, use <a href="#/treino">Treinar por assunto</a>.</p>
    <div class="lista-sim">${itens}</div>`, 'Simulados');
}

function iniciarSimulado(tipo) {
  const cfg = TIPOS_SIMULADO[tipo];
  if (!cfg) return;
  if (estado.simulado && !confirm('Já existe um simulado em andamento. Começar outro e descartar o atual?')) return;
  const extra = GERADAS[tipo] ?? { n: 0, tipos: [] };
  const tiposGerados = embaralhar(extra.tipos).slice(0, extra.n);
  const fixas = montarSimulado(BANCO, { total: cfg.total - tiposGerados.length, pesos: cfg.pesos, progresso: estado.progresso });
  const geradas = tiposGerados.map((t) => prepararQuestao(gerarQuestao(t, Math.random)));
  const questoes = embaralhar([...fixas, ...geradas]);
  estado.simulado = { tipo, inicio: Date.now(), duracaoMin: cfg.duracaoMin, questoes, respostas: Array(questoes.length).fill(null), marcadas: Array(questoes.length).fill(false), atual: 0 };
  guardar();
  ir('#/prova');
}

const TIPOS_Q = { situacao: 'Situação', afirmativas: 'Afirmativas', figura: 'Figura', calculo: 'Cálculo', sequencia: 'Sequência', associacao: 'Associação' };
const NIVEIS = { 1: 'fácil', 2: 'médio', 3: 'difícil' };

function blocoFigura(q, revelar) {
  if (!q.figura) return '';
  const corpo = svgFigura(q.figura, { destaque: revelar });
  if (q.figura.tipo === 'tabela') return `<div class="tabela-caixa">${corpo}</div>`;
  if (q.figura.tipo === 'paquimetro' || q.figura.tipo === 'micrometro') return `<div class="fig-caixa zoom-${estado.prefs.zoom}">${corpo}</div>${botoesZoom()}`;
  const ampla = !!estado.prefs.ampliar;
  return `<div class="fig-caixa${ampla ? ' ampla' : ''}">${corpo}</div><div class="zoom"><button data-acao="ampliar" aria-pressed="${ampla}">${ampla ? 'Reduzir figura' : 'Ampliar figura'}</button>${ampla ? '<span>Arraste para o lado.</span>' : ''}</div>`;
}

function cartaoQuestao(q, { escolhida = null, revelar = false, numero = '' } = {}) {
  const alts = q.alternativas.map((txt, i) => {
    let cls = 'alt';
    if (escolhida === i) cls += ' marcada';
    if (revelar && i === q.correta) cls += ' certa';
    if (revelar && escolhida === i && i !== q.correta) cls += ' errada';
    const com = revelar ? q.comentarios?.[i] : '';
    return `<button class="${cls}" data-acao="responder" data-i="${i}" ${revelar ? 'disabled' : ''} aria-pressed="${escolhida === i}">
      <span class="letra">${LETRAS[i]}</span><span><span class="alt-txt">${esc(txt)}</span>${com ? `<small class="coment">${esc(com)}</small>` : ''}</span></button>`;
  }).join('');
  const tipo = TIPOS_Q[q.tipo] ? `<span class="chip chip-tipo">${TIPOS_Q[q.tipo]}</span>` : '';
  const nivel = revelar ? `<span class="chip chip-nivel">${NIVEIS[q.nivel] ?? 'médio'}</span>` : '';
  return `<article class="questao">
    <p class="q-topo"><span class="chips"><span class="chip">${esc(nomeArea(q.area))}</span>${tipo}${nivel}</span>${numero}</p>
    ${q.contexto ? `<p class="q-contexto">${esc(q.contexto)}</p>` : ''}
    ${blocoFigura(q, revelar)}
    <h2 class="q-pergunta">${esc(q.pergunta)}</h2>
    <div class="alts">${alts}</div>
    ${revelar ? `<div class="explica ${escolhida === q.correta ? 'ok' : 'nao'}" role="status"><strong>${escolhida === q.correta ? 'Certa!' : escolhida == null ? 'Em branco.' : 'Errada.'}</strong> Resposta: ${LETRAS[q.correta]}. ${esc(q.explicacao)}</div>` : ''}
  </article>`;
}

function botoesZoom() {
  return `<div class="zoom" role="group" aria-label="Aproximar a figura">${[1, 2, 4].map((z) => `<button data-acao="zoom" data-z="${z}" class="${estado.prefs.zoom === z ? 'ativo' : ''}">${z}×</button>`).join('')}<span>Arraste para o lado para ver a escala inteira.</span></div>`;
}

function rProva() {
  const s = estado.simulado;
  if (!s) { ir('#/simulados'); return; }
  if (segundosRestantes(s) <= 0) { entregar(true); return; }
  fecharTempo();
  abrirTempo();
  const q = s.questoes[s.atual];
  const n = s.questoes.length;
  const respondidas = s.respostas.filter((r) => r != null).length;
  const mapa = s.questoes.map((_, i) => `<button class="m${s.respostas[i] != null ? ' resp' : ''}${s.marcadas[i] ? ' flag' : ''}${i === s.atual ? ' atual' : ''}" data-acao="ir-q" data-i="${i}" aria-label="Questão ${i + 1}">${i + 1}</button>`).join('');
  tela(`<div class="prova-topo">
      <span class="relogio" id="relogio" aria-live="off">${formatarTempo(segundosRestantes(s))}</span>
      <span>${respondidas}/${n} respondidas</span>
      <button class="btn-link" data-acao="marcar">${s.marcadas[s.atual] ? '★ Marcada' : '☆ Marcar'}</button>
    </div>
    <h1 class="sr">Simulado · questão ${s.atual + 1}</h1>
    ${cartaoQuestao(q, { escolhida: s.respostas[s.atual], numero: `<span>Questão ${s.atual + 1} de ${n}</span>` })}
    <div class="acoes">
      <button class="btn sec" data-acao="anterior" ${s.atual === 0 ? 'disabled' : ''}>← Anterior</button>
      ${s.atual < n - 1 ? '<button class="btn" data-acao="proxima">Próxima →</button>' : '<button class="btn" data-acao="entregar">Entregar prova</button>'}
    </div>
    <details class="mapa"><summary>Mapa da prova</summary><div class="mapa-grade">${mapa}</div>
      <button class="btn sec cheio" data-acao="entregar">Entregar prova agora</button></details>`, 'Simulado');
  ligarRelogio();
}

function ligarRelogio() {
  clearInterval(relogio);
  relogio = setInterval(() => {
    const s = estado.simulado;
    const el = document.getElementById('relogio');
    if (!s || !el) { clearInterval(relogio); return; }
    const resta = segundosRestantes(s);
    el.textContent = formatarTempo(resta);
    el.classList.toggle('pouco', resta < 600);
    if (resta <= 0) { clearInterval(relogio); entregar(true); }
  }, 1000);
}

function entregar(porTempo = false) {
  const s = estado.simulado;
  if (!s) return;
  const brancos = s.respostas.filter((r) => r == null).length;
  if (!porTempo && brancos > 0 && !confirm(`Você deixou ${brancos} questão(ões) em branco. Entregar mesmo assim?`)) return;
  clearInterval(relogio);
  fecharTempo();
  const res = corrigir(s.questoes, s.respostas, { unidades: TIPOS_SIMULADO[s.tipo]?.unidades });
  const agora = Date.now();
  s.questoes.forEach((q, i) => { if (s.respostas[i] != null) anotar(q.id, s.respostas[i] === q.correta, agora); });
  const duracaoSeg = Math.min(Math.round((agora - s.inicio) / 1000), s.duracaoMin * 60);
  const tempos = (s.tempos ?? []).map(Math.round);
  estado.historico = enxugarHistorico([{ data: agora, tipo: s.tipo, ...res, duracaoSeg, questoes: s.questoes, respostas: s.respostas, tempos, porTempo }, ...estado.historico]);
  estado.simulado = null;
  guardar();
  ir('#/resultado/0');
}

function rResultado(idx) {
  const h = estado.historico[Number(idx) || 0];
  if (!h) { ir('#/'); return; }
  const lista = h.questoes.map((q, i) => {
    const ok = h.respostas[i] === q.correta;
    return `<details class="rev ${ok ? 'ok' : 'nao'}"><summary><span class="selo-rev" aria-label="${ok ? 'Certa' : 'Errada'}">${ok ? '✓' : '✗'}</span>${i + 1}. ${esc(q.pergunta)}</summary>${cartaoQuestao(q, { escolhida: h.respostas[i], revelar: true })}</details>`;
  }).join('');
  const erradas = h.questoes.filter((q, i) => h.respostas[i] !== q.correta).length;
  tela(`${voltar()}<h1>Boletim</h1>
    ${htmlBoletim(h)}
    <div class="acoes">
      ${erradas ? `<button class="btn" data-acao="treinar-erradas" data-h="${Number(idx) || 0}">Treinar as ${erradas} que errei</button>` : ''}
      <a class="btn sec" href="#/simulados">Novo simulado</a>
      <button class="btn sec" data-acao="imprimir">Imprimir boletim</button>
    </div>
    <h2 class="sem-impressao">Correção comentada</h2>
    <div class="revisao">${lista || '<p class="nota">A correção completa fica guardada só para as 5 provas mais recentes.</p>'}</div>`, 'Boletim');
}

// ---------- Treino (modo estudo) ----------
function rTreino() {
  const stats = estatisticas(BANCO, estado.progresso);
  const opcoes = Object.entries(AREAS).map(([k, a]) => {
    const s = stats[k] ?? { total: 0, dominio: 0, vistas: 0 };
    return `<label class="area-op"><input type="checkbox" name="area" value="${k}"><span><strong>${esc(a.nome)}</strong><small>${s.vistas}/${s.total} vistas · domínio ${pctTxt(s.dominio)}</small>${barra(s.dominio, 'fina')}</span></label>`;
  }).join('');
  tela(`${voltar()}<h1>Treinar por assunto</h1>
    <p class="nota">Escolha uma ou mais áreas (nenhuma = todas). A explicação aparece logo depois de cada resposta. <a href="#/resumo">Ler os resumos antes</a>.</p>
    <form id="form-treino" class="form-treino">
      <fieldset class="areas-grade"><legend>Áreas</legend>${opcoes}</fieldset>
      <fieldset class="linha-op"><legend>Quais questões</legend>
        <label><input type="radio" name="modo" value="misto" checked> Novas primeiro</label>
        <label><input type="radio" name="modo" value="novas"> Só nunca vistas</label>
        <label><input type="radio" name="modo" value="todas"> Qualquer uma</label>
      </fieldset>
      <fieldset class="linha-op"><legend>Quantas</legend>
        ${[10, 20, 40].map((n, i) => `<label><input type="radio" name="qtd" value="${n}" ${i === 0 ? 'checked' : ''}> ${n}</label>`).join('')}
      </fieldset>
      <button class="btn cheio" type="submit">Começar treino</button>
    </form>`, 'Treino');
}

function iniciarEstudo(questoes, titulo, origem = 'treino', extra = {}) {
  if (!questoes.length) { avisar('Nenhuma questão encontrada com essa escolha.'); return; }
  estado.estudo = { titulo, origem, questoes, respostas: Array(questoes.length).fill(null), atual: 0, ...extra };
  guardar();
  ir('#/estudo');
}

function rEstudo() {
  const e = estado.estudo;
  if (!e) { ir('#/treino'); return; }
  if (e.atual >= e.questoes.length) { rFimEstudo(); return; }
  const q = e.questoes[e.atual];
  const r = e.respostas[e.atual];
  const infinito = e.origem === 'calc';
  const total = infinito ? '' : ` de ${e.questoes.length}`;
  const certas = e.respostas.filter((x, i) => x != null && x === e.questoes[i].correta).length;
  const feitas = e.respostas.filter((x) => x != null).length;
  tela(`${voltar(infinito ? '#/bancada' : '#/treino', infinito ? 'Bancada' : 'Treino')}
    <h1 class="h-peq">${esc(e.titulo)}</h1>
    <p class="placar">${certas} certas de ${feitas} respondidas</p>
    ${cartaoQuestao(q, { escolhida: r, revelar: r != null, numero: `<span>${e.atual + 1}${total}</span>` })}
    ${r != null ? `<div class="acoes"><button class="btn" data-acao="estudo-proxima">${!infinito && e.atual === e.questoes.length - 1 ? 'Ver resultado' : 'Próxima →'}</button>${infinito ? '<button class="btn sec" data-acao="estudo-fim">Terminar</button>' : ''}</div>` : ''}`, e.titulo);
}

function rFimEstudo() {
  const e = estado.estudo;
  const feitas = e.respostas.filter((x) => x != null).length;
  const certas = e.respostas.filter((x, i) => x != null && x === e.questoes[i].correta).length;
  const pct = feitas ? (certas / feitas) * 100 : 0;
  tela(`${voltar()}<h1>Treino concluído</h1>
    <section class="resultado ${pct >= NOTA_MINIMA ? 'aprovado' : 'reprovado'}">${medidor(pct, 'Acertos')}
      <p>${certas} de ${feitas} certas</p></section>
    <div class="acoes"><a class="btn" href="#/treino">Treinar de novo</a><a class="btn sec" href="#/erros">Revisar erros</a></div>`, 'Treino concluído');
}

function responderEstudo(i) {
  const e = estado.estudo;
  if (!e || e.respostas[e.atual] != null) return;
  const q = e.questoes[e.atual];
  e.respostas[e.atual] = i;
  anotar(q.id, i === q.correta);
  guardar();
  rEstudo();
  app.querySelector('.explica')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function proximaEstudo() {
  const e = estado.estudo;
  if (!e) return;
  e.atual++;
  if (e.origem === 'calc' && e.atual >= e.questoes.length) {
    const tipo = e.tipos[Math.floor(Math.random() * e.tipos.length)];
    e.questoes.push(prepararQuestao(gerarQuestao(tipo, Math.random)));
    e.respostas.push(null);
  }
  guardar();
  rEstudo();
}

function rErros() {
  const ids = new Set(Object.entries(estado.progresso).filter(([, r]) => !r.ok).map(([id]) => id));
  const lista = BANCO.filter((q) => ids.has(q.id));
  if (!lista.length) {
    tela(`${voltar()}<h1>Revisar erros</h1><p class="vazio">Nenhuma questão errada para revisar. Faça um simulado ou treine por assunto.</p>
      <div class="acoes"><a class="btn" href="#/simulados">Fazer simulado</a></div>`, 'Revisar erros');
    return;
  }
  iniciarEstudo(montarTreino(lista, { modo: 'todas', qtd: Math.min(20, lista.length) }), `Revisão de erros (${lista.length})`, 'erros');
}

// ---------- Bancada ----------
function rBancada() {
  const calc = Object.entries(GERADORES).map(([k, g]) => `<label class="area-op"><input type="checkbox" name="tipo" value="${k}" checked><span><strong>${esc(g.nome)}</strong><small>${esc(nomeArea(g.area))}</small></span></label>`).join('');
  tela(`${voltar()}<h1>Bancada de medição</h1>
    <div class="ladrilhos">
      <a class="ladrilho destaque" href="#/paquimetro"><span class="ic">⊢</span><strong>Ler paquímetro</strong><small>0,1 · 0,05 · 0,02 mm</small></a>
      <a class="ladrilho" href="#/micrometro"><span class="ic">◐</span><strong>Ler micrômetro</strong><small>0–25 mm · 0,01 mm</small></a>
    </div>
    <h2>Cálculos sem fim</h2>
    <p class="nota">Cada questão é gerada na hora, com números novos. Marque os tipos que quer treinar.</p>
    <form id="form-calc"><fieldset class="areas-grade"><legend class="sr">Tipos de cálculo</legend>${calc}</fieldset>
      <button class="btn cheio" type="submit">Começar cálculos</button></form>`, 'Bancada');
}

function novaLeitura(tipo, res) {
  bancada = tipo === 'paq'
    ? { tipo, res, ...valorPaquimetro(Math.random, res), resposta: '', conferido: false }
    : { tipo, ...valorMicrometro(Math.random), resposta: '', conferido: false };
}

function rInstrumento(tipo) {
  if (!bancada || bancada.tipo !== tipo) novaLeitura(tipo, 0.05);
  const b = bancada;
  const casas = tipo === 'paq' ? RES_PAQUIMETRO[String(b.res)].casas : 2;
  const svg = tipo === 'paq' ? svgPaquimetro(b, { destaque: b.conferido }) : svgMicrometro(b, { destaque: b.conferido });
  const certo = b.conferido && Math.abs(lerNumero(b.resposta) - b.valor) < 1e-6;
  const seletor = tipo === 'paq' ? `<div class="zoom" role="group" aria-label="Resolução">${['0.1', '0.05', '0.02'].map((r) => `<button data-acao="res" data-r="${r}" class="${String(b.res) === r ? 'ativo' : ''}">${r.replace('.', ',')} mm</button>`).join('')}</div>` : '';
  let explica = '';
  if (b.conferido) {
    explica = tipo === 'paq'
      ? `Escala fixa: ${b.mm} mm (traço antes do zero do nônio, marcado em azul). Traço do nônio que coincide (laranja): ${b.k}º × ${fmtNum(b.res, casas)} = ${fmtNum(b.k * b.res, casas)} mm. Leitura: ${fmtNum(b.valor, casas)} mm.`
      : `Bainha: ${b.mm} mm${b.meio ? ' + 0,50 mm (traço de meio milímetro visível abaixo da linha)' : ''}. Tambor: traço ${b.div} na linha (laranja) = ${fmtNum(b.div / 100, 2)} mm. Leitura: ${fmtNum(b.valor, 2)} mm.`;
  }
  tela(`${voltar('#/bancada', 'Bancada')}<h1>${tipo === 'paq' ? 'Leitura de paquímetro' : 'Leitura de micrômetro'}</h1>
    ${seletor}
    <div class="fig-caixa zoom-${estado.prefs.zoom}">${svg}</div>${botoesZoom()}
    <form id="form-leitura" class="leitura" autocomplete="off">
      <label for="campo-leitura">Sua leitura (mm)</label>
      <div class="linha-input"><input id="campo-leitura" name="leitura" inputmode="decimal" placeholder="ex.: ${tipo === 'paq' ? '23,35' : '12,78'}" value="${esc(b.resposta)}" ${b.conferido ? 'readonly' : ''}>
      ${b.conferido ? '<button class="btn" type="button" data-acao="nova-leitura">Nova medida</button>' : '<button class="btn" type="submit">Conferir</button>'}</div>
    </form>
    ${b.conferido ? `<div class="explica ${certo ? 'ok' : 'nao'}" role="status"><strong>${certo ? 'Certa!' : 'Não foi dessa vez.'}</strong> ${esc(explica)}</div>` : ''}`, tipo === 'paq' ? 'Paquímetro' : 'Micrômetro');
  if (!b.conferido) document.getElementById('campo-leitura')?.focus({ preventScroll: true });
}

function conferirLeitura(texto) {
  const b = bancada;
  if (!b || b.conferido) return;
  const v = lerNumero(texto);
  if (!Number.isFinite(v)) { avisar('Digite só o número, por exemplo 23,35.'); return; }
  b.resposta = texto.trim();
  b.conferido = true;
  anotar(b.tipo === 'paq' ? 'g-paq' : 'g-mic', Math.abs(v - b.valor) < 1e-6);
  guardar();
  rInstrumento(b.tipo);
}

// ---------- Prova prática ----------
function rPratica() {
  const itens = PRATICA.map((p) => {
    const melhor = estado.pratica[p.id];
    return `<a class="item" href="#/pratica/${p.id}"><strong>${esc(p.titulo)}</strong><small>${esc(p.uc)}${melhor != null ? ` · sequência: ${pctTxt(melhor)}` : ''}</small></a>`;
  }).join('');
  tela(`${voltar()}<h1>Prova prática</h1>
    <section class="cartao">
      <h2>Vale para qualquer tarefa</h2>
      <ol class="passos">${GERAIS.map((g) => `<li>${esc(g)}</li>`).join('')}</ol>
      <p class="nota">Na prática da Firjan SENAI: 70% por unidade e no geral, e <strong>100% nos itens críticos</strong> — atitude que coloca você ou o local em risco reprova.</p>
    </section>
    <h2>Roteiros</h2><div class="lista">${itens}</div>`, 'Prova prática');
}

function rPraticaItem(id) {
  const p = PRATICA.find((x) => x.id === id);
  if (!p) { ir('#/pratica'); return; }
  const jogo = sequencia && sequencia.id === id ? sequencia : null;
  let blocoJogo = `<button class="btn cheio" data-acao="seq-iniciar" data-id="${p.id}">Treinar a sequência dos passos</button>`;
  if (jogo) {
    const restantes = jogo.ordem.filter((i) => !jogo.feitos.includes(i));
    const fim = !restantes.length;
    const nota = Math.round(((p.passos.length - Math.min(jogo.erros, p.passos.length)) / p.passos.length) * 100);
    blocoJogo = `<section class="cartao jogo"><h2>Monte a sequência</h2>
      <p class="nota">Toque nos passos na ordem certa. Erros: ${jogo.erros}</p>
      <ol class="passos feitos">${jogo.feitos.map((i) => `<li>${esc(p.passos[i])}</li>`).join('')}</ol>
      ${fim ? `<p class="explica ok"><strong>Sequência completa!</strong> Aproveitamento: ${nota}%.</p><button class="btn" data-acao="seq-iniciar" data-id="${p.id}">Treinar de novo</button>`
        : `<div class="opcoes-seq">${restantes.map((i) => `<button class="alt" data-acao="seq-passo" data-i="${i}"><span>${esc(p.passos[i])}</span></button>`).join('')}</div>`}
    </section>`;
  }
  tela(`${voltar('#/pratica', 'Prova prática')}<h1>${esc(p.titulo)}</h1>
    <p class="chip">${esc(p.uc)}</p>
    <div class="duas">
      <section class="cartao"><h2>EPI</h2><ul>${p.epi.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>
      <section class="cartao"><h2>Ferramentas</h2><ul>${p.ferramentas.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>
    </div>
    ${jogo ? '' : `<section class="cartao"><h2>Passo a passo</h2><ol class="passos">${p.passos.map((x) => `<li>${esc(x)}</li>`).join('')}</ol></section>`}
    ${blocoJogo}
    <section class="cartao critico"><h2>Itens críticos (reprovam)</h2><ul>${p.criticos.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>
    <section class="cartao"><h2>Erros comuns</h2><ul>${p.erros.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>`, p.titulo);
}

function passoSequencia(i) {
  const p = PRATICA.find((x) => x.id === sequencia?.id);
  if (!p) return;
  const esperado = sequencia.feitos.length;
  if (i === esperado) {
    sequencia.feitos.push(i);
    if (sequencia.feitos.length === p.passos.length) {
      const nota = Math.round(((p.passos.length - Math.min(sequencia.erros, p.passos.length)) / p.passos.length) * 100);
      estado.pratica[p.id] = Math.max(estado.pratica[p.id] ?? 0, nota);
      guardar();
    }
    rPraticaItem(p.id);
  } else {
    sequencia.erros++;
    const botao = app.querySelector(`[data-acao="seq-passo"][data-i="${i}"]`);
    botao?.classList.add('tremer', 'errada');
    setTimeout(() => botao?.classList.remove('tremer', 'errada'), 600);
    const nota = app.querySelector('.jogo .nota');
    if (nota) nota.textContent = `Toque nos passos na ordem certa. Erros: ${sequencia.erros}`;
  }
}

// ---------- Cartões ----------
function rCartoes() {
  const itens = BARALHOS.map((b) => {
    const marcas = estado.cartoes[b.id] ?? {};
    const sabe = Object.values(marcas).filter((v) => v === 1).length;
    return `<a class="item" href="#/cartoes/${b.id}"><strong>${esc(b.nome)}</strong><small>${sabe}/${b.cartoes.length} que você sabe</small>${barra((sabe / b.cartoes.length) * 100, 'fina')}</a>`;
  }).join('');
  tela(`${voltar()}<h1>Cartões de memória</h1><p class="nota">Leia a frente, tente lembrar, vire e marque se sabia.</p><div class="lista">${itens}</div>`, 'Cartões');
}

function rDeck(id) {
  const b = BARALHOS.find((x) => x.id === id);
  if (!b) { ir('#/cartoes'); return; }
  if (flip.deck !== id) flip = { deck: id, i: 0, virado: false, ordem: embaralhar(b.cartoes.map((_, i) => i)) };
  const fim = flip.i >= flip.ordem.length;
  const marcas = estado.cartoes[id] ?? {};
  if (fim) {
    const sabe = Object.values(marcas).filter((v) => v === 1).length;
    tela(`${voltar('#/cartoes', 'Cartões')}<h1>${esc(b.nome)}</h1><p class="vazio">Fim do baralho: você sabe ${sabe} de ${b.cartoes.length}.</p>
      <div class="acoes"><button class="btn" data-acao="deck-rever" data-id="${id}">Rever os que errei</button><button class="btn sec" data-acao="deck-tudo" data-id="${id}">Recomeçar</button></div>`, b.nome);
    return;
  }
  const idx = flip.ordem[flip.i];
  const c = b.cartoes[idx];
  tela(`${voltar('#/cartoes', 'Cartões')}<h1 class="h-peq">${esc(b.nome)} <small>${flip.i + 1}/${flip.ordem.length}</small></h1>
    <button class="cartao-mem${flip.virado ? ' virado' : ''}" data-acao="virar" aria-live="polite">
      <span class="frente">${esc(c.f)}</span>${flip.virado ? `<span class="verso">${esc(c.v)}</span>` : '<span class="dica">Toque para ver a resposta</span>'}</button>
    ${flip.virado ? '<div class="acoes"><button class="btn sec" data-acao="nao-sabia">✗ Rever</button><button class="btn" data-acao="sabia">✓ Sabia</button></div>' : ''}`, b.nome);
}

function marcarCartao(sabia) {
  const b = BARALHOS.find((x) => x.id === flip.deck);
  if (!b) return;
  const idx = flip.ordem[flip.i];
  estado.cartoes[b.id] = { ...(estado.cartoes[b.id] ?? {}), [idx]: sabia ? 1 : 0 };
  guardar();
  flip.i++;
  flip.virado = false;
  rDeck(b.id);
}

// ---------- Desempenho ----------
function rDesempenho() {
  const stats = estatisticas(BANCO, estado.progresso);
  const pront = prontidao(stats, PESOS_GERAIS);
  const linhas = Object.entries(AREAS).map(([k, a]) => {
    const s = stats[k];
    return `<li><span>${esc(a.nome)}<small>${s.vistas}/${s.total} vistas · aproveitamento ${pctTxt(s.aproveitamento)}</small></span>${barra(s.dominio, s.dominio >= NOTA_MINIMA ? 'ok' : 'baixa')}<span class="num">${pctTxt(s.dominio)}</span></li>`;
  }).join('');
  const hist = estado.historico.map((h, i) => `<a class="item" href="#/resultado/${i}"><strong>${pctTxt(h.pct)} · ${h.aprovado ? 'aprovado' : 'abaixo de 60%'}</strong><small>${esc(TIPOS_SIMULADO[h.tipo]?.nome ?? 'Simulado')} · ${new Date(h.data).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</small></a>`).join('');
  tela(`${voltar()}<h1>Meu desempenho</h1>
    <section class="hero hero-mini">${medidor(pront, 'Prontidão')}<p>Prontidão = questões que você acertou na última vez, com o peso de cada área na prova.</p></section>
    <h2>Domínio por área</h2><ul class="areas">${linhas}</ul>
    <h2>Simulados</h2><div class="lista">${hist || '<p class="vazio">Nenhum simulado feito ainda.</p>'}</div>
    <h2>Cópia de segurança</h2>
    <p class="nota">Seu progresso fica salvo neste aparelho. Baixe uma cópia para levar a outro celular ou computador.</p>
    <div class="acoes"><button class="btn" data-acao="exportar">Baixar cópia</button>
      <label class="btn sec arquivo">Restaurar cópia<input type="file" accept="application/json,.json" id="arquivo-importar"></label></div>
    <button class="btn-link perigo" data-acao="zerar">Apagar todo o progresso</button>
    <p class="versao">Versão ${esc(VERSAO)}</p>`, 'Desempenho');
}

function baixarCopia() {
  const blob = new Blob([exportar(estado)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `torque-senai-progresso-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

async function restaurarCopia(arquivo) {
  try {
    const novo = importar(await arquivo.text());
    if (!confirm('Substituir o progresso deste aparelho pela cópia?')) return;
    estado = novo;
    vendo = null;
    guardar();
    avisar('Cópia restaurada.');
    rDesempenho();
  } catch (erro) {
    avisar(erro.message);
  }
}

// ---------- Como é a prova ----------
function rInfo() {
  tela(`${voltar()}<h1>Como é a prova</h1>
    <section class="cartao"><h2>Exame escrito</h2><ul>
      <li>Questões <strong>situacionais de múltipla escolha, com 4 alternativas</strong>.</li>
      <li>No modelo da Firjan SENAI: 20 questões em 2 horas por certificação, com a competência básica "Fundamentos de manutenção automotiva".</li>
      <li>Aprovação: <strong>60% ou mais no geral e em cada unidade de competência</strong>.</li>
      <li>Conteúdo: veículos e identificação (VIN), materiais, ferramentas, elementos de máquinas, metrologia, desenho técnico, matemática aplicada, ferramentas da qualidade, saúde, segurança e meio ambiente, organização e qualidade (PDCA, 5S, Ishikawa).</li></ul></section>
    <section class="cartao"><h2>Exame prático</h2><ul>
      <li>Até 8 horas por unidade de competência, com EPI fornecido.</li>
      <li>Aprovação: <strong>70% por unidade e no geral, e 100% nos itens críticos</strong>.</li>
      <li>Avalia: diagnosticar, reparar, substituir, testar e encerrar (organizar o local, registrar e fazer a entrega técnica).</li></ul></section>
    <section class="cartao"><h2>Unidades de competência (Firjan SENAI)</h2><ol>
      <li>Freios, suspensão e direção</li><li>Transmissão manual e automatizada de veículos leves</li><li>Motores ciclo Otto e seus sistemas</li>
      <li>Carga e partida</li><li>Sinalização e iluminação</li><li>Segurança, conforto e entretenimento</li></ol>
      <p class="nota">Regras, valores e datas mudam por estado e por edital. Confirme na escola SENAI onde você vai fazer a prova.</p></section>
    <section class="cartao"><h2>Dicas que valem pontos</h2><ul>
      <li>Abra o manual técnico e confira o torque, mesmo que saiba de cor. Finalize sempre com torquímetro.</li>
      <li>EPI desde a entrada na oficina: óculos, luvas adequadas e calçado de segurança.</li>
      <li>Proteja o veículo (capas) antes de começar e organize a bancada no final.</li>
      <li>Fale o que está fazendo e por quê: o avaliador observa o método, não só o resultado.</li>
      <li>Nas questões, leia o contexto inteiro: a pergunta costuma pedir "a primeira verificação" ou "a causa mais provável".</li></ul></section>
    <section class="cartao"><h2>Como estudar com este app</h2><ol>
      <li>Informe a data da prova na tela inicial e cumpra a meta do dia.</li>
      <li>Faça um simulado logo no começo: o boletim mostra onde você perde pontos.</li>
      <li>Leia o <a href="#/resumo">resumo</a> da área fraca, feche, tente lembrar e só então treine.</li>
      <li>Faça a revisão do dia: o que você errou volta antes, o que acertou volta mais tarde.</li>
      <li>Treine a prática na <a href="#/oficina">oficina virtual</a> e nos roteiros, falando o que faz e por quê.</li>
      <li>Na última semana, faça simulados inteiros, com o relógio e sem consulta.</li></ol></section>
    <section class="cartao"><h2>Fontes</h2><ul class="fontes">
      <li><a href="https://certificacaoprofissional.firjan.com.br/firjansite/midias/20191015_174149_mc_0007r00_manual_do_candidato_manutencao_automotiva_6.pdf" target="_blank" rel="noopener noreferrer">Firjan SENAI — Manual do Candidato, Manutenção Automotiva (MC-0007)</a></li>
      <li><a href="https://static.portaldaindustria.com.br/media/filer_public/a2/c7/a2c7f602-feb1-4f09-ae0f-b3c3460c9d11/gep_-_plano_de_curso_-_manutencao_automotiva_-_hibrido_-_2023_-_ajustado.pdf" target="_blank" rel="noopener noreferrer">SENAI — Técnico em Manutenção Automotiva, documento de referência (2023)</a></li>
      <li><a href="https://static.portaldaindustria.com.br/media/filer_public/76/ad/76ad9f37-80c2-4302-840e-a7a625896256/ppc_tec_manut_automotiva_cfp_autom_poa_v_2024.pdf" target="_blank" rel="noopener noreferrer">SENAI-RS — Plano de curso 2024 (inclui eletromobilidade e ADAS)</a></li></ul></section>`, 'Como é a prova');
}

// ---------- Roteamento e eventos ----------
function render() {
  const partes = location.hash.replace(/^#\/?/, '').split('/');
  const [rota, arg] = partes;
  if (rota !== 'prova') { clearInterval(relogio); fecharTempo(); }
  switch (rota) {
    case '': case undefined: return rInicio();
    case 'simulados': return rSimulados();
    case 'prova': return rProva();
    case 'resultado': return rResultado(arg);
    case 'treino': return rTreino();
    case 'estudo': return rEstudo();
    case 'erros': return rErros();
    case 'bancada': return rBancada();
    case 'paquimetro': return rInstrumento('paq');
    case 'micrometro': return rInstrumento('mic');
    case 'pratica': return arg ? rPraticaItem(arg) : rPratica();
    case 'cartoes': return arg ? rDeck(arg) : rCartoes();
    case 'desempenho': return rDesempenho();
    case 'info': return rInfo();
    case 'resumo': return arg ? (telaResumo(arg) || ir('#/resumo')) : telaResumos();
    case 'oficina': return arg ? (telaCaso(estado, arg) || ir('#/oficina')) : telaLista(estado);
    default: return rInicio();
  }
}

app.addEventListener('click', (ev) => {
  const alvo = ev.target.closest('[data-acao]');
  if (!alvo || alvo.disabled) return;
  const { acao } = alvo.dataset;
  const s = estado.simulado;
  if (acao.startsWith('of-')) { acaoOficina(estado, guardar, acao, alvo); return; }
  switch (acao) {
    case 'iniciar-sim': return iniciarSimulado(alvo.dataset.tipo);
    case 'responder': {
      const i = Number(alvo.dataset.i);
      if (location.hash.startsWith('#/prova') && s) { s.respostas[s.atual] = i; guardar(); return rProva(); }
      return responderEstudo(i);
    }
    case 'anterior': if (s && s.atual > 0) { s.atual--; guardar(); rProva(); } return;
    case 'proxima': if (s && s.atual < s.questoes.length - 1) { s.atual++; guardar(); rProva(); } return;
    case 'ir-q': if (s) { s.atual = Number(alvo.dataset.i); guardar(); rProva(); } return;
    case 'marcar': if (s) { s.marcadas[s.atual] = !s.marcadas[s.atual]; guardar(); rProva(); } return;
    case 'entregar': return entregar(false);
    case 'treinar-erradas': {
      const h = estado.historico[Number(alvo.dataset.h)];
      if (!h) return;
      // Questão do banco é remontada do original (nova ordem, cada comentário na sua alternativa);
      // a gerada na hora volta como estava.
      const lista = h.questoes.filter((q, i) => h.respostas[i] !== q.correta)
        .map((q) => { const original = BANCO.find((x) => x.id === q.id && x.p === q.pergunta); return original ? prepararQuestao(original) : q; });
      return iniciarEstudo(lista, 'Questões que errei no simulado', 'erros');
    }
    case 'estudo-proxima': return proximaEstudo();
    case 'estudo-fim': estado.estudo.atual = estado.estudo.questoes.length; guardar(); return rFimEstudo();
    case 'zoom': estado.prefs.zoom = Number(alvo.dataset.z); guardar(); return render();
    case 'ampliar': estado.prefs.ampliar = !estado.prefs.ampliar; guardar(); return render();
    case 'res': novaLeitura('paq', Number(alvo.dataset.r)); return rInstrumento('paq');
    case 'nova-leitura': novaLeitura(bancada.tipo, bancada.res ?? 0.05); return rInstrumento(bancada.tipo);
    case 'seq-iniciar': {
      const p = PRATICA.find((x) => x.id === alvo.dataset.id);
      sequencia = { id: p.id, ordem: embaralhar(p.passos.map((_, i) => i)), feitos: [], erros: 0 };
      return rPraticaItem(p.id);
    }
    case 'seq-passo': return passoSequencia(Number(alvo.dataset.i));
    case 'virar': flip.virado = !flip.virado; return rDeck(flip.deck);
    case 'sabia': return marcarCartao(true);
    case 'nao-sabia': return marcarCartao(false);
    case 'deck-tudo': flip = { deck: null }; return rDeck(alvo.dataset.id);
    case 'deck-rever': {
      const b = BARALHOS.find((x) => x.id === alvo.dataset.id);
      const marcas = estado.cartoes[b.id] ?? {};
      const ordem = b.cartoes.map((_, i) => i).filter((i) => marcas[i] !== 1);
      if (!ordem.length) { avisar('Você marcou todos como "sabia".'); return; }
      flip = { deck: b.id, i: 0, virado: false, ordem: embaralhar(ordem) };
      return rDeck(b.id);
    }
    case 'exportar': return baixarCopia();
    case 'imprimir': return window.print();
    case 'revisao-dia': {
      const lista = paraRevisar(BANCO, estado.progresso).slice(0, 20);
      return iniciarEstudo(montarTreino(lista, { modo: 'todas', qtd: lista.length }), 'Revisão do dia', 'revisao');
    }
    case 'treinar-area': {
      const area = alvo.dataset.area;
      return iniciarEstudo(montarTreino(BANCO, { areas: [area], qtd: 10, progresso: estado.progresso }), AREAS[area].nome, 'treino');
    }
    case 'zerar':
      if (confirm('Apagar todo o progresso deste aparelho? Isso não pode ser desfeito (a não ser que você tenha uma cópia).')) {
        estado = estadoNovo();
        guardar();
        avisar('Progresso apagado.');
        rDesempenho();
      }
      return;
    default:
  }
});

app.addEventListener('submit', (ev) => {
  ev.preventDefault();
  const form = ev.target;
  if (form.id === 'form-treino') {
    const dados = new FormData(form);
    const areas = dados.getAll('area');
    const modo = dados.get('modo') ?? 'misto';
    const qtd = Number(dados.get('qtd') ?? 10);
    const titulo = areas.length === 1 ? AREAS[areas[0]].nome : areas.length ? `${areas.length} áreas` : 'Todas as áreas';
    iniciarEstudo(montarTreino(BANCO, { areas, modo, qtd, progresso: estado.progresso }), titulo, 'treino');
  } else if (form.id === 'form-calc') {
    const tipos = new FormData(form).getAll('tipo');
    if (!tipos.length) { avisar('Marque pelo menos um tipo de cálculo.'); return; }
    const primeiro = tipos[Math.floor(Math.random() * tipos.length)];
    iniciarEstudo([prepararQuestao(gerarQuestao(primeiro, Math.random))], 'Cálculos sem fim', 'calc', { tipos });
  } else if (form.id === 'form-leitura') {
    conferirLeitura(new FormData(form).get('leitura') ?? '');
  }
});

app.addEventListener('change', (ev) => {
  if (ev.target.id === 'arquivo-importar' && ev.target.files?.[0]) restaurarCopia(ev.target.files[0]);
  if (ev.target.id === 'data-prova') {
    estado.prefs.dataProva = ev.target.value;
    guardar();
    const plano = document.getElementById('plano');
    plano.innerHTML = htmlPlano();
    aplicarBarras(plano);
  }
});

// Teclado (computador): A–D ou 1–4 respondem, setas navegam, M marca.
document.addEventListener('keydown', (ev) => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey || ev.target.closest?.('input, textarea, select, summary, .fig-caixa, .tabela-caixa')) return;
  const rota = location.hash.split('/')[1];
  if (rota !== 'prova' && rota !== 'estudo') return;
  const tecla = ev.key.toLowerCase();
  const i = tecla.length === 1 ? Math.max('abcd'.indexOf(tecla), '1234'.indexOf(tecla)) : -1;
  let alvo = null;
  if (i >= 0) alvo = app.querySelector(`.alts .alt[data-i="${i}"]:not([disabled])`);
  else if (tecla === 'arrowright') alvo = app.querySelector('[data-acao="proxima"], [data-acao="estudo-proxima"]');
  else if (tecla === 'arrowleft') alvo = app.querySelector('[data-acao="anterior"]:not([disabled])');
  else if (tecla === 'm') alvo = app.querySelector('[data-acao="marcar"]');
  if (alvo) { ev.preventDefault(); alvo.click(); }
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    if (vendo) { fecharTempo(); guardar(); }
  } else if (location.hash.startsWith('#/prova')) abrirTempo();
});

window.addEventListener('hashchange', render);
window.addEventListener('storage', (ev) => { if (ev.key && ev.key.startsWith('torque-senai')) { estado = carregar(); render(); } });

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js?v=dev').catch(() => { /* sem offline, o app segue funcionando */ });
}

render();
