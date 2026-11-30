// Torque · Simulado SENAI — telas e navegação. Regras ficam em engine.js; dados em data/.
import { NOTA_MINIMA, montarSimulado, montarTreino, prepararQuestao, corrigir, registrar, estatisticas, prontidao, segundosRestantes, formatarTempo, fmtNum, lerNumero, embaralhar } from './engine.js?v=dev';
import { AREAS, PESOS_GERAIS, TIPOS_SIMULADO } from './areas.js?v=dev';
import { BANCO } from './banco.js?v=dev';
import { GERADORES, gerarQuestao, valorPaquimetro, valorMicrometro, RES_PAQUIMETRO } from './geradores.js?v=dev';
import { svgFigura, svgPaquimetro, svgMicrometro } from './figuras.js?v=dev';
import { carregar, salvar, exportar, importar, estadoNovo } from './storage.js?v=dev';
import { PRATICA, GERAIS } from '../data/pratica.js?v=dev';
import { BARALHOS } from '../data/cartoes.js?v=dev';

const VERSAO = 'dev';
const app = document.getElementById('app');
const LETRAS = ['A', 'B', 'C', 'D'];
let estado = carregar();
let relogio = null;
let bancada = null; // leitura de instrumento em andamento (não precisa sobreviver ao recarregar)
let sequencia = null; // jogo "monte a sequência" da prova prática
let flip = { deck: null, i: 0, virado: false, ordem: [] };

// Questões geradas que entram em cada tipo de simulado (leitura de instrumento e cálculos).
const GERADAS = {
  geral: { n: 2, tipos: ['g-paq', 'g-mic', 'g-ohm', 'g-cil', 'g-tc', 'g-torque', 'g-pressao', 'g-rel', 'g-pascal', 'g-oval'] },
  maratona: { n: 4, tipos: ['g-paq', 'g-mic', 'g-ohm', 'g-cil', 'g-tc', 'g-torque', 'g-pressao', 'g-rel', 'g-pascal', 'g-oval', 'g-fuga', 'g-serpar'] },
  rapido: { n: 1, tipos: ['g-paq', 'g-mic', 'g-ohm', 'g-torque'] },
  uc1: { n: 1, tipos: ['g-pascal', 'g-pressao', 'g-paq'] },
  uc2: { n: 1, tipos: ['g-rel'] },
  uc3: { n: 2, tipos: ['g-oval', 'g-cil', 'g-tc', 'g-mic'] },
  uc4: { n: 2, tipos: ['g-fuga', 'g-ohm', 'g-pot'] },
  uc5: { n: 1, tipos: ['g-pot', 'g-serpar'] },
  uc6: { n: 1, tipos: ['g-ohm', 'g-pot'] },
};

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const pctTxt = (x) => `${fmtNum(x, Number.isInteger(x) ? 0 : 1)}%`;
const nomeArea = (a) => AREAS[a]?.curto ?? a;

function guardar() {
  if (!salvar(estado)) avisar('Não consegui salvar no aparelho. Baixe uma cópia em "Meu desempenho".');
}

function avisar(texto) {
  const el = document.getElementById('aviso');
  if (!el) return;
  el.textContent = texto;
  el.hidden = false;
  clearTimeout(avisar.t);
  avisar.t = setTimeout(() => { el.hidden = true; }, 4500);
}

function ir(rota) {
  if (location.hash === rota) render();
  else location.hash = rota;
}

// Medidor (identidade do app): arco de 0 a 100% com a marca da nota mínima.
function medidor(pct, rotulo) {
  const p = Math.max(0, Math.min(100, pct));
  const ang = (v) => Math.PI * (1 - v / 100);
  const ponto = (v, r) => [100 + r * Math.cos(ang(v)), 100 - r * Math.sin(ang(v))].map((n) => n.toFixed(1));
  const [x1, y1] = ponto(0, 80);
  const [x2, y2] = ponto(p, 80);
  const [mx1, my1] = ponto(NOTA_MINIMA, 66);
  const [mx2, my2] = ponto(NOTA_MINIMA, 94);
  const [nx, ny] = ponto(p, 62);
  const arco = p > 0 ? `<path d="M ${x1} ${y1} A 80 80 0 0 1 ${x2} ${y2}" class="med-valor${p >= NOTA_MINIMA ? ' ok' : ''}"/>` : '';
  return `<svg viewBox="0 0 200 120" class="medidor" role="img" aria-label="${esc(rotulo)}: ${pctTxt(p)}">
    <path d="M 20 100 A 80 80 0 0 1 180 100" class="med-fundo"/>${arco}
    <line x1="${mx1}" y1="${my1}" x2="${mx2}" y2="${my2}" class="med-marca"/>
    <line x1="100" y1="100" x2="${nx}" y2="${ny}" class="med-ponteiro"/><circle cx="100" cy="100" r="7" class="med-eixo"/>
    <text x="100" y="86" text-anchor="middle" class="med-num">${pctTxt(Math.round(p))}</text></svg>`;
}

function barra(pct, extra = '') {
  return `<div class="barra ${extra}" data-pct="${Math.max(0, Math.min(100, pct))}"><span></span></div>`;
}

function aplicarBarras() {
  for (const el of app.querySelectorAll('[data-pct]')) el.style.setProperty('--pct', `${el.dataset.pct}%`);
}

function tela(html, titulo) {
  app.innerHTML = html;
  aplicarBarras();
  document.title = titulo ? `${titulo} · Torque SENAI` : 'Torque · Simulado SENAI Manutenção Automotiva';
  const h1 = app.querySelector('h1');
  if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
  window.scrollTo(0, 0);
  // Depois de responder, mostra o traço que coincide (no nônio de 0,02 mm ele pode estar fora da tela).
  app.querySelector('.fig-destaque')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  marcarNav();
}

function marcarNav() {
  const rota = location.hash.split('/')[1] || '';
  for (const a of document.querySelectorAll('.nav a')) a.classList.toggle('ativo', a.dataset.rota === rota);
}

function voltar(href = '#/', texto = 'Início') {
  return `<a class="voltar" href="${href}">← ${esc(texto)}</a>`;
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
        <p>${BANCO.length} questões no estilo da prova escrita do SENAI, cálculos infinitos, leitura de paquímetro e micrômetro e roteiros da prova prática.</p>
      </div>
      <div class="hero-med">${medidor(pront, 'Prontidão')}<p class="med-rot">Prontidão · meta ${NOTA_MINIMA}%</p></div>
    </section>
    ${continuar}
    <div class="numeros">
      <div><strong>${vistas}</strong><span>questões vistas</span></div>
      <div><strong>${ultimo ? pctTxt(ultimo.pct) : '—'}</strong><span>último simulado</span></div>
      <div><strong>${erros}</strong><span>para revisar</span></div>
    </div>
    <nav class="ladrilhos" aria-label="O que você quer fazer">
      <a class="ladrilho destaque" href="#/simulados"><span class="ic">⏱</span><strong>Fazer simulado</strong><small>20 questões, 2 horas, nota mínima 60%</small></a>
      <a class="ladrilho" href="#/treino"><span class="ic">◎</span><strong>Treinar por assunto</strong><small>Com explicação na hora</small></a>
      <a class="ladrilho" href="#/erros"><span class="ic">↺</span><strong>Revisar erros</strong><small>${erros} questões erradas</small></a>
      <a class="ladrilho" href="#/bancada"><span class="ic">⌗</span><strong>Bancada de medição</strong><small>Paquímetro, micrômetro e cálculos</small></a>
      <a class="ladrilho" href="#/pratica"><span class="ic">⚙</span><strong>Prova prática</strong><small>Roteiros e itens que reprovam</small></a>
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

function cartaoQuestao(q, { escolhida = null, revelar = false, numero = '' } = {}) {
  const alts = q.alternativas.map((txt, i) => {
    let cls = 'alt';
    if (escolhida === i) cls += ' marcada';
    if (revelar && i === q.correta) cls += ' certa';
    if (revelar && escolhida === i && i !== q.correta) cls += ' errada';
    return `<button class="${cls}" data-acao="responder" data-i="${i}" ${revelar ? 'disabled' : ''} aria-pressed="${escolhida === i}">
      <span class="letra">${LETRAS[i]}</span><span>${esc(txt)}</span></button>`;
  }).join('');
  const zoom = estado.prefs.zoom;
  const fig = q.figura ? `<div class="fig-caixa zoom-${zoom}">${svgFigura(q.figura, { destaque: revelar })}</div>${botoesZoom()}` : '';
  return `<article class="questao">
    <p class="q-topo"><span class="chip">${esc(nomeArea(q.area))}</span>${numero}</p>
    ${q.contexto ? `<p class="q-contexto">${esc(q.contexto)}</p>` : ''}
    ${fig}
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
  const res = corrigir(s.questoes, s.respostas);
  const agora = Date.now();
  s.questoes.forEach((q, i) => { if (s.respostas[i] != null) estado.progresso = registrar(estado.progresso, q.id, s.respostas[i] === q.correta, agora); });
  estado.historico.unshift({ data: agora, tipo: s.tipo, ...res, duracaoSeg: Math.round((agora - s.inicio) / 1000), questoes: s.questoes, respostas: s.respostas, porTempo });
  estado.historico = estado.historico.slice(0, 30);
  estado.simulado = null;
  guardar();
  ir('#/resultado/0');
}

function rResultado(idx) {
  const h = estado.historico[Number(idx) || 0];
  if (!h) { ir('#/'); return; }
  const tipo = TIPOS_SIMULADO[h.tipo]?.nome ?? 'Simulado';
  const areas = Object.entries(h.porArea).sort((a, b) => a[1].pct - b[1].pct).map(([a, r]) => `
    <li><span>${esc(nomeArea(a))}</span>${barra(r.pct, r.pct >= NOTA_MINIMA ? 'ok' : 'baixa')}<span class="num">${r.acertos}/${r.total}</span></li>`).join('');
  const lista = h.questoes.map((q, i) => {
    const ok = h.respostas[i] === q.correta;
    return `<details class="rev ${ok ? 'ok' : 'nao'}"><summary><span class="selo-rev" aria-label="${ok ? 'Certa' : 'Errada'}">${ok ? '✓' : '✗'}</span>${i + 1}. ${esc(q.pergunta)}</summary>${cartaoQuestao(q, { escolhida: h.respostas[i], revelar: true })}</details>`;
  }).join('');
  const erradas = h.questoes.filter((q, i) => h.respostas[i] !== q.correta).length;
  tela(`${voltar()}<h1>Resultado</h1>
    <section class="resultado ${h.aprovado ? 'aprovado' : 'reprovado'}">
      ${medidor(h.pct, 'Nota')}
      <p class="selo">${h.aprovado ? 'APROVADO' : 'AINDA NÃO'}</p>
      <p>${esc(tipo)} · ${h.acertos} de ${h.total} certas · ${formatarTempo(h.duracaoSeg)}${h.porTempo ? ' · tempo esgotado' : ''}</p>
      <p class="nota">Critério do exame escrito (Firjan SENAI): ${NOTA_MINIMA}% ou mais no geral e em cada unidade.</p>
    </section>
    <h2>Por área</h2><ul class="areas">${areas}</ul>
    <div class="acoes">
      ${erradas ? `<button class="btn" data-acao="treinar-erradas" data-h="${Number(idx) || 0}">Treinar as ${erradas} que errei</button>` : ''}
      <a class="btn sec" href="#/simulados">Novo simulado</a>
    </div>
    <h2>Correção comentada</h2><div class="revisao">${lista}</div>`, 'Resultado');
}

// ---------- Treino (modo estudo) ----------
function rTreino() {
  const stats = estatisticas(BANCO, estado.progresso);
  const opcoes = Object.entries(AREAS).map(([k, a]) => {
    const s = stats[k] ?? { total: 0, dominio: 0, vistas: 0 };
    return `<label class="area-op"><input type="checkbox" name="area" value="${k}"><span><strong>${esc(a.nome)}</strong><small>${s.vistas}/${s.total} vistas · domínio ${pctTxt(s.dominio)}</small>${barra(s.dominio, 'fina')}</span></label>`;
  }).join('');
  tela(`${voltar()}<h1>Treinar por assunto</h1>
    <p class="nota">Escolha uma ou mais áreas (nenhuma = todas). A explicação aparece logo depois de cada resposta.</p>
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
  estado.progresso = registrar(estado.progresso, q.id, i === q.correta);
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
  estado.progresso = registrar(estado.progresso, b.tipo === 'paq' ? 'g-paq' : 'g-mic', Math.abs(v - b.valor) < 1e-6);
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
    <section class="cartao"><h2>Fontes</h2><ul class="fontes">
      <li><a href="https://certificacaoprofissional.firjan.com.br/firjansite/midias/20191015_174149_mc_0007r00_manual_do_candidato_manutencao_automotiva_6.pdf" target="_blank" rel="noopener noreferrer">Firjan SENAI — Manual do Candidato, Manutenção Automotiva (MC-0007)</a></li>
      <li><a href="https://static.portaldaindustria.com.br/media/filer_public/a2/c7/a2c7f602-feb1-4f09-ae0f-b3c3460c9d11/gep_-_plano_de_curso_-_manutencao_automotiva_-_hibrido_-_2023_-_ajustado.pdf" target="_blank" rel="noopener noreferrer">SENAI — Técnico em Manutenção Automotiva, documento de referência (2023)</a></li>
      <li><a href="https://static.portaldaindustria.com.br/media/filer_public/76/ad/76ad9f37-80c2-4302-840e-a7a625896256/ppc_tec_manut_automotiva_cfp_autom_poa_v_2024.pdf" target="_blank" rel="noopener noreferrer">SENAI-RS — Plano de curso 2024 (inclui eletromobilidade e ADAS)</a></li></ul></section>`, 'Como é a prova');
}

// ---------- Roteamento e eventos ----------
function render() {
  const partes = location.hash.replace(/^#\/?/, '').split('/');
  const [rota, arg] = partes;
  if (rota !== 'prova') clearInterval(relogio);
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
    default: return rInicio();
  }
}

app.addEventListener('click', (ev) => {
  const alvo = ev.target.closest('[data-acao]');
  if (!alvo || alvo.disabled) return;
  const { acao } = alvo.dataset;
  const s = estado.simulado;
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
      const lista = h.questoes.filter((q, i) => h.respostas[i] !== q.correta).map((q) => ({ ...q, alternativas: embaralhar(q.alternativas.map((t, i) => ({ t, ok: i === q.correta }))) }))
        .map((q) => ({ ...q, correta: q.alternativas.findIndex((x) => x.ok), alternativas: q.alternativas.map((x) => x.t) }));
      return iniciarEstudo(lista, 'Questões que errei no simulado', 'erros');
    }
    case 'estudo-proxima': return proximaEstudo();
    case 'estudo-fim': estado.estudo.atual = estado.estudo.questoes.length; guardar(); return rFimEstudo();
    case 'zoom': estado.prefs.zoom = Number(alvo.dataset.z); guardar(); return render();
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
});

window.addEventListener('hashchange', render);
window.addEventListener('storage', (ev) => { if (ev.key && ev.key.startsWith('torque-senai')) { estado = carregar(); render(); } });

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js?v=dev').catch(() => { /* sem offline, o app segue funcionando */ });
}

render();
