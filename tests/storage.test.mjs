// Progresso salvo no aparelho: dados estranhos não quebram o app e a cópia de segurança volta igual.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CHAVE, estadoNovo, normalizar, carregar, salvar, exportar, importar } from '../js/storage.js?v=dev';

function memoria(inicial = {}) {
  const dados = { ...inicial };
  return { getItem: (k) => (k in dados ? dados[k] : null), setItem: (k, v) => { dados[k] = String(v); }, dados };
}

test('estado vazio ou estranho vira estado novo', () => {
  for (const lixo of [null, undefined, 42, 'x', [], { progresso: 'nada' }]) {
    const e = normalizar(lixo);
    assert.deepEqual(e.progresso, {});
    assert.deepEqual(e.historico, []);
    assert.equal(e.simulado, null);
  }
});

test('normalizar descarta registros de progresso inválidos', () => {
  const e = normalizar({ progresso: { mo01: { v: 2, a: 1, ok: true, t: 5 }, mo02: { v: 1, a: 3 }, mo03: 'x', mo04: { v: 0, a: 0 } }, prefs: { zoom: 9 } });
  assert.deepEqual(Object.keys(e.progresso), ['mo01']);
  assert.equal(e.progresso.mo01.cx, 1);
  assert.equal(e.prefs.zoom, 2);
});

test('carregar: JSON corrompido guarda uma cópia e começa do zero', () => {
  const m = memoria({ [CHAVE]: '{quebrado' });
  const e = carregar(m);
  assert.deepEqual(e, estadoNovo());
  assert.equal(m.dados[`${CHAVE}.corrompido`], '{quebrado');
});

test('salvar e carregar mantêm o progresso', () => {
  const m = memoria();
  const e = estadoNovo();
  e.progresso.mo01 = { v: 3, a: 2, ok: true, t: 9, cx: 2, d: 99 };
  e.dias['2026-12-28'] = 12;
  e.prefs.dataProva = '2027-02-01';
  e.historico.push({ data: 1, tipo: 'geral', pct: 70, acertos: 14, total: 20, questoes: [], respostas: [], porArea: {} });
  assert.equal(salvar(e, m), true);
  assert.deepEqual(carregar(m), e);
});

test('salvar devolve false quando o armazenamento falha (memória cheia)', () => {
  const cheio = { getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); } };
  assert.equal(salvar(estadoNovo(), cheio), false);
});

test('cópia de segurança: exportar e importar devolvem o mesmo progresso', () => {
  const e = estadoNovo();
  e.progresso.fr01 = { v: 1, a: 1, ok: true, t: 3, cx: 1, d: 4 };
  e.cartoes.din = { 0: 1 };
  const volta = importar(exportar(e, new Date('2026-11-30T12:00:00Z')));
  assert.deepEqual(volta, e);
});

test('importar recusa arquivo que não é do Torque', () => {
  assert.throws(() => importar('não é json'), /JSON/);
  assert.throws(() => importar('{"app":"outro"}'), /não é uma cópia/);
});
