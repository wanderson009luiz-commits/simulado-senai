// Questões geradas na hora: cálculos e leitura de instrumentos, com variações infinitas.
// Cada gerador devolve uma questão no formato do banco (o[0] correta). O id é o do tipo (g-…),
// assim o progresso fica guardado por tipo de cálculo.
import { fmtNum } from './engine.js?v=dev';

const pick = (rng, lista) => lista[Math.floor(rng() * lista.length)];
const entre = (rng, min, max) => min + Math.floor(rng() * (max - min + 1));
const PI = Math.PI;
// O gabarito tem de bater com a conta feita a partir dos números do enunciado.
const exato = (x) => Math.abs(x * 100 - Math.round(x * 100)) < 1e-6;
const aprox = (x) => (exato(x) ? '=' : '≈');

// Monta 4 alternativas diferentes no texto final. A primeira é a correta.
export function alternativas(correta, candidatos, formatar) {
  const saida = [formatar(correta)];
  const usar = (valor) => {
    if (saida.length >= 4 || !Number.isFinite(valor) || valor <= 0) return;
    const t = formatar(valor);
    if (!saida.includes(t)) saida.push(t);
  };
  candidatos.forEach(usar);
  for (const k of [1.1, 0.9, 1.25, 0.8, 1.5, 0.5, 2, 0.75, 1.2, 0.6, 3, 0.4]) usar(correta * k);
  return saida;
}

const casas = (x) => (Math.abs(x - Math.round(x)) < 1e-9 ? 0 : Math.abs(x * 10 - Math.round(x * 10)) < 1e-9 ? 1 : 2);
const num = (x, c = casas(x)) => fmtNum(x, c);
const unid = (u, c) => (x) => `${fmtNum(x, c)} ${u}`;
const inteiro = (u) => (x) => `${Math.round(x).toLocaleString('pt-BR')} ${u}`;

function ohm(rng) {
  // Só entram pares em que a corrente fecha em duas casas decimais.
  let V = 12;
  let R = 4;
  for (let t = 0; t < 40; t++) {
    const v = pick(rng, [5, 12, 12, 14, 24]);
    const r = pick(rng, [0.5, 1, 1.2, 1.5, 2, 2.4, 3, 4, 4.8, 6, 8, 10, 12, 15, 20, 24]);
    if (exato(v / r)) { V = v; R = r; break; }
  }
  const I = V / R;
  const tipo = entre(rng, 0, 2);
  if (tipo === 0) {
    return { p: `Um circuito de ${num(V)} V alimenta uma carga de ${num(R)} Ω. Qual é a corrente?`, o: alternativas(I, [V * R, R / V, I * 2, I / 2], unid('A', 2)), e: `Lei de Ohm: I = V ÷ R = ${num(V)} ÷ ${num(R)} = ${fmtNum(I, 2)} A.` };
  }
  if (tipo === 1) {
    return { p: `Uma carga consome ${fmtNum(I, 2)} A ligada em ${num(V)} V. Qual é a resistência dela?`, o: alternativas(R, [V * I, I / V, R * 2, R / 2], unid('Ω', 2)), e: `R = V ÷ I = ${num(V)} ÷ ${fmtNum(I, 2)} = ${fmtNum(R, 2)} Ω.` };
  }
  return { p: `Por um resistor de ${num(R)} Ω passa uma corrente de ${fmtNum(I, 2)} A. Qual é a tensão sobre ele?`, o: alternativas(V, [R / I, I / R, V / 2, V * 2], unid('V', 2)), e: `V = R × I = ${num(R)} × ${fmtNum(I, 2)} = ${fmtNum(V, 2)} V.` };
}

function potencia(rng) {
  const V = pick(rng, [12, 12, 24]);
  const P = pick(rng, [5, 10, 21, 27, 55, 60, 65, 100, 120, 150]);
  const I = P / V;
  return { c: `Um consumidor de ${P} W funciona em um sistema de ${V} V.`, p: 'Qual corrente ele consome?', o: alternativas(I, [P * V, V / P, I * 2, P / 12 === I ? I / 2 : P / 12], unid('A', 2)), e: `P = V × I, então I = P ÷ V = ${P} ÷ ${V} ${aprox(I)} ${fmtNum(I, 2)} A. Isso ajuda a escolher o fusível e a bitola do fio.` };
}

function seriePar(rng) {
  const R1 = pick(rng, [2, 3, 4, 5, 6, 8, 10, 12, 15, 20]);
  let R2 = pick(rng, [2, 3, 4, 5, 6, 8, 10, 12, 15, 20]);
  if (R2 === R1) R2 = R1 * 2;
  const serie = R1 + R2;
  const par = (R1 * R2) / (R1 + R2);
  if (rng() < 0.5) {
    return { c: `Dois resistores de ${R1} Ω e ${R2} Ω estão ligados em série.`, p: 'Qual é a resistência equivalente?', o: alternativas(serie, [par, R1 * R2, (R1 + R2) / 2], unid('Ω', 2)), e: `Em série, somam-se as resistências: ${R1} + ${R2} = ${serie} Ω.` };
  }
  return { c: `Dois resistores de ${R1} Ω e ${R2} Ω estão ligados em paralelo.`, p: 'Qual é a resistência equivalente?', o: alternativas(par, [serie, R1 * R2, (R1 + R2) / 2], unid('Ω', 2)), e: `Em paralelo: (R1 × R2) ÷ (R1 + R2) = ${R1 * R2} ÷ ${R1 + R2} ${aprox(par)} ${fmtNum(par, 2)} Ω — sempre menor que o menor resistor.` };
}

function torque(rng) {
  const tipo = entre(rng, 0, 2);
  if (tipo === 0) {
    const nm = pick(rng, [20, 25, 30, 40, 45, 60, 80, 90, 100, 110, 120, 150, 200]);
    const kgf = nm / 9.81;
    return { p: `O manual pede ${nm} N·m, mas o torquímetro é em kgf·m. Qual valor usar?`, o: alternativas(kgf, [nm * 9.81, nm / 1.356, nm / 100], unid('kgf·m', 2)), e: `1 kgf·m ≈ 9,81 N·m. Então ${nm} ÷ 9,81 ≈ ${fmtNum(kgf, 2)} kgf·m.` };
  }
  if (tipo === 1) {
    const kgf = pick(rng, [2, 2.5, 3, 4, 4.5, 6, 8, 9, 10, 11, 12]);
    const nm = kgf * 9.81;
    return { p: `Converta ${num(kgf)} kgf·m para N·m.`, o: alternativas(nm, [kgf / 9.81, kgf * 1.356, kgf * 10 * 1.356], unid('N·m', 1)), e: `1 kgf·m ≈ 9,81 N·m. Então ${num(kgf)} × 9,81 ≈ ${fmtNum(nm, 1)} N·m.` };
  }
  const lbf = pick(rng, [15, 20, 25, 30, 40, 50, 65, 75, 80, 100, 120]);
  const nm = lbf * 1.356;
  return { p: `Um manual americano indica ${lbf} lbf·ft. Quanto é em N·m?`, o: alternativas(nm, [lbf / 1.356, lbf * 9.81, lbf * 0.1383], unid('N·m', 1)), e: `1 lbf·ft ≈ 1,356 N·m. Então ${lbf} × 1,356 ≈ ${fmtNum(nm, 1)} N·m.` };
}

function pressao(rng) {
  if (rng() < 0.5) {
    const psi = pick(rng, [26, 28, 30, 32, 34, 35, 36, 40, 44, 60, 80, 100]);
    const bar = psi / 14.5;
    return { p: `A pressão indicada é ${psi} psi. Quanto é em bar?`, o: alternativas(bar, [psi * 14.5, psi / 10, psi / 1.45], unid('bar', 2)), e: `1 bar ≈ 14,5 psi. Então ${psi} ÷ 14,5 ≈ ${fmtNum(bar, 2)} bar.` };
  }
  const bar = pick(rng, [1.8, 2, 2.2, 2.4, 2.5, 3, 3.5, 4, 5, 6]);
  const psi = bar * 14.5;
  return { p: `Converta ${num(bar)} bar para psi.`, o: alternativas(psi, [bar / 14.5, bar * 10, bar * 1.45], unid('psi', 1)), e: `1 bar ≈ 14,5 psi. Então ${num(bar)} × 14,5 ≈ ${fmtNum(psi, 1)} psi.` };
}

function polegada(rng) {
  const [n, d] = pick(rng, [[1, 4], [5, 16], [3, 8], [7, 16], [1, 2], [9, 16], [5, 8], [11, 16], [3, 4], [13, 16], [7, 8], [15, 16]]);
  const mm = (n / d) * 25.4;
  return { p: `Quanto mede ${n}/${d}" em milímetros?`, o: alternativas(mm, [(n / d) * 25, (n / d) * 2.54, (n / d) * 24.5, (d / n) * 2.54], unid('mm', 2)), e: `1 polegada = 25,4 mm. Então ${n} ÷ ${d} × 25,4 ${aprox(mm)} ${fmtNum(mm, 2)} mm.` };
}

function cilindrada(rng) {
  const D = pick(rng, [68, 70, 72, 74, 75.5, 76, 77, 78, 79, 80, 81, 82, 84, 86]);
  const s = pick(rng, [64, 70, 72, 73.4, 76, 78, 80, 81, 84, 86, 88.6, 90]);
  const n = pick(rng, [3, 4, 4, 6]);
  const vu = (PI * (D / 10) ** 2 / 4) * (s / 10);
  const total = vu * n;
  const cm3 = (x) => `${Math.round(x).toLocaleString('pt-BR')} cm³`;
  return { c: `Um motor de ${n} cilindros tem diâmetro de ${num(D)} mm e curso de ${num(s)} mm.`, p: 'Qual é a cilindrada aproximada?', o: alternativas(total, [vu, total * 4, total / 4, total * 10], cm3), e: `Por cilindro: π × D² ÷ 4 × curso = 3,1416 × ${num(D / 10)}² ÷ 4 × ${num(s / 10)} cm ≈ ${Math.round(vu)} cm³. Vezes ${n} cilindros ≈ ${Math.round(total).toLocaleString('pt-BR')} cm³.` };
}

function taxaCompressao(rng) {
  const vu = pick(rng, [250, 300, 333, 400, 450, 500, 550, 600]);
  const alvo = pick(rng, [9.5, 10, 10.5, 11, 11.5, 12, 12.5, 13]);
  const vc = Math.round((vu / (alvo - 1)) * 10) / 10;
  const tc = (vu + vc) / vc;
  const f = (x) => `${fmtNum(x, 1)}:1`;
  return { c: `Um cilindro desloca ${vu} cm³ e a câmara de combustão tem ${num(vc)} cm³.`, p: 'Qual é a taxa de compressão?', o: alternativas(tc, [vu / vc, tc + 1, (vu + vc) / vu, tc - 2], f), e: `TC = (Vu + Vc) ÷ Vc = (${vu} + ${num(vc)}) ÷ ${num(vc)} ≈ ${fmtNum(tc, 1)}:1. Dividir só Vu por Vc é o erro mais comum.` };
}

function relacao(rng) {
  const zm = entre(rng, 11, 19);
  const zv = entre(rng, 32, 61);
  const i = zv / zm;
  const t = pick(rng, [90, 100, 120, 140, 150, 180, 200, 250]);
  if (rng() < 0.5) {
    return { c: `Uma engrenagem motora de ${zm} dentes aciona uma movida de ${zv} dentes.`, p: 'Qual é a relação de transmissão?', o: alternativas(i, [zm / zv, zv - zm, i * 2], (x) => `${fmtNum(x, 2)}:1`), e: `i = dentes da movida ÷ dentes da motora = ${zv} ÷ ${zm} ≈ ${fmtNum(i, 2)}:1 (redução).` };
  }
  // A conta usa a relação arredondada, que é a mostrada no enunciado.
  const i2 = Math.round(i * 100) / 100;
  const saida = t * i2;
  return { c: `O motor entrega ${t} N·m e a relação da marcha é ${fmtNum(i2, 2)}:1.`, p: 'Sem considerar perdas, qual é o torque na saída da caixa?', o: alternativas(saida, [t / i2, t + i2, saida / 2], inteiro('N·m')), e: `Na redução o torque é multiplicado pela relação: ${t} × ${fmtNum(i2, 2)} ≈ ${Math.round(saida).toLocaleString('pt-BR')} N·m.` };
}

function pascal(rng) {
  const F1 = pick(rng, [200, 250, 300, 350, 400, 450, 500, 600]);
  const A1 = pick(rng, [1.5, 2, 2.5, 3]);
  const A2 = pick(rng, [10, 12, 15, 18, 20, 25, 30, 40]);
  const F2 = (F1 * A2) / A1;
  return { c: `No freio hidráulico, o pistão do cilindro mestre tem ${num(A1)} cm² e o da pinça tem ${A2} cm². Aplica-se ${F1} N no cilindro mestre.`, p: 'Qual força o pistão da pinça exerce?', o: alternativas(F2, [(F1 * A1) / A2, F1 * A2, F2 * (A2 / A1)], inteiro('N')), e: `Pressão = ${F1} ÷ ${num(A1)} = ${fmtNum(F1 / A1, 1)} N/cm². Força na pinça = pressão × ${A2} cm² ≈ ${Math.round(F2).toLocaleString('pt-BR')} N.` };
}

function fuga(rng) {
  const ah = pick(rng, [40, 45, 50, 60, 70, 75, 90]);
  const ma = pick(rng, [50, 80, 100, 150, 200, 300, 450, 500]);
  const horas = (ah * 0.5) / (ma / 1000);
  const f = (h) => `${fmtNum(h, h < 10 ? 1 : 0)} horas`;
  return { c: `Uma bateria de ${ah} Ah, carregada, alimenta uma corrente de fuga de ${ma} mA com o carro parado.`, p: 'Em teoria, em quanto tempo a fuga consome metade da carga?', o: alternativas(horas, [horas * 2, horas / 2, horas / 10], f), e: `Metade = ${num(ah / 2)} Ah; ${ma} mA = ${fmtNum(ma / 1000, 2)} A; tempo = ${num(ah / 2)} ÷ ${fmtNum(ma / 1000, 2)} ≈ ${fmtNum(horas, 0)} h (cerca de ${fmtNum(horas / 24, 1)} dias).` };
}

function ovalizacao(rng) {
  const nominal = pick(rng, [70, 76, 79, 80, 82.5, 86]);
  for (let tentativa = 0; tentativa < 50; tentativa++) {
    const d = () => entre(rng, 0, 7) / 100;
    // O meio fica entre o topo e a base, como no desgaste real: a conicidade não depende da definição usada.
    const meio = (a, b) => entre(rng, Math.round(Math.min(a, b) * 100), Math.round(Math.max(a, b) * 100)) / 100;
    const m = { tA: nominal + d(), tB: nominal + d(), bA: nominal + d(), bB: nominal + d() };
    m.mA = meio(m.tA, m.bA);
    m.mB = meio(m.tB, m.bB);
    const oval = Math.max(Math.abs(m.tA - m.tB), Math.abs(m.mA - m.mB), Math.abs(m.bA - m.bB));
    const conic = Math.max(Math.abs(m.tA - m.bA), Math.abs(m.tB - m.bB));
    const tudo = Object.values(m);
    const amplitude = Math.max(...tudo) - Math.min(...tudo);
    const r = (x) => Math.round(x * 100) / 100;
    if (r(oval) <= 0 || r(conic) <= 0 || r(oval) === r(conic)) continue;
    const tabela = `Topo: A ${fmtNum(m.tA, 2)} / B ${fmtNum(m.tB, 2)} · Meio: A ${fmtNum(m.mA, 2)} / B ${fmtNum(m.mB, 2)} · Base: A ${fmtNum(m.bA, 2)} / B ${fmtNum(m.bB, 2)}`;
    const fmm = unid('mm', 2);
    const contexto = `Medições de um cilindro em mm (A = sentido do eixo do virabrequim; B = perpendicular). ${tabela}.`;
    if (rng() < 0.5) {
      return { c: contexto, p: 'Qual é a ovalização máxima?', o: alternativas(r(oval), [r(conic), r(amplitude), r(oval / 2), r(oval + 0.01)], fmm), e: `Ovalização = diferença entre A e B na mesma altura; a maior delas é ${fmtNum(oval, 2)} mm. (Conicidade máxima: ${fmtNum(conic, 2)} mm.)` };
    }
    return { c: contexto, p: 'Qual é a conicidade máxima?', o: alternativas(r(conic), [r(oval), r(amplitude), r(conic / 2), r(conic + 0.01)], fmm), e: `Conicidade = diferença entre topo e base na mesma direção; a maior é ${fmtNum(conic, 2)} mm. (Ovalização máxima: ${fmtNum(oval, 2)} mm.)` };
  }
  return ohm(rng);
}

// Leituras de instrumento: o valor sai com a figura para a tela desenhar.
export const RES_PAQUIMETRO = { '0.1': { n: 10, comp: 9, casas: 1 }, '0.05': { n: 20, comp: 39, casas: 2 }, '0.02': { n: 50, comp: 49, casas: 2 } };

export function valorPaquimetro(rng, res = 0.05) {
  const cfg = RES_PAQUIMETRO[String(res)];
  const mm = entre(rng, 0, 120);
  const k = entre(rng, 0, cfg.n - 1);
  return { mm, k, valor: Math.round((mm + k * res) * 1000) / 1000 };
}

export function paquimetro(rng, res = pick(rng, [0.05, 0.05, 0.02, 0.1])) {
  const cfg = RES_PAQUIMETRO[String(res)];
  const { mm, k, valor } = valorPaquimetro(rng, res);
  const f = (x) => `${fmtNum(x, cfg.casas)} mm`;
  return {
    c: `Paquímetro com resolução de ${fmtNum(res, cfg.casas)} mm (nônio de ${cfg.n} divisões).`,
    p: 'Qual é a leitura?',
    f: { tipo: 'paquimetro', valor, res },
    o: alternativas(valor, [valor + res, valor - res, mm + 1 + k * res, mm + k * 0.1 === valor ? valor + 2 * res : mm + k * 0.1, valor + 0.5], f),
    e: `O zero do nônio passou do traço de ${mm} mm da escala fixa. O traço do nônio que coincide é o ${k}º: ${k} × ${fmtNum(res, cfg.casas)} = ${fmtNum(k * res, cfg.casas)} mm. Leitura: ${mm} + ${fmtNum(k * res, cfg.casas)} = ${fmtNum(valor, cfg.casas)} mm.`,
  };
}

export function valorMicrometro(rng) {
  const mm = entre(rng, 0, 24);
  const meio = rng() < 0.5 ? 1 : 0;
  const div = entre(rng, 3, 47);
  return { mm, meio, div, valor: Math.round((mm + meio * 0.5 + div * 0.01) * 100) / 100 };
}

export function micrometro(rng) {
  const { mm, meio, div, valor } = valorMicrometro(rng);
  const f = unid('mm', 2);
  return {
    c: 'Micrômetro externo de 0–25 mm, resolução de 0,01 mm.',
    p: 'Qual é a leitura?',
    f: { tipo: 'micrometro', valor },
    o: alternativas(valor, [meio ? valor - 0.5 : valor + 0.5, valor + 0.01, valor - 0.01, valor + 1, mm + meio * 0.5 + div * 0.1 > 25 ? valor - 1 : mm + div * 0.1], f),
    e: `Bainha: ${mm} mm${meio ? ' + 0,5 mm (o traço de meio milímetro, abaixo da linha, está visível)' : ' (o traço de meio milímetro ainda não apareceu)'}. Tambor: traço ${div} na linha de referência = ${fmtNum(div * 0.01, 2)} mm. Leitura: ${fmtNum(valor, 2)} mm.`,
  };
}

// Lista de geradores com área e nome para a tela.
export const GERADORES = {
  'g-ohm': { area: 'elet', nome: 'Lei de Ohm', gerar: ohm },
  'g-pot': { area: 'elet', nome: 'Potência e corrente', gerar: potencia },
  'g-serpar': { area: 'elet', nome: 'Série e paralelo', gerar: seriePar },
  'g-torque': { area: 'metro', nome: 'Conversão de torque', gerar: torque },
  'g-pressao': { area: 'metro', nome: 'Conversão de pressão', gerar: pressao },
  'g-pol': { area: 'metro', nome: 'Polegada para milímetro', gerar: polegada },
  'g-paq': { area: 'metro', nome: 'Leitura de paquímetro', gerar: (rng) => paquimetro(rng) },
  'g-mic': { area: 'metro', nome: 'Leitura de micrômetro', gerar: micrometro },
  'g-cil': { area: 'calc', nome: 'Cilindrada', gerar: cilindrada },
  'g-tc': { area: 'calc', nome: 'Taxa de compressão', gerar: taxaCompressao },
  'g-rel': { area: 'calc', nome: 'Relação de transmissão e torque', gerar: relacao },
  'g-pascal': { area: 'calc', nome: 'Freio hidráulico (Pascal)', gerar: pascal },
  'g-fuga': { area: 'carga', nome: 'Corrente de fuga e bateria', gerar: fuga },
  'g-oval': { area: 'motor', nome: 'Ovalização e conicidade', gerar: ovalizacao },
};

export function gerarQuestao(tipo, rng) {
  const g = GERADORES[tipo];
  const q = g.gerar(rng);
  return { id: tipo, a: g.area, n: 2, ...q };
}
