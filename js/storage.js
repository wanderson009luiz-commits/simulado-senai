// Guarda o progresso no próprio aparelho (localStorage), com cópia de segurança em arquivo.
export const CHAVE = 'torque-senai.v1';

export function estadoNovo() {
  return { versao: 1, progresso: {}, historico: [], simulado: null, estudo: null, pratica: {}, cartoes: {}, oficina: {}, dias: {}, prefs: { zoom: 2, dataProva: '', ampliar: false, metaDia: null } };
}

// Aceita só o que tem o formato esperado; o resto volta ao padrão (nada de tela quebrada por dado estranho).
export function normalizar(bruto) {
  const base = estadoNovo();
  if (!bruto || typeof bruto !== 'object' || Array.isArray(bruto)) return base;
  const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : null);
  const progresso = {};
  for (const [id, r] of Object.entries(obj(bruto.progresso) ?? {})) {
    if (!r || typeof r !== 'object') continue;
    const v = Number(r.v);
    const a = Number(r.a);
    if (!Number.isFinite(v) || !Number.isFinite(a) || v < 1 || a < 0 || a > v) continue;
    const cx = Number.isInteger(r.cx) && r.cx >= 0 && r.cx <= 5 ? r.cx : r.ok ? 1 : 0;
    progresso[id] = { v: Math.floor(v), a: Math.floor(a), ok: !!r.ok, t: Number(r.t) || 0, cx, d: Number(r.d) || 0 };
  }
  const dias = {};
  for (const [dia, n] of Object.entries(obj(bruto.dias) ?? {})) {
    if (/^\d{4}-\d{2}-\d{2}$/.test(dia) && Number.isFinite(Number(n)) && Number(n) > 0) dias[dia] = Math.floor(Number(n));
  }
  const historico = Array.isArray(bruto.historico)
    ? bruto.historico.filter((h) => h && typeof h === 'object' && Number.isFinite(h.pct) && Array.isArray(h.questoes) && Array.isArray(h.respostas) && obj(h.porArea)).slice(0, 30)
    : [];
  const simulado = obj(bruto.simulado) && Array.isArray(bruto.simulado.questoes) && Array.isArray(bruto.simulado.respostas) ? bruto.simulado : null;
  const estudo = obj(bruto.estudo) && Array.isArray(bruto.estudo.questoes) ? bruto.estudo : null;
  const zoom = [1, 2, 4].includes(bruto.prefs?.zoom) ? bruto.prefs.zoom : base.prefs.zoom;
  const dataProva = /^\d{4}-\d{2}-\d{2}$/.test(bruto.prefs?.dataProva ?? '') ? bruto.prefs.dataProva : '';
  const m = obj(bruto.prefs?.metaDia);
  const metaDia = m && /^\d{4}-\d{2}-\d{2}$/.test(m.dia ?? '') && Number.isInteger(m.meta) && m.meta > 0 ? { dia: m.dia, data: String(m.data ?? ''), meta: m.meta } : null;
  return { versao: 1, progresso, historico, simulado, estudo, pratica: obj(bruto.pratica) ?? {}, cartoes: obj(bruto.cartoes) ?? {}, oficina: obj(bruto.oficina) ?? {}, dias, prefs: { zoom, dataProva, ampliar: bruto.prefs?.ampliar === true, metaDia } };
}

export function carregar(armazenamento = globalThis.localStorage) {
  try {
    const texto = armazenamento?.getItem(CHAVE);
    if (!texto) return estadoNovo();
    return normalizar(JSON.parse(texto));
  } catch {
    try {
      const texto = armazenamento?.getItem(CHAVE);
      if (texto) armazenamento.setItem(`${CHAVE}.corrompido`, texto);
    } catch { /* sem espaço: segue com estado novo */ }
    return estadoNovo();
  }
}

export function salvar(estado, armazenamento = globalThis.localStorage) {
  try {
    armazenamento?.setItem(CHAVE, JSON.stringify(estado));
    return true;
  } catch {
    return false;
  }
}

export function exportar(estado, agora = new Date()) {
  return JSON.stringify({ app: 'torque-senai', exportadoEm: agora.toISOString(), ...estado }, null, 1);
}

// Devolve o estado lido do arquivo ou lança erro com mensagem clara.
export function importar(texto) {
  let dados;
  try {
    dados = JSON.parse(texto);
  } catch {
    throw new Error('O arquivo não é uma cópia de segurança válida (não está em formato JSON).');
  }
  if (!dados || dados.app !== 'torque-senai') throw new Error('Este arquivo não é uma cópia de segurança do Torque.');
  return normalizar(dados);
}
