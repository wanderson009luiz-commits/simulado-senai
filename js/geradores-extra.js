// Geradores de nível de banca: diagnóstico por leitura (compressão, fuel trim, queda de tensão),
// instrumentos (comparador), desenho (vistas ortográficas), sinais e cálculos compostos.
// Cada questão traz o comentário de cada alternativa errada.
import { GERADORES } from './geradores.js?v=dev';
import { fmtNum } from './engine.js?v=dev';
import { vista, espelhar, arestas } from './figuras-extra.js?v=dev';

const pick = (rng, lista) => lista[Math.floor(rng() * lista.length)];
const entre = (rng, min, max) => min + Math.floor(rng() * (max - min + 1));
const n = (x, c = 2) => fmtNum(x, c);
const mil = (x) => Math.round(x).toLocaleString('pt-BR');

// Monta alternativas e comentários juntos. `erros` = [[valor, comentário], ...]; completa com desvios.
export function comComentarios(certa, erros, formatar) {
  const o = [formatar(certa)];
  const w = [];
  const usar = (valor, comentario) => {
    if (o.length >= 4 || !Number.isFinite(valor) || valor <= 0) return;
    const t = formatar(valor);
    if (!o.includes(t)) { o.push(t); w.push(comentario); }
  };
  erros.forEach(([v, c]) => usar(v, c));
  for (const k of [1.15, 0.85, 1.3, 0.7, 1.5, 0.55, 2, 0.4]) usar(certa * k, 'Não corresponde a nenhuma etapa correta do cálculo.');
  return { o, w };
}

// Opções fixas de diagnóstico: a certa vai para o=[0] e as demais com o comentário "por que não".
function diagnostico(certa, todas, porque) {
  const resto = Object.keys(todas).filter((k) => k !== certa);
  return { o: [todas[certa], ...resto.map((k) => todas[k])], w: resto.map((k) => porque[k]) };
}

function compressao(rng) {
  const caso = pick(rng, ['aneis', 'valvula', 'junta', 'ponto']);
  const base = entre(rng, 118, 138) / 10;
  const q = () => base + entre(rng, -3, 3) / 10;
  const seco = [q(), q(), q(), q()];
  const molhado = seco.map((v) => v + entre(rng, 2, 6) / 10);
  const cil = entre(rng, 0, 3);
  if (caso === 'aneis' || caso === 'valvula') {
    seco[cil] = base * (entre(rng, 50, 62) / 100);
    molhado[cil] = caso === 'aneis' ? base * (entre(rng, 86, 95) / 100) : seco[cil] + entre(rng, 1, 3) / 10;
  } else if (caso === 'junta') {
    const par = entre(rng, 0, 2);
    for (const i of [par, par + 1]) { seco[i] = base * (entre(rng, 38, 48) / 100); molhado[i] = seco[i] + entre(rng, 1, 3) / 10; }
  } else {
    for (let i = 0; i < 4; i++) { seco[i] = base * 0.66 + entre(rng, -2, 2) / 10; molhado[i] = seco[i] + entre(rng, 2, 5) / 10; }
  }
  const todas = {
    aneis: 'Desgaste de anéis ou cilindro em um dos cilindros',
    valvula: 'Falha de vedação em válvula de um dos cilindros',
    junta: 'Junta do cabeçote rompida entre dois cilindros vizinhos',
    ponto: 'Sincronismo da distribuição fora de ponto',
  };
  const porque = {
    aneis: 'Anéis gastos derrubam um cilindro e o óleo no teste molhado faz a leitura subir bastante.',
    valvula: 'Válvula com vazamento derruba um só cilindro e o óleo quase não muda a leitura.',
    junta: 'Junta rompida entre cilindros derruba dois vizinhos ao mesmo tempo, sem melhora com óleo.',
    ponto: 'Fora de ponto a queda é parecida em todos os cilindros, não só em um ou dois.',
  };
  const e = {
    aneis: `Só o cilindro ${cil + 1} está baixo e sobe muito com óleo: o óleo veda por instantes a folga entre anéis e cilindro.`,
    valvula: `Só o cilindro ${cil + 1} está baixo e o óleo quase não muda nada: o vazamento é pelas válvulas. Confirme no teste de estanqueidade.`,
    junta: 'Dois cilindros vizinhos caem juntos e não melhoram com óleo: a compressão passa de um para o outro pela junta.',
    ponto: 'Todos os cilindros baixos e parecidos indicam causa comum: comando fora de ponto muda o momento das válvulas.',
  };
  return {
    tm: 'T19', n: 3, t: 'figura',
    c: 'Teste de compressão com motor quente, todas as velas fora e borboleta aberta. A segunda linha é o teste repetido com um pouco de óleo no cilindro.',
    p: 'Qual é o diagnóstico mais provável?',
    f: { tipo: 'tabela', titulo: 'Compressão (bar)', cab: ['Teste', 'Cil. 1', 'Cil. 2', 'Cil. 3', 'Cil. 4'], linhas: [['Seco', ...seco.map((v) => n(v, 1))], ['Com óleo', ...molhado.map((v) => n(v, 1))]] },
    ...diagnostico(caso, todas, porque),
    e: e[caso],
  };
}

function quedaTensao(rng) {
  const caso = pick(rng, ['fusivel', 'interruptor', 'fio', 'massa']);
  const bat = entre(rng, 124, 127) / 10;
  const perda = entre(rng, 18, 34) / 10;
  const l = { bat, a: bat - 0.1, b: bat - 0.1, c: bat - 0.2, d: 0.1 };
  if (caso === 'fusivel') { l.a = bat - perda; l.b = l.a; l.c = l.a - 0.1; }
  if (caso === 'interruptor') { l.b = bat - perda; l.c = l.b - 0.1; }
  if (caso === 'fio') l.c = bat - perda;
  if (caso === 'massa') { l.d = perda; l.c = bat - 0.2; }
  const todas = {
    fusivel: 'No fusível ou no seu encaixe (entre a bateria e o ponto A)',
    interruptor: 'No contato do interruptor (entre os pontos A e B)',
    fio: 'No fio entre o interruptor e a lâmpada (entre B e C)',
    massa: 'No caminho de massa da lâmpada (entre D e o negativo)',
  };
  const porque = {
    fusivel: 'Se fosse ali, a tensão já estaria baixa no ponto A.',
    interruptor: 'Se fosse ali, A estaria normal e a queda apareceria já no ponto B.',
    fio: 'Se fosse ali, B estaria normal e a queda apareceria só no ponto C.',
    massa: 'Se fosse ali, o ponto D teria tensão alta em relação ao negativo.',
  };
  const trecho = { fusivel: 'antes do ponto A', interruptor: 'entre A e B', fio: 'entre B e C', massa: 'entre D e o negativo' }[caso];
  return {
    tm: 'T25', n: 2, t: 'figura',
    p: 'A lâmpada acende fraca. Onde está a resistência indevida?',
    f: { tipo: 'circuito', modelo: 'queda', leituras: l },
    ...diagnostico(caso, todas, porque),
    e: `A perda de cerca de ${n(perda, 1)} V aparece ${trecho}: é ali que há mau contato ou resistência. Repare e meça de novo.`,
  };
}

function fuelTrim(rng) {
  const caso = pick(rng, ['ar', 'bomba', 'rico', 'normal']);
  const r = (a, b) => entre(rng, a, b);
  const perfil = {
    ar: [[r(6, 9), r(12, 18)], [r(1, 3), r(3, 6)], [r(0, 2), r(2, 5)]],
    bomba: [[r(0, 2), r(2, 4)], [r(5, 8), r(9, 13)], [r(9, 13), r(14, 19)]],
    rico: [[-r(6, 9), -r(10, 15)], [-r(5, 8), -r(9, 13)], [-r(4, 7), -r(9, 12)]],
    normal: [[r(-3, 3), r(-4, 4)], [r(-2, 2), r(-3, 3)], [r(-3, 3), r(-4, 4)]],
  }[caso];
  const pct = (v) => `${v > 0 ? '+' : ''}${v}%`;
  const todas = {
    ar: 'Entrada falsa de ar depois do medidor de ar',
    bomba: 'Alimentação de combustível fraca (bomba ou filtro)',
    rico: 'Excesso de combustível (injetor gotejando ou pressão alta)',
    normal: 'Correções normais: sem indício de falha de mistura',
  };
  const porque = {
    ar: 'Entrada de ar pesa mais em marcha lenta e diminui com a rotação.',
    bomba: 'Alimentação fraca piora quando o motor pede mais combustível (carga).',
    rico: 'Excesso de combustível aparece como correções negativas.',
    normal: 'Correções somadas além de cerca de ±10% não são normais.',
  };
  const e = {
    ar: 'Soma alta e positiva só em marcha lenta: o ar que entra por fora pesa muito quando o fluxo total é pequeno.',
    bomba: 'A correção positiva cresce com a carga: falta vazão quando o motor mais precisa.',
    rico: 'Correções negativas em todas as condições: a central está tirando combustível.',
    normal: 'Curto e longo prazo perto de zero em todas as condições indicam mistura sob controle.',
  };
  return {
    tm: 'T21', n: 3, t: 'figura',
    c: 'Motor quente, em malha fechada. Leituras do scanner em três condições.',
    p: 'Qual é a interpretação correta das correções de combustível?',
    f: { tipo: 'tabela', titulo: 'Correções de combustível', cab: ['Condição', 'Curto prazo (STFT)', 'Longo prazo (LTFT)'], linhas: ['Marcha lenta', '2.500 rpm', 'Em carga'].map((cond, i) => [cond, pct(perfil[i][0]), pct(perfil[i][1])]) },
    ...diagnostico(caso, todas, porque),
    e: e[caso],
  };
}

function comparador(rng) {
  const voltas = entre(rng, 0, 7);
  const cent = entre(rng, 3, 97);
  const valor = Math.round((voltas + cent / 100) * 100) / 100;
  return {
    tm: 'T05', n: 2, t: 'figura',
    c: 'Relógio comparador zerado com os dois ponteiros em 0 e depois deslocado no sentido de aumentar a leitura.',
    p: 'Qual foi o deslocamento medido?',
    f: { tipo: 'comparador', valor },
    ...comComentarios(valor, [
      [Math.round((voltas + 1 + cent / 100) * 100) / 100, 'Contou uma volta a mais no ponteiro pequeno.'],
      [cent / 100 + (voltas ? 0 : 1), 'Ignorou o contador de voltas (ponteiro pequeno).'],
      [Math.round((voltas + cent / 1000) * 1000) / 1000, 'Tratou cada divisão como 0,001 mm; neste relógio é 0,01 mm.'],
    ], (x) => `${n(x, 2)} mm`),
    e: `Ponteiro pequeno: ${voltas} volta(s) completa(s) = ${voltas} mm. Ponteiro grande: ${cent} divisões × 0,01 mm = ${n(cent / 100)} mm. Total: ${n(valor)} mm.`,
  };
}

function mapaAleatorio(rng) {
  for (let t = 0; t < 40; t++) {
    const m = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => entre(rng, 0, 3)));
    const alturas = new Set(m.flat());
    const cheias = m.flat().filter((h) => h > 0).length;
    if (alturas.size >= 3 && cheias >= 6 && m.some((l) => l[0] > 0) && m.every((l) => l.some((h) => h > 0)) && [0, 1, 2].every((c) => m.some((l) => l[c] > 0))) return m;
  }
  return [[3, 2, 1], [2, 1, 1], [1, 1, 0]];
}

export function vistas(rng) {
  const qual = pick(rng, ['superior', 'frontal', 'lateral']);
  const mapa = mapaAleatorio(rng);
  const certa = vista(mapa, qual);
  const chave = (g) => arestas(g).sort().join(' ');
  const candidatos = [
    [espelhar(certa), 'É a vista certa espelhada (esquerda e direita trocadas).'],
    ...['superior', 'frontal', 'lateral'].filter((q) => q !== qual).map((q) => [vista(mapa, q), `É a vista ${q === 'lateral' ? 'lateral' : q}, vista de outra direção.`]),
  ];
  for (let t = 0; t < 30; t++) {
    const m2 = mapa.map((l) => l.slice());
    const r = entre(rng, 0, 2);
    const c = entre(rng, 0, 2);
    m2[r][c] = (m2[r][c] + entre(rng, 1, 2)) % 4;
    candidatos.push([vista(m2, qual), 'Uma coluna da peça está com altura diferente da mostrada na perspectiva.']);
  }
  const usados = new Set([chave(certa)]);
  const erradas = [];
  for (const [g, c] of candidatos) {
    if (erradas.length === 3) break;
    const k = chave(g);
    if (!usados.has(k) && g.length && g[0].length) { usados.add(k); erradas.push({ g, c }); }
  }
  const posicao = entre(rng, 0, 3);
  const ordem = erradas.slice();
  ordem.splice(posicao, 0, { g: certa, c: '' });
  const nomes = { superior: 'superior', frontal: 'frontal', lateral: 'lateral esquerda' };
  return {
    tm: 'T06', n: 3, t: 'figura', fix: true, k: posicao,
    c: 'Peça formada por blocos, em perspectiva isométrica. Projeção no 1º diedro; a seta indica a vista frontal.',
    p: `Qual alternativa representa a vista ${nomes[qual]}?`,
    f: { tipo: 'vistas', mapa, qual, opcoes: ordem.map((x) => x.g) },
    o: ['Vista A', 'Vista B', 'Vista C', 'Vista D'],
    w: ordem.filter((x) => x.c).map((x) => x.c),
    e: qual === 'superior'
      ? 'Na vista superior cada mudança de altura vira uma linha; a frente da peça fica na parte de baixo da vista.'
      : qual === 'frontal'
        ? 'Na vista frontal aparecem as alturas vistas de frente; linhas surgem onde a profundidade muda.'
        : 'Na vista lateral esquerda a frente da peça fica do lado direito do desenho (1º diedro).',
  };
}

function cicloTrabalho(rng) {
  const periodo = pick(rng, [4, 8, 10, 20]);
  const duty = pick(rng, [20, 25, 30, 40, 60, 70, 75, 80]);
  const freq = 1000 / periodo;
  if (rng() < 0.5) {
    return {
      tm: 'T30', n: 2, t: 'figura',
      p: 'Qual é a frequência do sinal mostrado?',
      f: { tipo: 'onda', forma: 'pwm', duty, periodo },
      ...comComentarios(freq, [
        [1 / periodo, 'Esqueceu de converter milissegundos para segundos.'],
        [1000 / (periodo / 2), 'Considerou meio período como um ciclo.'],
        [freq / 4, 'Usou o tempo da tela inteira como se fosse um ciclo.'],
      ], (x) => `${n(x, x < 1 ? 3 : 0)} Hz`),
      e: `A tela tem 10 divisões de ${n(periodo / 2.5, 1)} ms e mostra 4 ciclos: período = ${periodo} ms. f = 1 ÷ 0,${String(periodo).padStart(3, '0')} s = ${n(freq, 0)} Hz.`,
    };
  }
  return {
    tm: 'T30', n: 2, t: 'figura',
    c: 'Considere "tempo ligado" o trecho em nível alto.',
    p: 'Qual é o ciclo de trabalho (duty cycle) do sinal mostrado?',
    f: { tipo: 'onda', forma: 'pwm', duty, periodo },
    ...comComentarios(duty, [
      [100 - duty, 'Mediu o tempo desligado em vez do tempo ligado.'],
      [duty / 4, 'Dividiu pelo tempo da tela inteira (4 ciclos).'],
      [(duty / (100 - duty)) * 100, 'Comparou tempo ligado com desligado, e não com o período.'],
    ], (x) => `${n(x, 0)}%`),
    e: `Ciclo de trabalho = tempo ligado ÷ período × 100. Em cada ciclo o sinal fica alto ${duty}% do tempo.`,
  };
}

function velocidade(rng) {
  const [larg, serie, aro] = pick(rng, [[175, 70, 14], [185, 65, 15], [195, 55, 15], [195, 65, 15], [205, 55, 16], [215, 50, 17], [225, 45, 17]]);
  const marcha = pick(rng, [0.78, 0.83, 0.97, 1.0, 1.32]);
  const dif = pick(rng, [3.73, 3.94, 4.06, 4.27, 4.56]);
  const rpm = pick(rng, [2000, 2500, 3000, 3500]);
  const diam = (aro * 25.4 + 2 * larg * (serie / 100)) / 1000;
  const circ = Math.PI * diam;
  const v = (rpm / (marcha * dif)) * circ * 60 / 1000;
  return {
    tm: 'T23', n: 3, t: 'calculo',
    c: `Pneu ${larg}/${serie} R${aro}, relação da marcha ${n(marcha)}:1 e do diferencial ${n(dif)}:1. Motor a ${mil(rpm)} rpm, sem patinação.`,
    p: 'Qual é a velocidade aproximada do veículo?',
    ...comComentarios(v, [
      [(rpm / dif) * circ * 60 / 1000, 'Esqueceu a relação da marcha.'],
      [(rpm / marcha) * circ * 60 / 1000, 'Esqueceu a relação do diferencial.'],
      [(rpm / (marcha * dif)) * Math.PI * (aro * 25.4 / 1000) * 60 / 1000, 'Usou só o diâmetro do aro, sem a altura dos flancos.'],
    ], (x) => `${n(x, 0)} km/h`),
    e: `Diâmetro = aro + 2 flancos = ${n(diam * 1000, 0)} mm; circunferência ≈ ${n(circ)} m. Rotação da roda = ${mil(rpm)} ÷ (${n(marcha)} × ${n(dif)}) ≈ ${mil(rpm / (marcha * dif))} rpm. v = rpm da roda × circunferência × 60 ÷ 1000 ≈ ${n(v, 0)} km/h.`,
  };
}

function torqueExtensor(rng) {
  const M = pick(rng, [60, 80, 90, 100, 120, 150]);
  const Lc = pick(rng, [300, 350, 400, 450]);
  const E = pick(rng, [50, 75, 100]);
  const reg = (M * Lc) / (Lc + E);
  return {
    tm: 'T05', n: 3, t: 'calculo',
    c: `O parafuso pede ${M} N·m. Para alcançá-lo, um extensor tipo pé de galinha é montado alinhado ao torquímetro, aumentando o braço em ${E} mm. A distância do punho ao encaixe é de ${Lc} mm.`,
    p: 'Em que valor o torquímetro deve ser regulado?',
    ...comComentarios(reg, [
      [M, 'O extensor aumenta o braço: sem corrigir, o parafuso recebe torque a mais.'],
      [(M * (Lc + E)) / Lc, 'Inverteu a correção: aumentaria ainda mais o torque aplicado.'],
      [M - (M * E) / Lc, 'Descontou a proporção errada (dividiu pelo braço sem o extensor).'],
    ], (x) => `${n(x, 1)} N·m`),
    e: `Regulagem = torque desejado × L ÷ (L + E) = ${M} × ${Lc} ÷ ${Lc + E} ≈ ${n(reg, 1)} N·m. Com extensor a 90° do cabo a correção não é necessária.`,
  };
}

function potenciaMotor(rng) {
  const T = pick(rng, [110, 135, 150, 170, 200, 250, 270, 320]);
  const rpm = pick(rng, [1750, 2000, 2500, 3500, 4000, 5500]);
  const kw = (T * rpm) / 9549;
  const cv = kw * 1.3596;
  return {
    tm: 'T07', n: 3, t: 'calculo',
    c: `Em um dinamômetro, o motor entrega ${T} N·m a ${mil(rpm)} rpm.`,
    p: 'Qual é a potência aproximada nessa rotação, em cv?',
    ...comComentarios(cv, [
      [kw, 'Parou em kW: faltou converter para cv (× 1,36).'],
      [kw / 1.3596, 'Converteu no sentido errado (dividiu por 1,36).'],
      [(T * rpm) / 1000, 'Multiplicou torque por rpm sem converter para radianos por segundo.'],
    ], (x) => `${n(x, 0)} cv`),
    e: `P (kW) = T × rpm ÷ 9549 = ${T} × ${mil(rpm)} ÷ 9549 ≈ ${n(kw, 1)} kW. Em cv: × 1,36 ≈ ${n(cv, 0)} cv.`,
  };
}

function quedaFio(rng) {
  const I = pick(rng, [8, 10, 12, 15, 20]);
  const comp = pick(rng, [3, 4, 5, 6, 8]);
  const A = pick(rng, [0.75, 1, 1.5, 2.5]);
  const R = (0.0172 * comp) / A;
  const dv = R * I;
  return {
    tm: 'T25', n: 3, t: 'calculo',
    c: `Um fio de cobre de ${n(A)} mm² e ${comp} m (só o trecho de ida) alimenta um consumidor de ${I} A. Resistividade do cobre: 0,0172 Ω·mm²/m.`,
    p: 'Qual é a queda de tensão nesse fio?',
    ...comComentarios(dv, [
      [dv * 2, 'Somou a volta pela massa: o enunciado pede só o trecho de ida.'],
      [R, 'Parou na resistência do fio, sem multiplicar pela corrente.'],
      [0.0172 * comp * A * I, 'Multiplicou pela seção em vez de dividir.'],
    ], (x) => `${n(x, 2)} V`),
    e: `R = ρ × L ÷ A = 0,0172 × ${comp} ÷ ${n(A)} ≈ ${n(R, 3)} Ω. Queda = R × I = ${n(R, 3)} × ${I} ≈ ${n(dv)} V.`,
  };
}

export const EXTRAS = {
  'g-comp': { area: 'metro', nome: 'Leitura de relógio comparador', gerar: comparador },
  'g-vistas': { area: 'metro', nome: 'Vistas ortográficas (desenho)', gerar: vistas },
  'g-compressao': { area: 'motor', nome: 'Diagnóstico por compressão', gerar: compressao },
  'g-trim': { area: 'inj', nome: 'Diagnóstico por fuel trim', gerar: fuelTrim },
  'g-queda': { area: 'elet', nome: 'Onde está a queda de tensão', gerar: quedaTensao },
  'g-fio': { area: 'elet', nome: 'Queda de tensão em fio', gerar: quedaFio },
  'g-duty': { area: 'redes', nome: 'Frequência e ciclo de trabalho', gerar: cicloTrabalho },
  'g-vel': { area: 'trans', nome: 'Velocidade, pneu e relações', gerar: velocidade },
  'g-extensor': { area: 'metro', nome: 'Torquímetro com extensor', gerar: torqueExtensor },
  'g-cv': { area: 'calc', nome: 'Potência a partir do torque', gerar: potenciaMotor },
};

Object.assign(GERADORES, EXTRAS);

