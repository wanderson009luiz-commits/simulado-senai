// Resumos de estudo: uma página por área, com o essencial, as pegadinhas e o caminho para treinar.
import RESUMOS from '../data/resumos.js?v=dev';
import { AREAS } from './areas.js?v=dev';
import { esc, tela, voltar } from './ui.js?v=dev';

export function telaResumos() {
  const itens = Object.entries(AREAS)
    .map(([k, a]) => `<a class="item" href="#/resumo/${k}"><strong>${esc(a.nome)}</strong><small>${RESUMOS[k].essencial.length} pontos · ${RESUMOS[k].pegadinhas.length} pegadinhas</small></a>`)
    .join('');
  tela(`${voltar()}<h1>Resumos para estudar</h1><p class="nota">Leia o resumo, feche a tela, tente lembrar e só então treine a área.</p><div class="lista">${itens}</div>`, 'Resumos');
}

export function telaResumo(area) {
  const r = RESUMOS[area];
  if (!r) return false;
  const lista = (itens) => `<ul>${itens.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;
  tela(`${voltar('#/resumo', 'Resumos')}<h1>${esc(AREAS[area].nome)}</h1>
    <section class="cartao"><h2>O essencial</h2>${lista(r.essencial)}</section>
    <section class="cartao pegadinha"><h2>Pegadinhas de prova</h2>${lista(r.pegadinhas)}</section>
    <div class="acoes"><button class="btn" data-acao="treinar-area" data-area="${area}">Treinar 10 questões desta área</button></div>`, AREAS[area].curto);
  return true;
}
