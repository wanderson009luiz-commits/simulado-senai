// Áreas do banco de questões, peso de cada uma no simulado geral e os tipos de simulado.
// Base: Manual do Candidato Firjan SENAI MC-0007 (exame escrito com "Fundamentos de manutenção automotiva" +
// unidades de competência) e o currículo nacional do Técnico em Manutenção Automotiva (2023/2024).
export const AREAS = {
  fund: { nome: 'Fundamentos, materiais e fluidos', curto: 'Fundamentos', peso: 2 },
  metro: { nome: 'Metrologia e desenho técnico', curto: 'Metrologia', peso: 2 },
  calc: { nome: 'Cálculos técnicos', curto: 'Cálculos', peso: 1 },
  motor: { nome: 'Motores Otto e Diesel', curto: 'Motor', peso: 2 },
  inj: { nome: 'Injeção e ignição eletrônica', curto: 'Injeção', peso: 2 },
  elet: { nome: 'Eletricidade e esquemas elétricos', curto: 'Elétrica', peso: 2 },
  carga: { nome: 'Carga e partida', curto: 'Carga e partida', peso: 1 },
  ilum: { nome: 'Sinalização e iluminação', curto: 'Iluminação', peso: 1 },
  conf: { nome: 'Segurança, conforto e climatização', curto: 'Conforto', peso: 1 },
  redes: { nome: 'Diagnóstico, scanner e redes', curto: 'Diagnóstico', peso: 1.5 },
  freios: { nome: 'Freios, ABS e ESP', curto: 'Freios', peso: 1.5 },
  susp: { nome: 'Suspensão, direção, rodas e pneus', curto: 'Suspensão', peso: 1.5 },
  trans: { nome: 'Transmissão', curto: 'Transmissão', peso: 1.5 },
  hib: { nome: 'Híbridos, elétricos e ADAS', curto: 'Eletromobilidade', peso: 1 },
  ssma: { nome: 'Segurança do trabalho e meio ambiente', curto: 'Segurança/ambiente', peso: 2 },
  gestao: { nome: 'Gestão, qualidade e atendimento', curto: 'Gestão', peso: 1.5 },
  insp: { nome: 'Inspeção, carroceria e sinistros', curto: 'Inspeção', peso: 0.5 },
};

export const PESOS_GERAIS = Object.fromEntries(Object.entries(AREAS).map(([k, v]) => [k, v.peso]));

// "Competência básica" do exame escrito Firjan: Fundamentos de manutenção automotiva.
const BASE = { fund: 1, metro: 1, calc: 0.5, ssma: 1, gestao: 0.5 };
const AREAS_BASE = Object.keys(BASE);
// Unidades cobradas em separado (60% em cada): a básica e a específica da certificação.
const unidades = (nome, areas) => [{ nome: 'Fundamentos', areas: AREAS_BASE }, { nome, areas }];

// Questões geradas na hora que entram em cada tipo de simulado (instrumentos e cálculos).
export const GERADAS = {
  geral: { n: 3, tipos: ['g-paq', 'g-mic', 'g-comp', 'g-vistas', 'g-compressao', 'g-trim', 'g-queda', 'g-ohm', 'g-cil', 'g-tc', 'g-torque', 'g-pascal', 'g-extensor'] },
  maratona: { n: 6, tipos: ['g-paq', 'g-mic', 'g-comp', 'g-vistas', 'g-compressao', 'g-trim', 'g-queda', 'g-ohm', 'g-cil', 'g-tc', 'g-torque', 'g-pascal', 'g-extensor', 'g-vel', 'g-cv', 'g-fio', 'g-duty', 'g-fuga'] },
  rapido: { n: 2, tipos: ['g-paq', 'g-mic', 'g-comp', 'g-queda', 'g-compressao'] },
  uc1: { n: 2, tipos: ['g-pascal', 'g-pressao', 'g-paq', 'g-comp'] },
  uc2: { n: 2, tipos: ['g-rel', 'g-vel', 'g-extensor'] },
  uc3: { n: 3, tipos: ['g-oval', 'g-cil', 'g-tc', 'g-mic', 'g-compressao', 'g-trim', 'g-comp'] },
  uc4: { n: 3, tipos: ['g-fuga', 'g-queda', 'g-fio', 'g-pot'] },
  uc5: { n: 2, tipos: ['g-queda', 'g-fio', 'g-pot', 'g-serpar'] },
  uc6: { n: 2, tipos: ['g-queda', 'g-ohm', 'g-duty'] },
};

export const TIPOS_SIMULADO = {
  geral: { nome: 'Prova geral', descricao: '20 questões de todas as áreas, 2 horas, como o exame escrito', total: 20, duracaoMin: 120, pesos: PESOS_GERAIS },
  maratona: { nome: 'Maratona', descricao: '40 questões de todas as áreas, 3 horas', total: 40, duracaoMin: 180, pesos: PESOS_GERAIS },
  rapido: { nome: 'Rapidinho', descricao: '10 questões, 30 minutos', total: 10, duracaoMin: 30, pesos: PESOS_GERAIS },
  uc1: { nome: 'UC1 · Freios, suspensão e direção', descricao: '20 questões: unidade 1 + fundamentos', total: 20, duracaoMin: 120, pesos: { ...BASE, freios: 4, susp: 4 }, unidades: unidades('Freios, suspensão e direção', ['freios', 'susp']) },
  uc2: { nome: 'UC2 · Transmissão manual e automatizada', descricao: '20 questões: unidade 2 + fundamentos', total: 20, duracaoMin: 120, pesos: { ...BASE, trans: 7 }, unidades: unidades('Transmissão', ['trans']) },
  uc3: { nome: 'UC3 · Motores ciclo Otto e seus sistemas', descricao: '20 questões: unidade 3 + fundamentos', total: 20, duracaoMin: 120, pesos: { ...BASE, motor: 4, inj: 4, redes: 1 }, unidades: unidades('Motores e sistemas', ['motor', 'inj', 'redes']) },
  uc4: { nome: 'UC4 · Carga e partida', descricao: '20 questões: unidade 4 + fundamentos', total: 20, duracaoMin: 120, pesos: { ...BASE, carga: 5, elet: 3 }, unidades: unidades('Carga e partida', ['carga', 'elet']) },
  uc5: { nome: 'UC5 · Sinalização e iluminação', descricao: '20 questões: unidade 5 + fundamentos', total: 20, duracaoMin: 120, pesos: { ...BASE, ilum: 5, elet: 3 }, unidades: unidades('Sinalização e iluminação', ['ilum', 'elet']) },
  uc6: { nome: 'UC6 · Segurança, conforto e entretenimento', descricao: '20 questões: unidade 6 + fundamentos', total: 20, duracaoMin: 120, pesos: { ...BASE, conf: 5, elet: 2, redes: 1 }, unidades: unidades('Segurança, conforto e entretenimento', ['conf', 'elet', 'redes']) },
};
