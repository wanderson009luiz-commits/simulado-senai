// Peças de tela usadas por todas as páginas. Nada aqui toca o DOM na hora do import.
import { AREAS } from './areas.js?v=dev';
import { NOTA_MINIMA, fmtNum } from './engine.js?v=dev';

export const LETRAS = ['A', 'B', 'C', 'D'];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const pctTxt = (x) => `${fmtNum(x, Number.isInteger(x) ? 0 : 1)}%`;
export const nomeArea = (a) => AREAS[a]?.curto ?? a;

export function avisar(texto) {
  const el = document.getElementById('aviso');
  if (!el) return;
  el.textContent = texto;
  el.hidden = false;
  clearTimeout(avisar.t);
  avisar.t = setTimeout(() => { el.hidden = true; }, 4500);
}

// Medidor (identidade do app): arco de 0 a 100% com a marca da nota mínima.
export function medidor(pct, rotulo, minimo = NOTA_MINIMA, aprovado = null) {
  const p = Math.max(0, Math.min(100, pct));
  const ang = (v) => Math.PI * (1 - v / 100);
  const ponto = (v, r) => [100 + r * Math.cos(ang(v)), 100 - r * Math.sin(ang(v))].map((n) => n.toFixed(1));
  const [x1, y1] = ponto(0, 80);
  const [x2, y2] = ponto(p, 80);
  const [mx1, my1] = ponto(minimo, 66);
  const [mx2, my2] = ponto(minimo, 94);
  const [nx, ny] = ponto(p, 62);
  const arco = p > 0 ? `<path d="M ${x1} ${y1} A 80 80 0 0 1 ${x2} ${y2}" class="med-valor${(aprovado ?? p >= minimo) ? ' ok' : ''}"/>` : '';
  return `<svg viewBox="0 0 200 120" class="medidor" role="img" aria-label="${esc(rotulo)}: ${pctTxt(p)}">
    <path d="M 20 100 A 80 80 0 0 1 180 100" class="med-fundo"/>${arco}
    <line x1="${mx1}" y1="${my1}" x2="${mx2}" y2="${my2}" class="med-marca"/>
    <line x1="100" y1="100" x2="${nx}" y2="${ny}" class="med-ponteiro"/><circle cx="100" cy="100" r="7" class="med-eixo"/>
    <text x="100" y="86" text-anchor="middle" class="med-num">${pctTxt(Math.round(p))}</text></svg>`;
}

export function barra(pct, extra = '') {
  return `<div class="barra ${extra}" data-pct="${Math.max(0, Math.min(100, pct))}"><span></span></div>`;
}

export function voltar(href = '#/', texto = 'Início') {
  return `<a class="voltar" href="${href}">← ${esc(texto)}</a>`;
}

export function marcarNav() {
  const rota = location.hash.split('/')[1] || '';
  for (const a of document.querySelectorAll('.nav a')) a.classList.toggle('ativo', a.dataset.rota === rota);
}

export function aplicarBarras(raiz) {
  for (const el of raiz.querySelectorAll('[data-pct]')) el.style.setProperty('--pct', `${el.dataset.pct}%`);
}

// `manterRolagem` serve às telas que crescem a cada toque (oficina): não voltar ao topo.
export function tela(html, titulo, { manterRolagem = false } = {}) {
  const app = document.getElementById('app');
  const y = window.scrollY;
  app.innerHTML = html;
  aplicarBarras(app);
  document.title = titulo ? `${titulo} · Torque SENAI` : 'Torque · Simulado SENAI Manutenção Automotiva';
  if (manterRolagem) {
    window.scrollTo(0, y);
  } else {
    const h1 = app.querySelector('h1');
    if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
    window.scrollTo(0, 0);
  }
  // Depois de responder, mostra o traço que coincide (no nônio de 0,02 mm ele pode estar fora da tela).
  app.querySelector('.fig-destaque')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  marcarNav();
}
