// Regras do simulado: sorteio, cotas por área, embaralhamento, correção, progresso e formatos.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NOTA_MINIMA, criarRng, embaralhar, prepararQuestao, distribuir, cotasPorArea, montarSimulado, montarTreino,
  corrigir, registrar, estatisticas, prontidao, segundosRestantes, formatarTempo, fmtNum, lerNumero,
} from '../js/engine.js';
import { BANCO } from '../js/banco.js';
import { TIPOS_SIMULADO, PESOS_GERAIS } from '../js/areas.js';

test('embaralhar mantém os mesmos itens e o rng com semente se repete', () => {
  const a = embaralhar([1, 2, 3, 4, 5, 6], criarRng(7));
  const b = embaralhar([1, 2, 3, 4, 5, 6], criarRng(7));
  assert.deepEqual(a, b);
  assert.deepEqual([...a].sort(), [1, 2, 3, 4, 5, 6]);
});

test('prepararQuestao: a posição da correta sempre aponta para o texto certo (10 mil sorteios)', () => {
  const rng = criarRng(1);
  for (let i = 0; i < 10000; i++) {
    const q = BANCO[i % BANCO.length];
    const p = prepararQuestao(q, rng);
    assert.equal(p.alternativas[p.correta], q.o[0]);
    assert.deepEqual([...p.alternativas].sort(), [...q.o].sort());
  }
});

test('a alternativa certa cai em cada letra cerca de 25% das vezes', () => {
  const rng = criarRng(3);
  const cont = [0, 0, 0, 0];
  for (let i = 0; i < 20000; i++) cont[prepararQuestao(BANCO[i % BANCO.length], rng).correta]++;
  for (const c of cont) assert.ok(c > 4500 && c < 5500, cont.join(','));
});

test('distribuir soma o total pedido e respeita a proporção', () => {
  const rng = criarRng(9);
  for (let t = 0; t < 2000; t++) {
    const total = 1 + Math.floor(rng() * 60);
    const cotas = distribuir(total, PESOS_GERAIS, rng);
    assert.equal(Object.values(cotas).reduce((s, n) => s + n, 0), total);
  }
  const grande = distribuir(2600, { a: 2, b: 1, c: 1 }, rng);
  assert.deepEqual(grande, { a: 1300, b: 650, c: 650 });
});

test('cotasPorArea não passa da capacidade de cada área e redistribui a sobra', () => {
  const rng = criarRng(5);
  const cotas = cotasPorArea(10, { a: 5, b: 1 }, { a: 3, b: 20 }, rng);
  assert.equal(cotas.a, 3);
  assert.equal(cotas.b, 7);
  const pouco = cotasPorArea(50, { a: 1, b: 1 }, { a: 2, b: 3 }, rng);
  assert.equal(pouco.a + pouco.b, 5);
});

test('montarSimulado: todos os tipos geram o total pedido, sem repetir questão', () => {
  for (const [tipo, cfg] of Object.entries(TIPOS_SIMULADO)) {
    for (let s = 0; s < 30; s++) {
      const prova = montarSimulado(BANCO, { total: cfg.total, pesos: cfg.pesos, rng: criarRng(s * 31 + tipo.length) });
      assert.equal(prova.length, cfg.total, tipo);
      assert.equal(new Set(prova.map((q) => q.id)).size, cfg.total, `${tipo}: repetida`);
      for (const q of prova) assert.ok(cfg.pesos[q.area] > 0, `${tipo}: área ${q.area} fora do simulado`);
    }
  }
});

test('montarSimulado prioriza questões nunca vistas', () => {
  const vistas = Object.fromEntries(BANCO.filter((q) => q.a === 'motor').slice(0, 30).map((q) => [q.id, { v: 1, a: 1, ok: true, t: 1 }]));
  const prova = montarSimulado(BANCO, { total: 5, pesos: { motor: 1 }, progresso: vistas, rng: criarRng(2) });
  for (const q of prova) assert.ok(!vistas[q.id], `${q.id} já tinha sido vista`);
});

test('montarTreino filtra área e modo', () => {
  const progresso = { mo01: { v: 1, a: 0, ok: false, t: 1 }, mo02: { v: 2, a: 2, ok: true, t: 1 } };
  const erros = montarTreino(BANCO, { modo: 'erros', qtd: 10, progresso, rng: criarRng(1) });
  assert.deepEqual(erros.map((q) => q.id), ['mo01']);
  const novas = montarTreino(BANCO, { areas: ['motor'], modo: 'novas', qtd: 50, progresso, rng: criarRng(1) });
  assert.ok(novas.every((q) => q.area === 'motor' && q.id !== 'mo01' && q.id !== 'mo02'));
});

test('corrigir: conta acertos, brancos, áreas e aplica a nota mínima de 60%', () => {
  assert.equal(NOTA_MINIMA, 60);
  const qs = Array.from({ length: 20 }, (_, i) => ({ id: `x${i}`, area: i < 10 ? 'motor' : 'freios', correta: 1 }));
  const r12 = corrigir(qs, qs.map((_, i) => (i < 12 ? 1 : 0)));
  assert.equal(r12.acertos, 12);
  assert.equal(r12.pct, 60);
  assert.equal(r12.aprovado, true);
  const r11 = corrigir(qs, qs.map((_, i) => (i < 11 ? 1 : null)));
  assert.equal(r11.aprovado, false);
  assert.equal(r11.emBranco, 9);
  assert.equal(r11.porArea.motor.acertos, 10);
  assert.equal(r11.porArea.freios.acertos, 1);
  assert.equal(corrigir([], []).aprovado, false);
});

test('registrar, estatisticas e prontidao', () => {
  let p = {};
  p = registrar(p, 'mo01', false, 10);
  p = registrar(p, 'mo01', true, 20);
  assert.deepEqual(p.mo01, { v: 2, a: 1, ok: true, t: 20 });
  const st = estatisticas(BANCO, p);
  assert.equal(st.motor.vistas, 1);
  assert.equal(st.motor.dominadas, 1);
  assert.equal(st.motor.aproveitamento, 50);
  assert.ok(prontidao(st, PESOS_GERAIS) > 0);
  assert.equal(prontidao(estatisticas(BANCO, {}), PESOS_GERAIS), 0);
});

test('tempo restante e formato do relógio', () => {
  const s = { inicio: 0, duracaoMin: 120 };
  assert.equal(segundosRestantes(s, 0), 7200);
  assert.equal(segundosRestantes(s, 7_300_000), 0);
  assert.equal(formatarTempo(7200), '2:00:00');
  assert.equal(formatarTempo(65), '01:05');
});

test('números no formato brasileiro e leitura do que a pessoa digita', () => {
  assert.equal(fmtNum(23.35, 2), '23,35');
  assert.equal(fmtNum(1608, 0), '1608');
  assert.equal(lerNumero('23,35'), 23.35);
  assert.equal(lerNumero(' 12.78 mm '), 12.78);
  assert.equal(lerNumero('7'), 7);
  assert.ok(Number.isNaN(lerNumero('abc')));
  assert.ok(Number.isNaN(lerNumero('12,3,4')));
  assert.ok(Number.isNaN(lerNumero(undefined)));
});
