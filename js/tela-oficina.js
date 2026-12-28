// Telas da oficina virtual: lista de casos e o atendimento passo a passo.
import CASOS from '../data/oficina.js?v=dev';
import { agir, avaliar, melhor, novaTentativa, tentativaValida, NOTA_PRATICA } from './oficina.js?v=dev';
import { LETRAS, esc, medidor, nomeArea, tela, voltar } from './ui.js?v=dev';
import { svgFigura } from './figuras.js?v=dev';

// Uma tentativa por caso (dá para sair no meio e voltar) e o melhor resultado de cada um.
const objeto = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const oficina = (estado) => {
  const of = estado.oficina;
  of.melhor = objeto(of.melhor);
  of.tentativas = objeto(of.tentativas);
  return of;
};

// Unidade e área; quando têm o mesmo nome, aparece uma vez só.
const rotulos = (c) => [...new Set([c.uc, nomeArea(c.area)])];

// Como cada verificação feita é marcada no relatório; as de apoio ficam sem selo.
const SELOS = { chave: ['✓', 'Verificação indispensável'], erro: ['✗', 'Não prova a causa'], risco: ['✗', 'Ação de risco'] };

export function telaLista(estado) {
  const of = oficina(estado);
  const feitos = CASOS.filter((c) => of.melhor[c.id]?.ok).length;
  const itens = CASOS.map((c) => {
    const r = of.melhor[c.id];
    const selo = r ? ` · ${r.ok ? 'aprovado' : 'refazer'} (${Number(r.nota) || 0})` : '';
    return `<a class="item" href="#/oficina/${c.id}"><strong>${esc(c.titulo)}</strong><small>${esc(rotulos(c).join(' · '))}${selo}</small></a>`;
  }).join('');
  tela(`${voltar()}<h1>Oficina virtual</h1>
    <p class="nota">Casos no modelo da prova prática: leia a ordem de serviço, proteja-se, teste, diagnostique e conserte. Aprova com nota ${NOTA_PRATICA} ou mais e nenhum erro de segurança. ${feitos} de ${CASOS.length} aprovados.</p>
    <div class="lista">${itens}</div>`, 'Oficina virtual');
}

// Lista de opções de uma etapa. Só depois do fim aparece qual era a certa.
function opcoes(textos, ordem, escolhida, acao, revelar) {
  return `<div class="alts">${ordem.map((original, i) => {
    let cls = 'alt';
    if (escolhida === original) cls += ' marcada';
    if (revelar && original === 0) cls += ' certa';
    if (revelar && escolhida === original && original !== 0) cls += ' errada';
    return `<button class="${cls}" data-acao="${acao}" data-i="${original}" ${escolhida != null ? 'disabled' : ''} aria-pressed="${escolhida === original}"><span class="letra">${LETRAS[i]}</span><span>${esc(textos[original])}</span></button>`;
  }).join('')}</div>`;
}

export function telaCaso(estado, id, { manterRolagem = false } = {}) {
  const caso = CASOS.find((c) => c.id === id);
  if (!caso) return false;
  const of = oficina(estado);
  if (!tentativaValida(of.tentativas[id], caso)) of.tentativas[id] = novaTentativa(caso);
  of.aberto = id;
  const t = of.tentativas[id];
  const fim = t.etapa === 'fim';
  const porId = new Map(caso.testes.map((x) => [x.id, x]));
  let gasto = 0;
  const feitos = t.feitos.map((tid) => {
    const x = porId.get(tid);
    gasto += x.min;
    const marca = fim ? ` achado-${x.tipo}` : '';
    // Selo ✓/✗ como na correção das questões: o resultado não depende só da cor.
    const [sinal, nome] = (fim && SELOS[x.tipo]) || [];
    const selo = sinal ? `<b class="selo-rev" role="img" aria-label="${nome}" title="${nome}">${sinal}</b>` : '';
    return `<li class="achado${marca}"><strong>${selo}${esc(x.t)}</strong><span>${esc(x.r)}</span>${x.f ? `<div class="fig-caixa">${svgFigura(x.f, {})}</div>` : ''}</li>`;
  }).join('');
  const pendentes = t.ordem.testes.filter((tid) => !t.feitos.includes(tid))
    .map((tid) => `<button class="alt" data-acao="of-teste" data-t="${tid}"><span>${esc(porId.get(tid).t)}<small class="coment">${porId.get(tid).min} min</small></span></button>`).join('');

  let html = `${voltar('#/oficina', 'Oficina')}<h1>${esc(caso.titulo)}</h1>
    <p class="chips">${rotulos(caso).map((r, i) => `<span class="chip${i ? ' chip-nivel' : ''}">${esc(r)}</span>`).join('')}</p>
    <section class="cartao"><h2>Ordem de serviço</h2><p>${esc(caso.os)}</p></section>
    <section class="cartao etapa"><h2>1. Antes de começar</h2><p>${esc(caso.seguranca.p)}</p>
      ${opcoes(caso.seguranca.o, t.ordem.seg, t.seguranca, 'of-seg', fim)}
      ${fim ? `<p class="nota">${esc(caso.seguranca.e)}</p>` : ''}</section>`;

  if (t.etapa !== 'seguranca') {
    html += `<section class="cartao etapa"><h2>2. Verificações</h2>
      <p class="nota">Tempo de bancada: ${gasto} min. Faça só o que ajuda a provar a causa.</p>
      ${feitos ? `<ol class="achados">${feitos}</ol>` : ''}
      ${t.etapa === 'testes' ? `<div class="opcoes-seq">${pendentes}</div><button class="btn cheio" data-acao="of-concluir">Já sei a causa</button>` : ''}</section>`;
  }
  if (['diagnostico', 'conserto', 'fim'].includes(t.etapa)) {
    html += `<section class="cartao etapa"><h2>3. Qual é a causa?</h2>
      ${opcoes(caso.diagnostico, t.ordem.diag, t.diagnostico, 'of-diag', fim)}
      ${t.etapa === 'diagnostico' ? '<button class="btn-link" data-acao="of-voltar">← Fazer mais verificações</button>' : ''}</section>`;
  }
  if (['conserto', 'fim'].includes(t.etapa)) {
    html += `<section class="cartao etapa"><h2>4. Conserto e conferência</h2>
      ${opcoes(caso.conserto, t.ordem.cons, t.conserto, 'of-cons', fim)}</section>`;
  }
  if (fim) {
    const r = avaliar(caso, t);
    const lista = (titulo, itens, cls) => (itens.length ? `<section class="cartao ${cls}"><h2>${titulo}</h2><ul>${itens.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>` : '');
    const proximo = CASOS[(CASOS.indexOf(caso) + 1) % CASOS.length];
    html += `<section class="resultado ${r.aprovado ? 'aprovado' : 'reprovado'}" role="status">
        ${medidor(r.nota, 'Nota', NOTA_PRATICA, r.aprovado)}
        <p class="selo">${r.aprovado ? 'APROVADO' : 'REFAZER'}</p>
        <p>Nota ${r.nota}${r.criticos.length ? ', mas erro de segurança reprova' : ''} · ${r.minutos} min de bancada (o essencial leva ${r.essencial} min)</p>
      </section>
      ${lista('Erros de segurança (reprovam)', r.criticos, 'critico')}
      ${lista('Onde perdeu pontos', r.falhas, '')}
      <section class="cartao"><h2>O raciocínio</h2><p>${esc(caso.e)}</p></section>
      <div class="acoes"><button class="btn sec" data-acao="of-novo">Refazer este caso</button><a class="btn" href="#/oficina/${proximo.id}">Próximo caso</a></div>`;
  }
  tela(html, caso.titulo, { manterRolagem });
  return true;
}

// Cliques da oficina (data-acao começando com "of-").
export function acaoOficina(estado, guardar, acao, alvo) {
  const of = oficina(estado);
  const caso = CASOS.find((c) => c.id === of.aberto);
  if (!caso || !of.tentativas[caso.id]) return;
  if (acao === 'of-novo') {
    of.tentativas[caso.id] = novaTentativa(caso);
    guardar();
    telaCaso(estado, caso.id);
    return;
  }
  const mapa = { 'of-seg': 'seguranca', 'of-teste': 'teste', 'of-concluir': 'concluir', 'of-voltar': 'voltar-testes', 'of-diag': 'diagnostico', 'of-cons': 'conserto' };
  const antes = of.tentativas[caso.id];
  const t = agir(antes, mapa[acao], acao === 'of-teste' ? alvo.dataset.t : Number(alvo.dataset.i));
  if (t === antes) return;
  of.tentativas[caso.id] = t;
  if (t.etapa === 'fim') {
    const r = avaliar(caso, t);
    of.melhor[caso.id] = melhor(of.melhor[caso.id], { nota: r.nota, ok: r.aprovado });
  }
  guardar();
  telaCaso(estado, caso.id, { manterRolagem: true });
  // Leva o olho ao que acabou de aparecer.
  const app = document.getElementById('app');
  const destino = acao === 'of-teste' ? app.querySelector('.achado:last-child') : t.etapa === 'fim' ? app.querySelector('.resultado') : [...app.querySelectorAll('.etapa')].at(-1);
  destino?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}
