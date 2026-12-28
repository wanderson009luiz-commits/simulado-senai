// Figuras das questões: relógio comparador, osciloscópio, circuitos, tabela e vistas ortográficas.
// Só atributos de apresentação e classes CSS (a política de segurança bloqueia atributo de estilo).
const NS = 'http://www.w3.org/2000/svg';
const f1 = (x) => Math.round(x * 10) / 10;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const svg = (w, h, cls, rotulo, corpo) => `<svg xmlns="${NS}" viewBox="0 0 ${w} ${h}" class="fig ${cls}" role="img" aria-label="${esc(rotulo)}">${corpo}</svg>`;
const linha = (x1, y1, x2, y2, cls = 'fig-traco') => `<line x1="${f1(x1)}" y1="${f1(y1)}" x2="${f1(x2)}" y2="${f1(y2)}" class="${cls}"/>`;
const texto = (x, y, t, cls = 'fig-num fig-num-p', ancora = 'middle') => `<text x="${f1(x)}" y="${f1(y)}" class="${cls}" text-anchor="${ancora}">${esc(t)}</text>`;
const circulo = (x, y, r, cls) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" class="${cls}"/>`;

// ---------- Relógio comparador (0,01 mm; 1 volta = 1 mm; contador de voltas de 10 mm) ----------
export function svgComparador({ valor }) {
  const C = 170;
  const p = [circulo(C, C, 160, 'fig-corpo'), circulo(C, C, 146, 'fig-cursor')];
  const ang = (i, de = 100) => (i / de) * 2 * Math.PI - Math.PI / 2;
  for (let i = 0; i < 100; i++) {
    const r1 = i % 10 === 0 ? 120 : i % 5 === 0 ? 128 : 134;
    const a = ang(i);
    p.push(linha(C + r1 * Math.cos(a), C + r1 * Math.sin(a), C + 142 * Math.cos(a), C + 142 * Math.sin(a)));
    if (i % 10 === 0) p.push(texto(C + 104 * Math.cos(a), C + 104 * Math.sin(a) + 7, i));
  }
  p.push(circulo(C, 112, 38, 'fig-corpo'));
  for (let i = 0; i < 10; i++) {
    const a = ang(i, 10);
    p.push(linha(C + 30 * Math.cos(a), 112 + 30 * Math.sin(a), C + 36 * Math.cos(a), 112 + 36 * Math.sin(a)));
    p.push(texto(C + 21 * Math.cos(a), 112 + 21 * Math.sin(a) + 4, i, 'fig-mini'));
  }
  const voltas = ang(valor, 10);
  p.push(linha(C, 112, C + 24 * Math.cos(voltas), 112 + 24 * Math.sin(voltas), 'fig-ponteiro-p'));
  const cent = ang(Math.round(valor * 100) % 100);
  p.push(linha(C, C, C + 122 * Math.cos(cent), C + 122 * Math.sin(cent), 'fig-ponteiro'));
  p.push(circulo(C, C, 8, 'fig-eixo'));
  p.push(texto(C, C + 62, '0,01 mm', 'fig-legenda'));
  return svg(340, 340, 'fig-comp', 'Relógio comparador: ponteiro grande e contador de voltas', p.join(''));
}

// ---------- Osciloscópio ----------
const L = 60;
const T = 14;
const W = 560;
const H = 240;

function grade(rotuloY, legenda, yMin, yMax) {
  const p = [`<rect x="${L}" y="${T}" width="${W}" height="${H}" class="fig-tela"/>`];
  for (let i = 1; i < 10; i++) p.push(linha(L + (W * i) / 10, T, L + (W * i) / 10, T + H, 'fig-grade'));
  for (let i = 1; i < 8; i++) p.push(linha(L, T + (H * i) / 8, L + W, T + (H * i) / 8, 'fig-grade'));
  for (let i = 0; i <= 4; i++) {
    const v = yMin + ((yMax - yMin) * i) / 4;
    p.push(texto(L - 8, T + H - (H * i) / 4 + 5, String(Math.round(v * 100) / 100).replace('.', ','), 'fig-mini', 'end'));
  }
  p.push(texto(8, T + H * 0.625 + 5, rotuloY, 'fig-mini', 'start'));
  p.push(texto(L + W, T + H + 24, legenda, 'fig-mini', 'end'));
  return p;
}

const amostra = (n, fn) => Array.from({ length: n + 1 }, (_, i) => [i / n, fn(i / n)]);
const traco = (pontos, yMin, yMax, cls) => {
  const d = pontos
    .map(([x, y]) => `${f1(L + x * W)},${f1(T + H - ((Math.min(yMax, Math.max(yMin, y)) - yMin) / (yMax - yMin)) * H)}`)
    .join(' ');
  return `<polyline points="${d}" class="${cls}"/>`;
};
const ruido = (x) => Math.sin(x * 397) * 0.5 + Math.sin(x * 911) * 0.3 + Math.sin(x * 151) * 0.2;
const degrau = (v) => Math.tanh(4 * v);

export const FORMAS = {
  'lambda-boa': { y: [0, 1], un: 'V', leg: '1 s/div', f: (x) => 0.5 + 0.38 * degrau(Math.sin(x * 2 * Math.PI * 9)) + 0.015 * ruido(x) },
  'lambda-lenta': { y: [0, 1], un: 'V', leg: '1 s/div', f: (x) => 0.45 + 0.17 * Math.sin(x * 2 * Math.PI * 1.6) + 0.01 * ruido(x) },
  'lambda-rica': { y: [0, 1], un: 'V', leg: '1 s/div', f: (x) => 0.82 + 0.02 * ruido(x) },
  'lambda-pobre': { y: [0, 1], un: 'V', leg: '1 s/div', f: (x) => 0.13 + 0.02 * ruido(x) },
  ckp: { y: [-10, 10], un: 'V', leg: '2 ms/div', f: (x) => { const d = (x * 40) % 20; return d >= 17.99 ? 0 : 6.5 * Math.sin(x * 40 * 2 * Math.PI); } },
  'ckp-dente': { y: [-10, 10], un: 'V', leg: '2 ms/div', f: (x) => { const i = Math.floor(x * 40); if (i % 20 >= 18) return 0; return (i === 7 || i === 27 ? 1.4 : 6.5) * Math.sin(x * 40 * 2 * Math.PI); } },
  hall: { y: [-1, 6], un: 'V', leg: '5 ms/div', f: (x) => ((x * 8) % 1 < 0.5 ? 5 : 0.1) },
  'hall-falha': { y: [-1, 6], un: 'V', leg: '5 ms/div', f: (x) => ((x * 8) % 1 < 0.5 && Math.floor(x * 8) !== 4 ? 5 : 0.1) },
  injetor: { y: [-10, 80], un: 'V', leg: '1 ms/div', f: (x) => (x < 0.25 ? 12.5 : x < 0.55 ? 0.7 : x < 0.6 ? 68 - (x - 0.55) * 900 : 12.5 + (x < 0.68 ? (0.68 - x) * 130 : 0)) },
  'ripple-bom': { y: [13, 15], un: 'V', leg: '2 ms/div', f: (x) => 14.2 + 0.06 * Math.abs(Math.sin(x * 36 * Math.PI)) },
  'ripple-diodo': { y: [13, 15], un: 'V', leg: '2 ms/div', f: (x) => { const d = (x * 6) % 1; return d > 0.62 ? 14.2 - 0.85 * Math.sin(((d - 0.62) / 0.38) * Math.PI) : 14.2 + 0.06 * Math.abs(Math.sin(x * 36 * Math.PI)); } },
};

const BITS = [0, 1, 1, 0, 1, 0, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0, 1];
const bit = (x) => BITS[Math.min(BITS.length - 1, Math.floor(x * BITS.length))];

export function svgOnda({ forma, duty, periodo }) {
  if (forma === 'pwm') {
    const p = grade('V', `${String(periodo / 2.5).replace('.', ',')} ms/div`, 0, 16);
    p.push(traco(amostra(800, (x) => ((x * 4) % 1 < duty / 100 ? 12 : 0.3)), 0, 16, 'fig-sinal'));
    return svg(640, 290, 'fig-onda', 'Osciloscópio: sinal em onda quadrada', p.join(''));
  }
  if (forma === 'can' || forma === 'can-curto') {
    const p = grade('V', '10 µs/div', 0, 5);
    const alto = (x) => (bit(x) ? 3.5 : 2.5) + 0.03 * ruido(x);
    const baixo = (x) => (forma === 'can-curto' ? alto(x) - 0.06 : (bit(x) ? 1.5 : 2.5) + 0.03 * ruido(x));
    p.push(traco(amostra(600, alto), 0, 5, 'fig-sinal'), traco(amostra(600, baixo), 0, 5, 'fig-sinal-2'));
    p.push(texto(L + 6, T + 16, 'canal 1: CAN-H', 'fig-mini fig-c1', 'start'), texto(L + 6, T + 32, 'canal 2: CAN-L', 'fig-mini fig-c2', 'start'));
    return svg(640, 290, 'fig-onda', 'Osciloscópio: rede CAN, canais H e L', p.join(''));
  }
  const s = FORMAS[forma];
  const p = grade(s.un, s.leg, s.y[0], s.y[1]);
  p.push(traco(amostra(800, s.f), s.y[0], s.y[1], 'fig-sinal'));
  return svg(640, 290, 'fig-onda', 'Osciloscópio: forma de onda medida', p.join(''));
}

// ---------- Circuitos ----------
const volts = (v) => (typeof v === 'number' ? `${v.toFixed(1).replace('.', ',')} V` : v);
const caixa = (x, y, w, h, rotulo) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" class="fig-cursor"/>${texto(x + w / 2, y + h / 2 + 6, rotulo)}`;
const fio = (...pts) => `<polyline points="${pts.map((p) => p.join(',')).join(' ')}" class="fig-fio"/>`;
const massa = (x, y) => linha(x - 16, y, x + 16, y, 'fig-fio') + linha(x - 10, y + 7, x + 10, y + 7, 'fig-fio') + linha(x - 4, y + 14, x + 4, y + 14, 'fig-fio');
const bateria = (x, y) => `${linha(x - 20, y, x + 20, y, 'fig-fio')}${linha(x - 10, y + 12, x + 10, y + 12, 'fig-fio')}${linha(x - 20, y + 24, x + 20, y + 24, 'fig-fio')}${linha(x - 10, y + 36, x + 10, y + 36, 'fig-fio')}${texto(x - 30, y + 6, '+')}${texto(x - 30, y + 38, '−')}`;
const lampada = (x, y) => circulo(x, y, 24, 'fig-cursor') + linha(x - 17, y - 17, x + 17, y + 17) + linha(x + 17, y - 17, x - 17, y + 17);
const chave = (x, y, aberta) => `${circulo(x, y, 4, 'fig-eixo')}${circulo(x + 50, y, 4, 'fig-eixo')}${linha(x, y, x + 48, aberta ? y - 22 : y - 2, 'fig-fio')}`;
const ponto = (x, y, letra, valor, lado) => {
  const rotulo = `${letra}: ${volts(valor)}`;
  const t = lado === 'direita' ? texto(x + 14, y + 7, rotulo, 'fig-num fig-num-p fig-c2', 'start') : texto(x, y - 24, rotulo, 'fig-num fig-num-p fig-c2');
  return circulo(x, y, 6, 'fig-medida') + t;
};

function circuitoQueda({ leituras }) {
  const p = [bateria(120, 130), fio([120, 130], [120, 60], [180, 60]), caixa(180, 40, 90, 40, 'Fusível'), fio([270, 60], [330, 60]), chave(330, 60, false), fio([380, 60], [500, 60], [500, 126]), lampada(500, 150), fio([500, 174], [500, 240]), massa(500, 240), fio([120, 166], [120, 240]), massa(120, 240)];
  p.push(ponto(120, 100, 'Bat', leituras.bat, 'direita'), ponto(300, 60, 'A', leituras.a), ponto(430, 60, 'B', leituras.b), ponto(500, 100, 'C', leituras.c, 'direita'), ponto(500, 210, 'D', leituras.d, 'direita'));
  p.push(texto(320, 294, 'Tensões medidas em relação ao negativo', 'fig-mini'), texto(320, 318, 'da bateria, com o circuito ligado.', 'fig-mini'));
  return svg(640, 330, 'fig-circ', 'Esquema: bateria, fusível, interruptor, lâmpada e massa, com tensões medidas', p.join(''));
}

function circuitoRele() {
  const p = ['<rect x="230" y="80" width="200" height="140" rx="10" class="fig-corpo"/>', texto(330, 72, 'Relé')];
  p.push('<rect x="256" y="130" width="34" height="56" class="fig-cursor"/>', linha(256, 186, 290, 130), fio([273, 130], [273, 96]), fio([273, 186], [273, 204]));
  p.push(texto(296, 100, '86', 'fig-num fig-num-p', 'start'), texto(296, 210, '85', 'fig-num fig-num-p', 'start'));
  p.push(circulo(380, 180, 5, 'fig-eixo'), circulo(380, 120, 5, 'fig-eixo'), linha(380, 180, 402, 126, 'fig-fio'), texto(392, 196, '30', 'fig-num fig-num-p', 'start'), texto(392, 112, '87', 'fig-num fig-num-p', 'start'));
  p.push(bateria(60, 120), fio([60, 120], [60, 40], [130, 40]), caixa(130, 22, 80, 36, 'F1'), fio([210, 40], [380, 40], [380, 115]));
  p.push(fio([380, 185], [380, 250], [552, 250], [552, 174]), fio([60, 156], [60, 280]), massa(60, 280));
  p.push(caixa(522, 130, 60, 44, 'M'), fio([552, 130], [552, 100], [600, 100], [600, 270]), massa(600, 270));
  p.push(fio([273, 96], [273, 40]), circulo(273, 40, 5, 'fig-eixo'), fio([273, 204], [273, 262]), chave(223, 262, true), fio([223, 262], [160, 262], [160, 280]), massa(160, 280));
  p.push(texto(250, 294, 'interruptor', 'fig-mini'));
  return svg(640, 305, 'fig-circ', 'Esquema: motor acionado por relé com terminais 30, 85, 86 e 87', p.join(''));
}

function resistor(x, y, valor, vertical) {
  return vertical
    ? `<rect x="${x - 16}" y="${y - 30}" width="32" height="60" class="fig-cursor"/>${texto(x + 24, y + 6, `${valor} Ω`, 'fig-num fig-num-p', 'start')}`
    : `<rect x="${x - 34}" y="${y - 15}" width="68" height="30" class="fig-cursor"/>${texto(x, y - 24, `${valor} Ω`)}`;
}

// serie: resistores em série; paralelo: em paralelo; misto: R1 em série com (R2 em paralelo com R3).
function circuitoResistores({ modelo, r, v }) {
  const p = [bateria(60, 110), texto(96, 134, `${v} V`, 'fig-num fig-num-p', 'start')];
  if (modelo === 'paralelo') {
    p.push(fio([60, 110], [60, 50], [460, 50]), fio([60, 146], [60, 230], [460, 230]));
    [300, 460].forEach((x, i) => p.push(fio([x, 50], [x, 230]), resistor(x, 140, r[i], true)));
  } else if (modelo === 'misto') {
    p.push(fio([60, 110], [60, 50], [500, 50]), fio([60, 146], [60, 230], [500, 230]), resistor(200, 50, r[0], false));
    [340, 500].forEach((x, i) => p.push(fio([x, 50], [x, 230]), resistor(x, 140, r[i + 1], true)));
  } else {
    p.push(fio([60, 110], [60, 50], [520, 50], [520, 230], [60, 230], [60, 146]));
    const xs = r.length === 2 ? [220, 380] : [180, 300, 420];
    r.forEach((val, i) => p.push(resistor(xs[i], 50, val, false)));
  }
  return svg(640, 260, 'fig-circ', `Circuito ${modelo} com resistores`, p.join(''));
}

export function svgCircuito(spec) {
  if (spec.modelo === 'queda') return circuitoQueda(spec);
  if (spec.modelo === 'rele') return circuitoRele();
  return circuitoResistores(spec);
}

// ---------- Tabela ----------
export function htmlTabela({ titulo, cab, linhas }) {
  return `<table class="fig fig-tabela">${titulo ? `<caption>${esc(titulo)}</caption>` : ''}<thead><tr>${cab.map((c) => `<th scope="col">${esc(c)}</th>`).join('')}</tr></thead><tbody>${linhas.map((l) => `<tr>${l.map((c, i) => (i === 0 ? `<th scope="row">${esc(c)}</th>` : `<td>${esc(c)}</td>`)).join('')}</tr>`).join('')}</tbody></table>`;
}

// ---------- Vistas ortográficas de uma peça em degraus ----------
// mapa[r][c] = altura da coluna de cubos; r cresce em direção a quem olha a vista frontal.
const altura = (m, r, c) => m[r]?.[c] ?? 0;

// Grade de "profundidades visíveis": onde o valor muda, o desenho tem uma aresta.
export function vista(mapa, qual) {
  if (qual === 'superior') return mapa.map((linhaM) => linhaM.map((h) => (h > 0 ? h : null)));
  const R = mapa.length;
  const C = mapa[0].length;
  const Z = Math.max(...mapa.flat());
  const g = [];
  for (let z = Z - 1; z >= 0; z--) {
    const lin = [];
    if (qual === 'frontal') {
      for (let c = 0; c < C; c++) {
        let prof = null;
        for (let r = R - 1; r >= 0; r--) if (altura(mapa, r, c) > z) { prof = r; break; }
        lin.push(prof);
      }
    } else {
      for (let r = 0; r < R; r++) {
        let prof = null;
        for (let c = 0; c < C; c++) if (altura(mapa, r, c) > z) { prof = c; break; }
        lin.push(prof);
      }
    }
    g.push(lin);
  }
  return g;
}

export const espelhar = (g) => g.map((l) => l.slice().reverse());

export function arestas(g) {
  const lista = [];
  const val = (y, x) => (y >= 0 && y < g.length && x >= 0 && x < g[0].length ? g[y][x] : null);
  for (let y = 0; y <= g.length; y++) for (let x = 0; x < g[0].length; x++) if (val(y - 1, x) !== val(y, x)) lista.push(`h${x},${y}`);
  for (let y = 0; y < g.length; y++) for (let x = 0; x <= g[0].length; x++) if (val(y, x - 1) !== val(y, x)) lista.push(`v${x},${y}`);
  return lista;
}

function desenharVista(g, x0, y0, u) {
  return arestas(g).map((e) => {
    const [x, y] = e.slice(1).split(',').map(Number);
    return e[0] === 'h' ? linha(x0 + x * u, y0 + y * u, x0 + (x + 1) * u, y0 + y * u, 'fig-aresta') : linha(x0 + x * u, y0 + y * u, x0 + x * u, y0 + (y + 1) * u, 'fig-aresta');
  }).join('');
}

export function isometrica(mapa, x0, y0, s) {
  const a = s * 0.866;
  const b = s * 0.5;
  const P = (x, r, z) => [x0 + (x - r) * a, y0 + (x + r) * b - z * s];
  const faces = [];
  mapa.forEach((linhaM, r) => linhaM.forEach((h, c) => {
    for (let z = 0; z < h; z++) {
      if (z === h - 1) faces.push({ plano: `T${z + 1}`, cls: 'fig-face-topo', v: [[c, r, z + 1], [c + 1, r, z + 1], [c + 1, r + 1, z + 1], [c, r + 1, z + 1]] });
      if (altura(mapa, r + 1, c) <= z) faces.push({ plano: `F${r + 1}`, cls: 'fig-face-frente', v: [[c, r + 1, z], [c + 1, r + 1, z], [c + 1, r + 1, z + 1], [c, r + 1, z + 1]] });
      if (altura(mapa, r, c + 1) <= z) faces.push({ plano: `R${c + 1}`, cls: 'fig-face-lado', v: [[c + 1, r, z], [c + 1, r + 1, z], [c + 1, r + 1, z + 1], [c + 1, r, z + 1]] });
    }
  }));
  const chaveAresta = (p, q) => [p.join(','), q.join(',')].sort().join('|');
  const donos = new Map();
  for (const f of faces) f.v.forEach((p, i) => { const k = chaveAresta(p, f.v[(i + 1) % 4]); donos.set(k, [...(donos.get(k) ?? []), f.plano]); });
  return faces.map((f) => {
    const poli = `<polygon points="${f.v.map((v) => P(...v).map(f1).join(',')).join(' ')}" class="${f.cls}"/>`;
    const bordas = f.v.map((p, i) => {
      const q = f.v[(i + 1) % 4];
      const d = donos.get(chaveAresta(p, q));
      if (d.length === 2 && d[0] === d[1]) return '';
      return linha(...P(...p), ...P(...q), 'fig-aresta');
    }).join('');
    return poli + bordas;
  }).join('');
}

const NOMES = { superior: 'superior', frontal: 'frontal', lateral: 'lateral esquerda' };

// opcoes: 4 grades já na ordem das letras A-D (peça em cima, vistas em grade 2x2: cabe no celular).
export function svgVistas({ mapa, qual, opcoes }) {
  const p = [isometrica(mapa, 180, 116, 36), texto(62, 214, 'frente ↗', 'fig-num fig-num-p')];
  opcoes.forEach((g, i) => {
    const x = 30 + (i % 2) * 180;
    const y = 278 + Math.floor(i / 2) * 140;
    const u = 34;
    p.push(texto(x + 60, y - 12, `Vista ${'ABCD'[i]}`));
    p.push(desenharVista(g, x + (120 - g[0].length * u) / 2, y + (102 - g.length * u) / 2, u));
  });
  return svg(360, 530, 'fig-vistas', `Peça em perspectiva isométrica e quatro opções de vista ${NOMES[qual]}`, p.join(''));
}
