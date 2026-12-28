// Questões geradas e desenhos do paquímetro e do micrômetro: milhares de casos aleatórios.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GERADORES, gerarQuestao, valorPaquimetro, valorMicrometro, RES_PAQUIMETRO, alternativas } from '../js/geradores.js?v=dev';
import '../js/geradores-extra.js?v=dev';
import { vista, arestas } from '../js/figuras-extra.js?v=dev';
import { criarRng, lerNumero, prepararQuestao } from '../js/engine.js?v=dev';
import { svgPaquimetro, svgMicrometro, svgFigura } from '../js/figuras.js?v=dev';
import { AREAS } from '../js/areas.js?v=dev';

test('todo gerador produz 4 alternativas diferentes, a certa primeiro, e explicação (3 mil por tipo)', () => {
  for (const tipo of Object.keys(GERADORES)) {
    const rng = criarRng(tipo.length * 977);
    for (let i = 0; i < 3000; i++) {
      const q = gerarQuestao(tipo, rng);
      assert.equal(q.id, tipo);
      assert.ok(AREAS[q.a], tipo);
      assert.equal(q.o.length, 4, `${tipo}: ${q.o}`);
      assert.equal(new Set(q.o).size, 4, `${tipo}: repetida ${q.o}`);
      for (const t of q.o) assert.ok(t && !/NaN|Infinity|undefined/.test(t), `${tipo}: ${t}`);
      assert.ok(q.e && q.e.length > 20 && !/NaN|undefined/.test(q.e), `${tipo}: ${q.e}`);
      const p = prepararQuestao(q, rng);
      assert.equal(p.alternativas[p.correta], q.o[q.fix ? q.k : 0]);
      if (q.w) assert.equal(q.w.length, 3, tipo);
    }
  }
});

test('alternativas() sempre completa 4 opções diferentes', () => {
  const f = (x) => x.toFixed(2);
  assert.equal(alternativas(0.03, [], f).length, 4);
  assert.equal(new Set(alternativas(5, [5, 5, 5], f)).size, 4);
});

test('paquímetro: a leitura certa bate com o valor desenhado em todas as resoluções', () => {
  for (const res of [0.1, 0.05, 0.02]) {
    const cfg = RES_PAQUIMETRO[String(res)];
    const rng = criarRng(Math.round(res * 1000));
    for (let i = 0; i < 2000; i++) {
      const v = valorPaquimetro(rng, res);
      assert.ok(v.k >= 0 && v.k < cfg.n);
      assert.ok(Math.abs(v.valor - (v.mm + v.k * res)) < 1e-9);
      // Princípio do nônio: o traço k do nônio cai exatamente sobre um traço da escala fixa.
      const passo = cfg.comp / cfg.n;
      const pos = v.valor + v.k * passo;
      assert.ok(Math.abs(pos - Math.round(pos)) < 1e-6, `res ${res}: traço ${v.k} não coincide (${pos})`);
      // E nenhum outro traço do nônio coincide (com leitura exata em mm, o último traço também coincide, como no real).
      for (let j = 0; j <= cfg.n; j++) {
        if (j === v.k || (v.k === 0 && j === cfg.n)) continue;
        const outro = v.valor + j * passo;
        assert.ok(Math.abs(outro - Math.round(outro)) > res / 2 - 1e-9, `res ${res}: traço ${j} também coincide`);
      }
    }
  }
});

test('paquímetro: o desenho marca um único traço em destaque, no lugar certo', () => {
  const rng = criarRng(11);
  for (const res of [0.1, 0.05, 0.02]) {
    for (let i = 0; i < 200; i++) {
      const v = { ...valorPaquimetro(rng, res), res };
      const svg = svgPaquimetro(v, { destaque: true });
      const marcados = [...svg.matchAll(/<line x1="([\d.]+)"[^>]*class="fig-traco fig-destaque"/g)];
      assert.equal(marcados.length, 1);
      const x = Number(marcados[0][1]);
      const fixos = [...svg.matchAll(/<line x1="([\d.]+)" y1="[\d.]+" x2="[\d.]+" y2="96" class="fig-traco"/g)].map((m) => Number(m[1]));
      assert.ok(fixos.some((xf) => Math.abs(xf - x) < 0.02), `res ${res} valor ${v.valor}: destaque fora de um traço da escala fixa`);
      assert.ok(!svgPaquimetro(v).includes('fig-destaque'), 'sem destaque antes de responder');
    }
  }
});

test('micrômetro: valor dentro de 0–25 mm, leitura e traço em destaque na linha de referência', () => {
  const rng = criarRng(21);
  for (let i = 0; i < 2000; i++) {
    const v = valorMicrometro(rng);
    assert.ok(v.valor > 0 && v.valor < 25);
    assert.ok(Math.abs(v.valor - (v.mm + v.meio * 0.5 + v.div * 0.01)) < 1e-9);
    const svg = svgMicrometro(v, { destaque: true });
    const m = svg.match(/<line x1="[\d.]+" y1="([\d.]+)" x2="[\d.]+" y2="[\d.]+" class="fig-traco fig-destaque"/);
    assert.ok(m, 'sem destaque');
    assert.equal(Number(m[1]), 130);
    assert.ok(svg.includes(`data-meio="${v.meio}"`));
  }
});

test('a resposta digitada é lida no formato brasileiro', () => {
  const q = gerarQuestao('g-paq', criarRng(4));
  assert.ok(Math.abs(lerNumero(q.o[0]) - q.f.valor) < 1e-9);
  const m = gerarQuestao('g-mic', criarRng(4));
  assert.ok(Math.abs(lerNumero(m.o[0]) - m.f.valor) < 1e-9);
});

test('vistas ortográficas: a opção certa é a vista pedida e as outras são diferentes', () => {
  const rng = criarRng(99);
  for (let i = 0; i < 1000; i++) {
    const q = gerarQuestao('g-vistas', rng);
    const { mapa, qual, opcoes } = q.f;
    const chave = (g) => arestas(g).sort().join(' ');
    assert.equal(chave(opcoes[q.k]), chave(vista(mapa, qual)));
    assert.equal(new Set(opcoes.map(chave)).size, 4, `opções repetidas ${JSON.stringify(mapa)}`);
    assert.ok(!/NaN/.test(svgFigura(q.f)));
  }
});
