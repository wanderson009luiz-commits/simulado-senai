// Oficina virtual: regras do caso e da nota, sem tela (testado em tests/oficina.test.mjs).
import { embaralhar } from './engine.js?v=dev';

// Exame prático Firjan SENAI: 70% e 100% nos itens críticos.
export const NOTA_PRATICA = 70;
// Com 20 por verificação essencial, quem conclui sem testar nunca passa (todo caso tem ao menos duas).
export const PENA = { chave: 20, erro: 15, neutro: 3, diagnostico: 40, conserto: 35 };

export function novaTentativa(caso, rng = Math.random) {
  const quatro = () => embaralhar([0, 1, 2, 3], rng);
  return {
    id: caso.id,
    etapa: 'seguranca',
    ordem: { seg: quatro(), testes: embaralhar(caso.testes.map((t) => t.id), rng), diag: quatro(), cons: quatro() },
    seguranca: null,
    feitos: [],
    diagnostico: null,
    conserto: null,
  };
}

// A tentativa salva ainda serve? (o conteúdo do caso pode ter mudado numa atualização)
export function tentativaValida(t, caso) {
  if (!t || !caso || t.id !== caso.id) return false;
  const ids = new Set(caso.testes.map((x) => x.id));
  return ['seguranca', 'testes', 'diagnostico', 'conserto', 'fim'].includes(t.etapa)
    && Array.isArray(t.feitos) && t.feitos.every((id) => ids.has(id))
    && ['seg', 'testes', 'diag', 'cons'].every((k) => Array.isArray(t.ordem?.[k]))
    && t.ordem.testes.length === ids.size && t.ordem.testes.every((id) => ids.has(id));
}

// Uma ação do aluno. Devolve a tentativa nova; ação fora de hora não muda nada.
export function agir(t, acao, valor) {
  const opcao = Number.isInteger(valor) && valor >= 0 && valor <= 3;
  if (acao === 'seguranca' && t.etapa === 'seguranca' && opcao) return { ...t, seguranca: valor, etapa: 'testes' };
  if (acao === 'teste' && t.etapa === 'testes' && t.ordem.testes.includes(valor) && !t.feitos.includes(valor)) return { ...t, feitos: [...t.feitos, valor] };
  if (acao === 'concluir' && t.etapa === 'testes') return { ...t, etapa: 'diagnostico' };
  if (acao === 'voltar-testes' && t.etapa === 'diagnostico') return { ...t, etapa: 'testes' };
  if (acao === 'diagnostico' && t.etapa === 'diagnostico' && opcao) return { ...t, diagnostico: valor, etapa: 'conserto' };
  if (acao === 'conserto' && t.etapa === 'conserto' && opcao) return { ...t, conserto: valor, etapa: 'fim' };
  return t;
}

// Nas escolhas, o índice é o da opção no caso (0 = certa).
export function avaliar(caso, { seguranca, feitos = [], diagnostico, conserto }) {
  const testes = new Map(caso.testes.map((t) => [t.id, t]));
  const criticos = [];
  const falhas = [];
  const vistos = new Set();
  let nota = 100;
  let minutos = 0;
  if (seguranca !== 0) criticos.push('Começou por um procedimento inseguro.');
  for (const id of feitos) {
    const t = testes.get(id);
    if (!t) continue;
    if (t.requer?.some((r) => !vistos.has(r))) criticos.push(`Fez sem a preparação de segurança: ${t.t}.`);
    if (t.tipo === 'risco') criticos.push(`Ação de risco: ${t.t}.`);
    if (t.tipo === 'erro') { nota -= PENA.erro; falhas.push(`Conduta errada: ${t.t}.`); }
    if (t.tipo === 'neutro') { nota -= PENA.neutro; falhas.push(`Não ajudava a achar a causa: ${t.t}.`); }
    vistos.add(id);
    minutos += t.min;
  }
  for (const t of caso.testes) {
    if (t.tipo === 'chave' && !vistos.has(t.id)) { nota -= PENA.chave; falhas.push(`Faltou verificar: ${t.t}.`); }
  }
  if (diagnostico !== 0) { nota -= PENA.diagnostico; falhas.push('Diagnóstico errado.'); }
  if (conserto !== 0) { nota -= PENA.conserto; falhas.push('Conserto ou conferência errados.'); }
  nota = Math.max(0, nota);
  return {
    nota,
    aprovado: !criticos.length && nota >= NOTA_PRATICA,
    criticos,
    falhas,
    minutos,
    essencial: caso.testes.filter((t) => t.tipo === 'chave').reduce((s, t) => s + t.min, 0),
  };
}

// Guarda o melhor resultado de cada caso (aprovado vale mais que nota maior reprovada).
export function melhor(anterior, atual) {
  const valor = (r) => (r ? (r.ok ? 1000 : 0) + (Number(r.nota) || 0) : -1);
  return valor(atual) > valor(anterior) ? atual : anterior;
}
