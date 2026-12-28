// Regras do simulado, sem tela: sorteio, correção, progresso e prontidão.
// Tudo aqui é função pura (testada em tests/engine.test.mjs).

// Firjan SENAI (Manual do Candidato MC-0007): exame escrito aprova com 60% ou mais no geral e por unidade.
export const NOTA_MINIMA = 60;

// Gerador pseudoaleatório com semente (mulberry32): o mesmo número gera a mesma prova nos testes.
export function criarRng(semente = Date.now()) {
  let a = semente >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function embaralhar(lista, rng = Math.random) {
  const a = lista.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Questão do banco: { id, a: área, tm: tópico, n: nível 1-3, t: tipo, c: situação, p: comando,
//   o: [correta, errada, errada, errada], e: por que a certa, w: [por que cada errada], f?: figura, fix?, k? }
// `fix` mantém a ordem (figuras com opções A-D); nesse caso `k` é a posição da correta.
// Questão pronta para a tela: alternativas embaralhadas, posição da correta e comentário de cada errada.
export function prepararQuestao(q, rng = Math.random) {
  const ordem = q.fix ? [0, 1, 2, 3] : embaralhar([0, 1, 2, 3], rng);
  const certa = q.fix ? q.k ?? 0 : 0;
  return {
    id: q.id,
    area: q.a,
    tm: q.tm ?? '',
    tipo: q.t ?? 'direta',
    nivel: q.n ?? 2,
    contexto: q.c ?? '',
    pergunta: q.p,
    alternativas: ordem.map((i) => q.o[i]),
    correta: ordem.indexOf(certa),
    explicacao: q.e ?? '',
    comentarios: ordem.map((i) => (i === certa ? '' : q.w?.[i > certa ? i - 1 : i] ?? '')),
    figura: q.f ?? null,
  };
}

export function agruparPorArea(banco) {
  const grupos = {};
  for (const q of banco) (grupos[q.a] ??= []).push(q);
  return grupos;
}

// Reparte `total` vagas entre as áreas na proporção dos pesos. As vagas que sobram do arredondamento
// são sorteadas com chance proporcional à fração de cada área (assim toda área aparece de vez em quando).
export function distribuir(total, pesos, rng = Math.random) {
  const areas = Object.keys(pesos).filter((k) => pesos[k] > 0);
  const soma = areas.reduce((s, k) => s + pesos[k], 0);
  const cotas = Object.fromEntries(areas.map((k) => [k, 0]));
  if (!soma || total <= 0) return cotas;
  const fracoes = [];
  let usados = 0;
  for (const k of areas) {
    const x = (total * pesos[k]) / soma;
    cotas[k] = Math.floor(x);
    usados += cotas[k];
    const f = x - cotas[k];
    if (f > 1e-9) fracoes.push({ k, chave: Math.pow(rng(), 1 / f) });
  }
  fracoes.sort((x, y) => y.chave - x.chave);
  for (let i = 0; i < total - usados && i < fracoes.length; i++) cotas[fracoes[i].k]++;
  return cotas;
}

// Cotas que respeitam quantas questões cada área tem; a sobra vai para as outras áreas.
export function cotasPorArea(total, pesos, capacidade, rng = Math.random) {
  const cotas = Object.fromEntries(Object.keys(pesos).map((k) => [k, 0]));
  const capTotal = Object.keys(pesos).reduce((s, k) => s + (pesos[k] > 0 ? capacidade[k] ?? 0 : 0), 0);
  let restante = Math.min(total, capTotal);
  let ativos = Object.keys(pesos).filter((k) => pesos[k] > 0 && (capacidade[k] ?? 0) > 0);
  while (restante > 0 && ativos.length) {
    const parcial = distribuir(restante, Object.fromEntries(ativos.map((k) => [k, pesos[k]])), rng);
    let usado = 0;
    for (const k of ativos) {
      const add = Math.min(parcial[k] ?? 0, capacidade[k] - cotas[k]);
      cotas[k] += add;
      usado += add;
    }
    restante -= usado;
    ativos = ativos.filter((k) => capacidade[k] - cotas[k] > 0);
    if (usado === 0) break;
  }
  return cotas;
}

// Dentro da área: primeiro as nunca vistas, depois as que errou por último, depois as que já acertou.
export function escolherDaArea(lista, n, progresso = {}, rng = Math.random) {
  const grupo = (q) => {
    const r = progresso[q.id];
    if (!r) return 0;
    return r.ok ? 2 : 1;
  };
  return lista
    .map((q) => ({ q, g: grupo(q), r: rng() }))
    .sort((x, y) => x.g - y.g || x.r - y.r)
    .slice(0, Math.max(0, n))
    .map((x) => x.q);
}

// Proporção de dificuldade de uma prova equilibrada.
export const MIX_NIVEL = { 1: 0.3, 2: 0.45, 3: 0.25 };

export function montarSimulado(banco, { total = 20, pesos, progresso = {}, rng = Math.random } = {}) {
  const porArea = agruparPorArea(banco);
  const pesosUsados = pesos ?? Object.fromEntries(Object.keys(porArea).map((k) => [k, 1]));
  const capacidade = Object.fromEntries(Object.keys(pesosUsados).map((k) => [k, porArea[k]?.length ?? 0]));
  const cotas = cotasPorArea(total, pesosUsados, capacidade, rng);
  const somaCotas = Object.values(cotas).reduce((s, n) => s + n, 0);
  const contagem = { 1: 0, 2: 0, 3: 0 };
  const prioridade = (q) => (!progresso[q.id] ? 0 : progresso[q.id].ok ? 2 : 1);
  const escolhidas = [];
  for (const [area, n] of embaralhar(Object.entries(cotas), rng)) {
    if (n <= 0) continue;
    const fila = escolherDaArea(porArea[area], porArea[area].length, progresso, rng);
    for (let i = 0; i < n && fila.length; i++) {
      // entre as de mesma prioridade (nunca vista, errada, certa), pega o nível que mais falta na prova
      const melhor = prioridade(fila[0]);
      const falta = (q) => MIX_NIVEL[q.n ?? 2] * somaCotas - contagem[q.n ?? 2];
      let escolha = 0;
      for (let j = 1; j < fila.length && prioridade(fila[j]) === melhor; j++) if (falta(fila[j]) > falta(fila[escolha])) escolha = j;
      const [q] = fila.splice(escolha, 1);
      contagem[q.n ?? 2]++;
      escolhidas.push(q);
    }
  }
  return embaralhar(escolhidas, rng).map((q) => prepararQuestao(q, rng));
}

export function montarTreino(banco, { areas = null, modo = 'misto', qtd = 10, progresso = {}, rng = Math.random } = {}) {
  let lista = areas && areas.length ? banco.filter((q) => areas.includes(q.a)) : banco.slice();
  if (modo === 'novas') lista = lista.filter((q) => !progresso[q.id]);
  else if (modo === 'erros') lista = lista.filter((q) => progresso[q.id] && !progresso[q.id].ok);
  const escolhidas = modo === 'todas' ? embaralhar(lista, rng).slice(0, qtd) : escolherDaArea(lista, qtd, progresso, rng);
  return embaralhar(escolhidas, rng).map((q) => prepararQuestao(q, rng));
}

export function arredondar1(x) {
  return Math.round(x * 10) / 10;
}

const somar = (mapa, chave, ok) => {
  const g = (mapa[chave] ??= { acertos: 0, total: 0, pct: 0 });
  g.total++;
  if (ok) g.acertos++;
};

// respostas[i] = índice escolhido na questão i (ou null se ficou em branco).
// `unidades` = [{ nome, areas }]: como na prova de certificação, além dos 60% no geral é preciso
// 60% em cada unidade (a básica de fundamentos e a específica).
export function corrigir(questoes, respostas, { unidades = [] } = {}) {
  const porArea = {};
  const porNivel = {};
  let acertos = 0;
  questoes.forEach((q, i) => {
    const ok = respostas[i] != null && respostas[i] === q.correta;
    if (ok) acertos++;
    somar(porArea, q.area, ok);
    somar(porNivel, q.nivel ?? 2, ok);
  });
  const porUnidade = unidades
    .map((u) => {
      const dele = questoes.map((q, i) => ({ q, i })).filter(({ q }) => u.areas.includes(q.area));
      const certas = dele.filter(({ q, i }) => respostas[i] === q.correta).length;
      return { nome: u.nome, acertos: certas, total: dele.length, pct: dele.length ? arredondar1((certas / dele.length) * 100) : 0 };
    })
    .filter((u) => u.total > 0);
  for (const g of [...Object.values(porArea), ...Object.values(porNivel)]) g.pct = arredondar1((g.acertos / g.total) * 100);
  const total = questoes.length;
  const pct = total ? arredondar1((acertos / total) * 100) : 0;
  return {
    acertos,
    total,
    pct,
    aprovado: total > 0 && pct >= NOTA_MINIMA && porUnidade.every((u) => u.pct >= NOTA_MINIMA),
    emBranco: respostas.slice(0, total).filter((r) => r == null).length + Math.max(0, total - respostas.length),
    porArea,
    porNivel,
    porUnidade,
  };
}

// Revisão espaçada (caixas de Leitner): acertou, sobe de caixa e demora mais para voltar; errou, volta já.
export const INTERVALOS_DIAS = [0, 1, 3, 7, 15, 30];
const DIA = 86_400_000;

// progresso[id] = { v: vezes respondida, a: acertos, ok: a última foi certa?, t: quando, cx: caixa, d: volta em }
export function registrar(progresso, id, ok, agora = Date.now()) {
  const r = progresso[id] ?? { v: 0, a: 0, ok: false, t: 0, cx: 0 };
  const cx = ok ? Math.min((r.cx ?? 0) + 1, INTERVALOS_DIAS.length - 1) : 0;
  return { ...progresso, [id]: { v: r.v + 1, a: r.a + (ok ? 1 : 0), ok: !!ok, t: agora, cx, d: agora + INTERVALOS_DIAS[cx] * DIA } };
}

// Questões já vistas cuja data de revisão chegou: erradas primeiro, depois as mais atrasadas.
export function paraRevisar(banco, progresso = {}, agora = Date.now()) {
  return banco
    .filter((q) => progresso[q.id] && (progresso[q.id].d ?? 0) <= agora)
    .sort((x, y) => (progresso[x.id].ok - progresso[y.id].ok) || ((progresso[x.id].d ?? 0) - (progresso[y.id].d ?? 0)));
}

// Plano até a prova: quantos dias faltam e quantas questões por dia para ver tudo uma vez e revisar.
export function planoDiario({ dataProva, novas = 0, revisar = 0, agora = Date.now() }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dataProva ?? '')) return null;
  const [a, m, d] = dataProva.split('-').map(Number);
  const fim = new Date(a, m - 1, d, 23, 59, 59).getTime();
  const dias = Math.ceil((fim - agora) / DIA);
  if (dias <= 0) return { dias: 0, meta: 0 };
  return { dias, meta: Math.min(120, Math.max(10, Math.ceil(novas / dias) + revisar)) };
}

export function chaveDia(agora = Date.now()) {
  const x = new Date(agora);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}

// Dias seguidos estudando (hoje conta se já respondeu; senão conta a partir de ontem).
export function sequenciaDias(dias = {}, agora = Date.now()) {
  let n = 0;
  const x = new Date(agora);
  x.setHours(12, 0, 0, 0);
  if (!dias[chaveDia(x.getTime())]) x.setDate(x.getDate() - 1);
  while (dias[chaveDia(x.getTime())]) {
    n++;
    x.setDate(x.getDate() - 1);
  }
  return n;
}

// Por área: quantas o banco tem, quantas já viu, quantas domina (última resposta certa) e o aproveitamento.
export function estatisticas(banco, progresso = {}) {
  const porArea = {};
  for (const q of banco) {
    const s = (porArea[q.a] ??= { total: 0, vistas: 0, dominadas: 0, tentativas: 0, acertos: 0, erradas: 0 });
    s.total++;
    const r = progresso[q.id];
    if (r) {
      s.vistas++;
      s.tentativas += r.v;
      s.acertos += r.a;
      if (r.ok) s.dominadas++;
      else s.erradas++;
    }
  }
  for (const s of Object.values(porArea)) {
    s.aproveitamento = s.tentativas ? arredondar1((s.acertos / s.tentativas) * 100) : 0;
    s.dominio = s.total ? arredondar1((s.dominadas / s.total) * 100) : 0;
  }
  return porArea;
}

// Prontidão geral (0-100): domínio de cada área ponderado pelo peso dela na prova.
export function prontidao(stats, pesos) {
  let soma = 0;
  let pesoTotal = 0;
  for (const [area, peso] of Object.entries(pesos)) {
    if (!stats[area] || peso <= 0) continue;
    soma += stats[area].dominio * peso;
    pesoTotal += peso;
  }
  return pesoTotal ? arredondar1(soma / pesoTotal) : 0;
}

// O histórico guarda a prova inteira só das mais recentes; das antigas fica o resumo (o aparelho tem pouco espaço).
export function enxugarHistorico(historico, completas = 5, maximo = 30) {
  return historico.slice(0, maximo).map((h, i) => (i < completas ? h : { ...h, questoes: [], respostas: [], tempos: [] }));
}

export function idsComErro(banco, progresso = {}) {
  return banco.filter((q) => progresso[q.id] && !progresso[q.id].ok).map((q) => q.id);
}

// Tempo restante de um simulado em segundos (nunca negativo).
export function segundosRestantes(simulado, agora = Date.now()) {
  const fim = simulado.inicio + simulado.duracaoMin * 60_000;
  return Math.max(0, Math.round((fim - agora) / 1000));
}

export function formatarTempo(segundos) {
  const s = Math.max(0, Math.floor(segundos));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  const dois = (x) => String(x).padStart(2, '0');
  return h > 0 ? `${h}:${dois(m)}:${dois(ss)}` : `${dois(m)}:${dois(ss)}`;
}

// Número no formato brasileiro (vírgula decimal), com casas fixas.
export function fmtNum(n, casas = 2) {
  return Number(n).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas, useGrouping: false });
}

// Lê um número digitado no formato brasileiro ou com ponto ("12,35", "12.35", " 12,350 mm").
export function lerNumero(texto) {
  if (typeof texto !== 'string') return Number.NaN;
  const limpo = texto.trim().replace(/\s*(mm|pol|"|”)\s*$/i, '').replace(/\s+/g, '');
  if (!/^-?\d+([.,]\d+)?$/.test(limpo)) return Number.NaN;
  return Number(limpo.replace(',', '.'));
}
