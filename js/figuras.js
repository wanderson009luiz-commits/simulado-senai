// Desenho (SVG) do paquímetro e do micrômetro para as leituras. Só atributos de apresentação e
// classes CSS, porque a política de segurança da página bloqueia atributo de estilo embutido.
import { RES_PAQUIMETRO } from './geradores.js?v=dev';
import { svgComparador, svgOnda, svgCircuito, svgVistas, htmlTabela } from './figuras-extra.js?v=dev';

const NS = 'http://www.w3.org/2000/svg';
const f2 = (x) => Math.round(x * 100) / 100;

// Paquímetro métrico. destaque = mostrar o traço do nônio que coincide (depois de responder).
export function svgPaquimetro({ valor, res = 0.05 }, { destaque = false } = {}) {
  const cfg = RES_PAQUIMETRO[String(res)];
  const S = 20; // unidades de desenho por milímetro
  const passo = cfg.comp / cfg.n;
  const inteiro = Math.floor(valor + 1e-9);
  const k = Math.round((valor - inteiro) / res);
  const inicio = Math.max(0, inteiro - 6);
  const fim = inteiro + cfg.comp + 7;
  const W = (fim - inicio) * S;
  const H = 190;
  const x = (mm) => f2((mm - inicio) * S);
  const yLinha = 96; // divisa entre a escala fixa e o nônio
  const partes = [];
  partes.push(`<rect x="0" y="18" width="${W}" height="${yLinha - 18}" rx="6" class="fig-corpo"/>`);
  const xn0 = x(valor) - 40;
  partes.push(`<rect x="${f2(xn0)}" y="${yLinha}" width="${f2(cfg.comp * S + 80)}" height="70" rx="6" class="fig-cursor"/>`);
  for (let mm = inicio; mm <= fim; mm++) {
    const alto = mm % 10 === 0 ? 34 : mm % 5 === 0 ? 24 : 15;
    partes.push(`<line x1="${x(mm)}" y1="${yLinha - alto}" x2="${x(mm)}" y2="${yLinha}" class="fig-traco"/>`);
    if (mm % 10 === 0) partes.push(`<text x="${x(mm)}" y="${yLinha - 42}" class="fig-num" text-anchor="middle">${mm / 10}</text>`);
  }
  const rotulo = res === 0.1 ? 1 : res === 0.05 ? 2 : 5;
  for (let i = 0; i <= cfg.n; i++) {
    const xi = x(valor + i * passo);
    const marcado = destaque && i === k;
    const alto = i % rotulo === 0 ? 26 : 16;
    partes.push(`<line x1="${xi}" y1="${yLinha}" x2="${xi}" y2="${yLinha + alto}" class="${marcado ? 'fig-traco fig-destaque' : 'fig-traco'}"/>`);
    if (i % rotulo === 0) {
      const n = res === 0.1 ? i : (i * res * 10).toFixed(0);
      partes.push(`<text x="${xi}" y="${yLinha + 46}" class="fig-num fig-num-p" text-anchor="middle">${n}</text>`);
    }
  }
  if (destaque) {
    partes.push(`<line x1="${x(valor)}" y1="${yLinha - 60}" x2="${x(valor)}" y2="${yLinha + 62}" class="fig-zero"/>`);
  }
  partes.push(`<text x="${x(inicio) + 8}" y="${H - 6}" class="fig-legenda">mm · resolução ${String(res).replace('.', ',')}</text>`);
  return `<svg xmlns="${NS}" viewBox="0 0 ${W} ${H}" class="fig fig-paq" role="img" aria-label="Paquímetro: leia a medida indicada">${partes.join('')}</svg>`;
}

// Micrômetro 0–25 mm com resolução de 0,01 mm.
export function svgMicrometro({ valor }, { destaque = false } = {}) {
  const S = 36; // unidades por mm na bainha
  const inteiro = Math.floor(valor + 1e-9);
  const resto = Math.round((valor - inteiro) * 100) / 100;
  const meio = resto >= 0.5 ? 1 : 0;
  const div = Math.round((resto - meio * 0.5) * 100);
  const inicio = Math.max(0, inteiro - 5);
  const xb = (mm) => f2((mm - inicio) * S + 30);
  const borda = xb(valor);
  const W = borda + 260;
  const H = 260;
  const ref = 130;
  const passo = 13;
  const partes = [];
  partes.push(`<rect x="10" y="${ref - 34}" width="${f2(borda - 10)}" height="68" class="fig-corpo"/>`);
  partes.push(`<line x1="10" y1="${ref}" x2="${borda}" y2="${ref}" class="fig-traco"/>`);
  for (let mm = inicio; mm <= valor + 1e-9; mm++) {
    partes.push(`<line x1="${xb(mm)}" y1="${ref - (mm % 5 === 0 ? 26 : 18)}" x2="${xb(mm)}" y2="${ref}" class="fig-traco"/>`);
    if (mm % 5 === 0) partes.push(`<text x="${xb(mm)}" y="${ref - 34}" class="fig-num" text-anchor="middle">${mm}</text>`);
  }
  for (let m = inicio + 0.5; m <= valor + 1e-9; m += 1) {
    partes.push(`<line x1="${xb(m)}" y1="${ref}" x2="${xb(m)}" y2="${ref + 18}" class="fig-traco"/>`);
  }
  // Tambor: os números crescem para cima (o tambor desce na frente quando abre).
  partes.push(`<rect x="${borda}" y="18" width="200" height="${H - 36}" rx="10" class="fig-tambor"/>`);
  for (let i = div - 8; i <= div + 8; i++) {
    const y = f2(ref - (i - div) * passo);
    const rot = ((i % 50) + 50) % 50;
    const longo = rot % 5 === 0;
    const marcado = destaque && i === div;
    partes.push(`<line x1="${borda}" y1="${y}" x2="${f2(borda + (longo ? 34 : 20))}" y2="${y}" class="${marcado ? 'fig-traco fig-destaque' : 'fig-traco'}"/>`);
    if (longo) partes.push(`<text x="${f2(borda + 42)}" y="${f2(y + 7)}" class="fig-num">${rot}</text>`);
  }
  partes.push(`<text x="16" y="${H - 8}" class="fig-legenda">mm · resolução 0,01</text>`);
  if (destaque) partes.push(`<rect x="10" y="${ref - 2}" width="${f2(borda - 10)}" height="4" class="fig-ref"/>`);
  return `<svg xmlns="${NS}" viewBox="0 0 ${f2(W)} ${H}" class="fig fig-mic" role="img" aria-label="Micrômetro: leia a medida indicada" data-meio="${meio}">${partes.join('')}</svg>`;
}

export function svgFigura(figura, opcoes) {
  if (!figura) return '';
  if (figura.tipo === 'paquimetro') return svgPaquimetro(figura, opcoes);
  if (figura.tipo === 'micrometro') return svgMicrometro(figura, opcoes);
  if (figura.tipo === 'comparador') return svgComparador(figura);
  if (figura.tipo === 'onda') return svgOnda(figura);
  if (figura.tipo === 'circuito') return svgCircuito(figura);
  if (figura.tipo === 'vistas') return svgVistas(figura);
  if (figura.tipo === 'tabela') return htmlTabela(figura);
  return '';
}
