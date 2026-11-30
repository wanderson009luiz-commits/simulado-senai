// Confere o banco de questões, os roteiros da prova prática e os cartões.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BANCO } from '../js/banco.js';
import { AREAS } from '../js/areas.js';
import { PRATICA, GERAIS } from '../data/pratica.js';
import { BARALHOS } from '../data/cartoes.js';

test('o banco tem 350+ questões e toda área tem pelo menos 12', () => {
  assert.ok(BANCO.length >= 350, `só ${BANCO.length}`);
  for (const area of Object.keys(AREAS)) {
    const n = BANCO.filter((q) => q.a === area).length;
    assert.ok(n >= 12, `${area} tem só ${n}`);
  }
});

test('ids únicos, no formato de 2 letras + 2 números', () => {
  const vistos = new Set();
  for (const q of BANCO) {
    assert.match(q.id, /^[a-z]{2}\d{2}$/, q.id);
    assert.ok(!vistos.has(q.id), `id repetido ${q.id}`);
    vistos.add(q.id);
  }
});

test('cada questão tem área válida, pergunta, 4 alternativas diferentes e explicação', () => {
  for (const q of BANCO) {
    assert.ok(AREAS[q.a], `${q.id}: área ${q.a}`);
    assert.equal(typeof q.p, 'string', q.id);
    assert.ok(q.p.trim().length >= 10, `${q.id}: pergunta curta`);
    assert.ok(/[?:]$/.test(q.p.trim()), `${q.id}: pergunta deve terminar com ? ou :`);
    assert.ok(Array.isArray(q.o) && q.o.length === 4, `${q.id}: precisa de 4 alternativas`);
    const normal = q.o.map((t) => String(t).trim().toLowerCase());
    assert.equal(new Set(normal).size, 4, `${q.id}: alternativas repetidas`);
    for (const t of q.o) assert.ok(typeof t === 'string' && t.trim().length > 0, `${q.id}: alternativa vazia`);
    assert.ok(typeof q.e === 'string' && q.e.trim().length >= 15, `${q.id}: explicação curta`);
    assert.ok(q.n === undefined || [1, 2, 3].includes(q.n), `${q.id}: nível ${q.n}`);
    if (q.c !== undefined) assert.ok(q.c.trim().length >= 10, `${q.id}: contexto curto`);
  }
});

test('nenhuma alternativa depende da ordem (o app embaralha)', () => {
  const proibido = /(todas|nenhuma) as (anteriores|alternativas)|letra [abcd]\b|alternativa [abcd]\b/i;
  for (const q of BANCO) for (const t of q.o) assert.ok(!proibido.test(t), `${q.id}: "${t}"`);
});

test('textos sem sobras de edição (espaço duplo, undefined, null)', () => {
  for (const q of BANCO) {
    for (const t of [q.c ?? '', q.p, q.e, ...q.o]) {
      assert.ok(!/ {2}/.test(t), `${q.id}: espaço duplo em "${t}"`);
      assert.ok(!/\b(undefined|null|NaN)\b/.test(t), `${q.id}: ${t}`);
    }
  }
});

test('a alternativa certa não é sempre a mais longa (não dá para chutar pelo tamanho)', () => {
  const pos = [0, 0, 0, 0];
  for (const q of BANCO) {
    const tam = q.o.map((t) => t.length);
    const ordem = [...tam.keys()].sort((a, b) => tam[b] - tam[a]);
    pos[ordem.indexOf(0)]++;
  }
  const maior = Math.max(...pos) / BANCO.length;
  assert.ok(pos[0] / BANCO.length <= 0.35, `certa é a mais longa em ${pos[0]} questões`);
  assert.ok(maior <= 0.55, `posição por tamanho concentrada demais: ${pos.join('/')}`);
});

test('roteiros da prova prática completos e sem ids repetidos', () => {
  assert.ok(GERAIS.length >= 6);
  const ids = new Set();
  for (const p of PRATICA) {
    assert.ok(!ids.has(p.id), p.id);
    ids.add(p.id);
    assert.ok(p.titulo && p.uc, p.id);
    assert.ok(p.passos.length >= 5, `${p.id}: poucos passos`);
    assert.equal(new Set(p.passos).size, p.passos.length, `${p.id}: passo repetido`);
    assert.ok(p.criticos.length >= 1 && p.epi.length >= 1 && p.ferramentas.length >= 1, p.id);
  }
});

test('cartões de memória completos', () => {
  for (const b of BARALHOS) {
    assert.ok(b.cartoes.length >= 10, `${b.id}: poucos cartões`);
    for (const c of b.cartoes) assert.ok(c.f && c.v, `${b.id}: cartão incompleto`);
    assert.equal(new Set(b.cartoes.map((c) => c.f)).size, b.cartoes.length, `${b.id}: frente repetida`);
  }
});
