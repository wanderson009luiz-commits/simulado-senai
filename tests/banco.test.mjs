// Confere o banco de questões (os crivos Têmis, Atlas e Láquesis), os roteiros e os cartões.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BANCO } from '../js/banco.js?v=dev';
import { AREAS } from '../js/areas.js?v=dev';
import { svgFigura } from '../js/figuras.js?v=dev';
import { PRATICA, GERAIS } from '../data/pratica.js';
import { BARALHOS } from '../data/cartoes.js';

// Áreas já no formato de banca (comentário por alternativa e tópico do conteúdo programático).
const NIVEL_BANCA = Object.keys(AREAS);

test('o banco tem 400+ questões e toda área tem pelo menos 14', () => {
  assert.ok(BANCO.length >= 400, `só ${BANCO.length}`);
  for (const area of Object.keys(AREAS)) {
    const n = BANCO.filter((q) => q.a === area).length;
    assert.ok(n >= 14, `${area} tem só ${n}`);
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

test('áreas no nível de banca: tópico T01–T41, comentário de cada errada e níveis variados', () => {
  for (const area of NIVEL_BANCA) {
    const lista = BANCO.filter((q) => q.a === area);
    for (const q of lista) {
      assert.match(q.tm ?? '', /^T(0[1-9]|[1-3]\d|4[01])$/, `${q.id}: tópico ${q.tm}`);
      assert.ok(Array.isArray(q.w) && q.w.length === 3, `${q.id}: precisa comentar as 3 erradas`);
      for (const c of q.w) assert.ok(typeof c === 'string' && c.trim().length >= 8, `${q.id}: comentário curto "${c}"`);
      assert.equal(new Set(q.w).size, 3, `${q.id}: comentários repetidos`);
    }
    for (const n of [1, 3]) {
      const parte = lista.filter((q) => (q.n ?? 2) === n).length / lista.length;
      assert.ok(parte >= 0.12, `${area}: só ${(parte * 100).toFixed(0)}% no nível ${n}`);
    }
  }
});

test('nenhuma alternativa depende da ordem (o app embaralha)', () => {
  const proibido = /(todas|nenhuma) as (anteriores|alternativas)|letra [abcd]\b|alternativa [abcd]\b/i;
  for (const q of BANCO) for (const t of q.o) assert.ok(!proibido.test(t), `${q.id}: "${t}"`);
});

test('textos sem sobras de edição (espaço duplo, undefined, null)', () => {
  for (const q of BANCO) {
    for (const t of [q.c ?? '', q.p, q.e, ...q.o, ...(q.w ?? [])]) {
      assert.ok(!/ {2}/.test(t.replace(/\(  \)/g, '()')), `${q.id}: espaço duplo em "${t}"`);
      assert.ok(!/\b(undefined|null|NaN)\b/.test(t), `${q.id}: ${t}`);
    }
  }
});

test('a alternativa certa não é sempre a mais longa (não dá para chutar pelo tamanho)', () => {
  const pos = [0, 0, 0, 0];
  for (const q of BANCO) {
    const tam = q.o.map((t) => t.length);
    if (new Set(tam).size === 1) continue;
    const ordem = [...tam.keys()].sort((a, b) => tam[b] - tam[a]);
    pos[ordem.indexOf(0)]++;
  }
  const soma = pos.reduce((s, n) => s + n, 0);
  assert.ok(pos[0] / soma <= 0.35, `certa é a mais longa em ${pos[0]} de ${soma}`);
  assert.ok(Math.max(...pos) / soma <= 0.4, `posição por tamanho concentrada demais: ${pos.join('/')}`);
  // Se a certa quase nunca fosse a mais curta, bastaria riscar a mais curta para chutar melhor.
  assert.ok(pos[3] / soma >= 0.15, `certa quase nunca é a mais curta: ${pos.join('/')}`);
});

test('figuras do banco desenham sem erro', () => {
  const comFigura = BANCO.filter((q) => q.f);
  assert.ok(comFigura.length >= 10, `só ${comFigura.length} figuras`);
  for (const q of comFigura) {
    const s = svgFigura(q.f, { destaque: true });
    assert.ok(s.length > 100, `${q.id}: figura vazia (${q.f.tipo})`);
    assert.ok(!/NaN|undefined/.test(s), `${q.id}: figura com NaN`);
  }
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

test('Atlas: todo tópico do conteúdo programático (T01 a T41) tem questões', () => {
  const porTopico = {};
  for (const q of BANCO) porTopico[q.tm] = (porTopico[q.tm] ?? 0) + 1;
  const faltando = Array.from({ length: 41 }, (_, i) => `T${String(i + 1).padStart(2, '0')}`).filter((t) => (porTopico[t] ?? 0) < 2);
  assert.deepEqual(faltando, [], `tópicos sem pelo menos 2 questões: ${faltando.join(', ')}`);
});
