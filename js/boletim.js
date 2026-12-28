// Boletim do simulado, no formato de banca: critério por unidade, nível, área, tempo e o que estudar.
import { NOTA_MINIMA, formatarTempo } from './engine.js?v=dev';
import { TIPOS_SIMULADO } from './areas.js?v=dev';
import { barra, esc, medidor, nomeArea } from './ui.js?v=dev';

const NIVEIS = { 1: 'Fáceis', 2: 'Médias', 3: 'Difíceis' };

function linha(rotulo, r) {
  const ok = r.pct >= NOTA_MINIMA;
  return `<li><span>${esc(rotulo)}</span>${barra(r.pct, ok ? 'ok' : 'baixa')}<span class="num">${r.acertos}/${r.total}</span></li>`;
}

// Áreas em que perdeu pontos, da pior para a melhor (no máximo 3).
export function areasFracas(porArea, max = 3) {
  return Object.entries(porArea)
    .filter(([, r]) => r.acertos < r.total)
    .sort((a, b) => a[1].pct - b[1].pct || (b[1].total - b[1].acertos) - (a[1].total - a[1].acertos))
    .slice(0, max)
    .map(([a]) => a);
}

function htmlTempo(h) {
  const tempos = h.tempos ?? [];
  if (!tempos.some((t) => t > 0)) return '';
  const limite = (TIPOS_SIMULADO[h.tipo]?.duracaoMin ?? 0) * 60;
  const media = tempos.reduce((s, t) => s + t, 0) / tempos.length;
  const lentas = tempos.map((t, i) => ({ t, i })).sort((a, b) => b.t - a.t).slice(0, 3)
    .map(({ t, i }) => `<li>Questão ${i + 1} (${esc(nomeArea(h.questoes[i].area))}): ${formatarTempo(t)} ${h.respostas[i] === h.questoes[i].correta ? '✓' : '✗'}</li>`).join('');
  return `<section class="cartao"><h2>Seu tempo</h2>
    <p>Usou ${formatarTempo(h.duracaoSeg)}${limite ? ` de ${formatarTempo(limite)}` : ''}. Média de ${formatarTempo(media)} por questão${limite ? `; a prova permite ${formatarTempo(limite / tempos.length)}` : ''}.</p>
    <p class="nota">As mais demoradas:</p><ul>${lentas}</ul></section>`;
}

export function htmlBoletim(h) {
  const tipo = TIPOS_SIMULADO[h.tipo]?.nome ?? 'Simulado';
  const unidades = h.porUnidade?.length
    ? `<h2>Por unidade (mínimo ${NOTA_MINIMA}% em cada)</h2><ul class="areas">${h.porUnidade.map((u) => linha(`${u.pct >= NOTA_MINIMA ? '✓' : '✗'} ${u.nome}`, u)).join('')}</ul>`
    : '';
  const niveis = h.porNivel
    ? `<h2>Por dificuldade</h2><ul class="areas">${Object.entries(h.porNivel).map(([n, r]) => linha(NIVEIS[n] ?? n, r)).join('')}</ul>`
    : '';
  const areas = Object.entries(h.porArea ?? {}).sort((a, b) => a[1].pct - b[1].pct).map(([a, r]) => linha(nomeArea(a), r)).join('');
  const fracas = areasFracas(h.porArea ?? {}).map((a) => `<li class="estudar"><strong>${esc(nomeArea(a))}</strong>
      <span><a class="btn-link" href="#/resumo/${a}">Ler o resumo</a> · <button class="btn-link" data-acao="treinar-area" data-area="${a}">Treinar 10</button></span></li>`).join('');
  return `<section class="resultado ${h.aprovado ? 'aprovado' : 'reprovado'}">
      ${medidor(h.pct, 'Nota', NOTA_MINIMA, h.aprovado === true)}
      <p class="selo">${h.aprovado ? 'APROVADO' : 'AINDA NÃO'}</p>
      <p>${esc(tipo)} · ${h.acertos} de ${h.total} certas · ${formatarTempo(h.duracaoSeg)}${h.porTempo ? ' · tempo esgotado' : ''}</p>
      <p class="nota">Critério do exame escrito (Firjan SENAI): ${NOTA_MINIMA}% ou mais no geral e em cada unidade.${h.emBranco ? ` Em branco: ${h.emBranco}.` : ''}</p>
    </section>
    ${unidades}
    ${fracas ? `<h2>O que estudar agora</h2><ul class="lista estudo">${fracas}</ul>` : ''}
    <h2>Por área</h2><ul class="areas">${areas}</ul>
    ${niveis}
    ${htmlTempo(h)}`;
}
