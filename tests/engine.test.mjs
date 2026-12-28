// Regras do simulado: sorteio, cotas por área, embaralhamento, correção, progresso e formatos.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  NOTA_MINIMA, criarRng, embaralhar, prepararQuestao, distribuir, cotasPorArea, montarSimulado, montarTreino,
  INTERVALOS_DIAS, paraRevisar, planoDiario, sequenciaDias, chaveDia,
  corrigir, registrar, estatisticas, prontidao, segundosRestantes, formatarTempo, fmtNum, lerNumero,
} from '../js/engine.js?v=dev';
import { BANCO } from '../js/banco.js?v=dev';
import { TIPOS_SIMULADO, PESOS_GERAIS } from '../js/areas.js?v=dev';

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
  const progresso = { mt01: { v: 1, a: 0, ok: false, t: 1 }, mt02: { v: 2, a: 2, ok: true, t: 1 } };
  const erros = montarTreino(BANCO, { modo: 'erros', qtd: 10, progresso, rng: criarRng(1) });
  assert.deepEqual(erros.map((q) => q.id), ['mt01']);
  const novas = montarTreino(BANCO, { areas: ['motor'], modo: 'novas', qtd: 50, progresso, rng: criarRng(1) });
  assert.ok(novas.every((q) => q.area === 'motor' && q.id !== 'mt01' && q.id !== 'mt02'));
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
  p = registrar(p, 'mt01', false, 10);
  p = registrar(p, 'mt01', true, 20);
  assert.deepEqual(p.mt01, { v: 2, a: 1, ok: true, t: 20, cx: 1, d: 20 + 86_400_000 });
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

test('corrigir com unidades: exige 60% em cada uma, além do geral', () => {
  const qs = Array.from({ length: 10 }, (_, i) => ({ id: `x${i}`, area: i < 5 ? 'fund' : 'trans', correta: 0, nivel: 1 }));
  const unidades = TIPOS_SIMULADO.uc2.unidades;
  const r = corrigir(qs, [0, 0, 0, 0, 0, 0, 0, 1, 1, 1], { unidades });
  assert.equal(r.pct, 70);
  assert.equal(r.porUnidade.length, 2);
  assert.equal(r.porUnidade[1].pct, 40);
  assert.equal(r.aprovado, false, 'geral 70%, mas transmissão 40%');
  assert.equal(corrigir(qs, [0, 0, 0, 1, 1, 0, 0, 0, 1, 1], { unidades }).aprovado, true);
  assert.equal(r.porNivel[1].total, 10);
});

test('revisão espaçada: acerto sobe de caixa e demora mais; erro volta já', () => {
  let p = {};
  p = registrar(p, 'a', true, 0);
  assert.equal(p.a.d, INTERVALOS_DIAS[1] * 86_400_000);
  p = registrar(p, 'a', true, 0);
  assert.equal(p.a.d, INTERVALOS_DIAS[2] * 86_400_000);
  p = registrar(p, 'a', false, 0);
  assert.equal(p.a.cx, 0);
  p = registrar(p, 'b', true, 0);
  assert.deepEqual(paraRevisar([{ id: 'a' }, { id: 'b' }, { id: 'c' }], p, 0).map((q) => q.id), ['a']);
  assert.deepEqual(paraRevisar([{ id: 'b' }, { id: 'a' }], p, 2 * 86_400_000).map((q) => q.id), ['a', 'b']);
});

test('plano até a prova e sequência de dias', () => {
  const agora = new Date(2026, 11, 28, 10).getTime();
  assert.equal(planoDiario({ dataProva: '', agora }), null);
  assert.deepEqual(planoDiario({ dataProva: '2027-01-07', novas: 300, revisar: 5, agora }), { dias: 11, meta: 33 });
  assert.equal(planoDiario({ dataProva: '2026-12-01', agora }).dias, 0);
  const dias = { '2026-12-26': 3, '2026-12-27': 1, '2026-12-25': 9 };
  assert.equal(sequenciaDias(dias, agora), 3);
  assert.equal(sequenciaDias({ ...dias, '2026-12-28': 1 }, agora), 4);
  assert.equal(sequenciaDias({}, agora), 0);
  assert.equal(chaveDia(agora), '2026-12-28');
});

test('a prova mistura níveis fácil, médio e difícil', () => {
  const conta = { 1: 0, 2: 0, 3: 0 };
  for (let s = 0; s < 40; s++) {
    for (const q of montarSimulado(BANCO, { total: 20, pesos: { motor: 1, inj: 1, elet: 1 }, rng: criarRng(s) })) conta[q.nivel]++;
  }
  const total = conta[1] + conta[2] + conta[3];
  for (const n of [1, 3]) assert.ok(conta[n] / total > 0.18, JSON.stringify(conta));
});
