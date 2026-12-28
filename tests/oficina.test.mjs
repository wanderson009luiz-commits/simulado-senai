// Oficina virtual, resumos e boletim: conteúdo completo e regras de nota.
import test from 'node:test';
import assert from 'node:assert/strict';
import CASOS from '../data/oficina.js?v=dev';
import RESUMOS from '../data/resumos.js?v=dev';
import { NOTA_PRATICA, agir, avaliar, melhor, novaTentativa, tentativaValida } from '../js/oficina.js?v=dev';
import { areasFracas } from '../js/boletim.js?v=dev';
import { corrigir, criarRng, enxugarHistorico, montarSimulado, prepararQuestao } from '../js/engine.js?v=dev';
import { AREAS, GERADAS, TIPOS_SIMULADO } from '../js/areas.js?v=dev';
import { GERADORES, gerarQuestao } from '../js/geradores.js?v=dev';
import '../js/geradores-extra.js?v=dev';
import { BANCO } from '../js/banco.js?v=dev';

// Só o essencial, na ordem em que os pré-requisitos permitem.
const idealDe = (caso) => caso.testes.filter((t) => t.tipo === 'chave').map((t) => t.id);
const perfeito = (caso) => ({ seguranca: 0, feitos: idealDe(caso), diagnostico: 0, conserto: 0 });

test('todo caso da oficina está completo e cobre as unidades da prova', () => {
  assert.ok(CASOS.length >= 12);
  assert.equal(new Set(CASOS.map((c) => c.id)).size, CASOS.length);
  const ucs = new Set(CASOS.map((c) => c.uc));
  for (const uc of ['UC1', 'UC2', 'UC3', 'UC4', 'UC5', 'UC6']) assert.ok(ucs.has(uc), `sem caso da ${uc}`);
  for (const c of CASOS) {
    assert.ok(AREAS[c.area], c.id);
    assert.ok(c.titulo && c.os.length > 40 && c.e.length > 40, c.id);
    for (const lista of [c.seguranca.o, c.diagnostico, c.conserto]) {
      assert.equal(lista.length, 4, c.id);
      assert.equal(new Set(lista).size, 4, `${c.id}: opção repetida`);
    }
    assert.ok(c.seguranca.p && c.seguranca.e, c.id);
    assert.equal(new Set(c.testes.map((t) => t.id)).size, c.testes.length, `${c.id}: id de teste repetido`);
    for (const t of c.testes) {
      assert.ok(['chave', 'util', 'neutro', 'erro', 'risco'].includes(t.tipo), `${c.id}: tipo ${t.tipo}`);
      assert.ok(t.t && t.r && t.min > 0, `${c.id}/${t.id}`);
      for (const r of t.requer ?? []) assert.ok(c.testes.some((x) => x.id === r), `${c.id}: requer ${r}`);
    }
    assert.ok(c.testes.filter((t) => t.tipo === 'chave').length >= 2, `${c.id}: menos de 2 verificações essenciais`);
    assert.ok(c.testes.some((t) => t.tipo === 'risco'), `${c.id}: sem ação de risco`);
    assert.ok(c.testes.some((t) => t.tipo === 'erro'), `${c.id}: sem troca no chute`);
  }
});

test('na oficina a resposta certa não se entrega pelo tamanho (nem a maior, nem a menor)', () => {
  for (const [nome, opcoes] of [['segurança', (c) => c.seguranca.o], ['diagnóstico', (c) => c.diagnostico], ['conserto', (c) => c.conserto]]) {
    let maior = 0;
    let menor = 0;
    for (const c of CASOS) {
      const [certa, ...erradas] = opcoes(c).map((t) => t.length);
      if (certa > Math.max(...erradas)) maior++;
      if (certa < Math.min(...erradas)) menor++;
    }
    // Ao acaso seria 1 em 4; a folga vai até 3 em 8.
    assert.ok(maior / CASOS.length <= 0.375, `${nome}: certa é a mais longa em ${maior}`);
    assert.ok(menor / CASOS.length <= 0.375, `${nome}: certa é a mais curta em ${menor}`);
  }
});

test('o caminho essencial dá 100 e aprova em todos os casos', () => {
  for (const c of CASOS) {
    const r = avaliar(c, perfeito(c));
    assert.equal(r.nota, 100, `${c.id}: ${r.falhas.join(' | ')}`);
    assert.ok(r.aprovado, `${c.id}: ${r.criticos.join(' | ')}`);
    assert.equal(r.minutos, r.essencial);
  }
});

test('adivinhar sem testar, errar o diagnóstico ou o conserto reprova', () => {
  for (const c of CASOS) {
    assert.ok(avaliar(c, { ...perfeito(c), feitos: [] }).nota < NOTA_PRATICA, `${c.id}: passou sem testar`);
    assert.ok(!avaliar(c, { ...perfeito(c), diagnostico: 1 }).aprovado, c.id);
    assert.ok(!avaliar(c, { ...perfeito(c), conserto: 2 }).aprovado, c.id);
  }
});

test('erro de segurança reprova mesmo com tudo o mais certo', () => {
  for (const c of CASOS) {
    assert.ok(!avaliar(c, { ...perfeito(c), seguranca: 1 }).aprovado, c.id);
    const risco = c.testes.find((t) => t.tipo === 'risco');
    const r = avaliar(c, { ...perfeito(c), feitos: [...idealDe(c), risco.id] });
    assert.equal(r.nota, 100);
    assert.ok(!r.aprovado && r.criticos.length === 1, c.id);
  }
  const hv = CASOS.find((c) => c.id === 'of-hv');
  const semPreparo = avaliar(hv, { ...perfeito(hv), feitos: ['doc', 'aus', 'epi', 'des'] });
  assert.ok(!semPreparo.aprovado && semPreparo.criticos.some((x) => x.includes('preparação')));
});

test('o passo a passo só anda na ordem e recusa dado salvo estranho', () => {
  const c = CASOS[0];
  let t = novaTentativa(c, criarRng(3));
  assert.ok(tentativaValida(t, c));
  assert.equal(agir(t, 'diagnostico', 0), t, 'diagnóstico antes da hora');
  t = agir(t, 'seguranca', 0);
  const id = c.testes[0].id;
  t = agir(t, 'teste', id);
  assert.deepEqual(agir(t, 'teste', id).feitos, [id], 'teste repetido não conta duas vezes');
  assert.equal(agir(t, 'teste', 'nao-existe'), t);
  t = agir(t, 'concluir');
  t = agir(t, 'voltar-testes');
  assert.equal(t.etapa, 'testes');
  t = agir(agir(agir(t, 'concluir'), 'diagnostico', 0), 'conserto', 0);
  assert.equal(t.etapa, 'fim');
  assert.equal(agir(t, 'conserto', 1), t, 'não muda depois do fim');
  assert.ok(!tentativaValida({ ...t, feitos: ['sumiu'] }, c));
  assert.ok(!tentativaValida({ ...t, ordem: {} }, c));
  assert.ok(!tentativaValida(null, c));
});

test('o melhor resultado guardado prefere o aprovado', () => {
  assert.deepEqual(melhor(undefined, { nota: 40, ok: false }), { nota: 40, ok: false });
  assert.deepEqual(melhor({ nota: 75, ok: true }, { nota: 100, ok: false }), { nota: 75, ok: true });
  assert.deepEqual(melhor({ nota: 75, ok: true }, { nota: 90, ok: true }), { nota: 90, ok: true });
});

test('há resumo de estudo para as 17 áreas', () => {
  for (const area of Object.keys(AREAS)) {
    const r = RESUMOS[area];
    assert.ok(r, `sem resumo: ${area}`);
    assert.ok(r.essencial.length >= 5 && r.pegadinhas.length >= 3, area);
    for (const t of [...r.essencial, ...r.pegadinhas]) assert.ok(t.length > 20 && !/ {2,}/.test(t), `${area}: ${t}`);
  }
});

test('em todo simulado por unidade, cada questão (inclusive gerada) conta em uma unidade', () => {
  for (const [tipo, cfg] of Object.entries(TIPOS_SIMULADO)) {
    if (!cfg.unidades) continue;
    const rng = criarRng(tipo.length * 13);
    const fixas = montarSimulado(BANCO, { total: cfg.total - GERADAS[tipo].n, pesos: cfg.pesos, rng });
    const geradas = GERADAS[tipo].tipos.map((t) => prepararQuestao(gerarQuestao(t, rng), rng));
    for (const t of GERADAS[tipo].tipos) assert.ok(GERADORES[t], `${tipo}: gerador ${t} não existe`);
    const prova = [...fixas, ...geradas];
    const res = corrigir(prova, prova.map((q) => q.correta), { unidades: cfg.unidades });
    assert.equal(res.porUnidade.reduce((s, u) => s + u.total, 0), prova.length, tipo);
    assert.ok(res.aprovado);
  }
});

test('nota geral boa não basta: uma unidade abaixo de 60% reprova', () => {
  const unidades = TIPOS_SIMULADO.uc1.unidades;
  const prova = [
    ...Array.from({ length: 6 }, () => ({ area: 'fund', correta: 0 })),
    ...Array.from({ length: 4 }, () => ({ area: 'freios', correta: 0 })),
  ];
  const respostas = prova.map((q) => (q.area === 'fund' ? 0 : 1));
  respostas[6] = 0;
  const res = corrigir(prova, respostas, { unidades });
  assert.ok(res.pct >= 60);
  assert.ok(!res.aprovado);
});

test('histórico: só as provas recentes guardam as questões', () => {
  const h = Array.from({ length: 40 }, (_, i) => ({ pct: i, questoes: [1], respostas: [0], tempos: [3] }));
  const e = enxugarHistorico(h);
  assert.equal(e.length, 30);
  assert.equal(e[4].questoes.length, 1);
  assert.deepEqual(e[5].questoes, []);
  assert.equal(e[29].pct, 29);
});

test('boletim aponta até três áreas fracas, da pior para a melhor', () => {
  const porArea = { a: { acertos: 1, total: 2, pct: 50 }, b: { acertos: 3, total: 3, pct: 100 }, c: { acertos: 0, total: 1, pct: 0 }, d: { acertos: 1, total: 4, pct: 25 }, e: { acertos: 3, total: 4, pct: 75 } };
  assert.deepEqual(areasFracas(porArea), ['c', 'd', 'a']);
});
