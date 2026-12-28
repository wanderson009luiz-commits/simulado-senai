# Torque · Simulado SENAI — Técnico em Manutenção Automotiva

App de estudo para a **certificação por competência do SENAI** (Técnico em Manutenção Automotiva), no estilo dos simulados do DETRAN. Funciona no celular e no computador, inclusive sem internet depois da primeira visita. O progresso fica salvo no próprio aparelho.

## O que tem

- **Simulado da prova escrita**: 20 questões situacionais com 4 alternativas, 2 horas (formato do Manual do Candidato Firjan SENAI). Para passar é preciso 60% no geral **e em cada unidade de competência**. Também há maratona (40 questões), rapidinho (10) e um simulado por unidade (UC1 a UC6).
- **456 questões comentadas** em 17 áreas, com níveis fácil, médio e difícil em todas, 20 delas com figura. Cada alternativa errada explica por que está errada.
- **Cálculos sem fim**: 24 tipos de questão gerada na hora (Lei de Ohm, conversões, cilindrada, taxa de compressão, paquímetro, micrômetro, relógio comparador, vistas de desenho técnico, diagnóstico por compressão, queda de tensão e correção de combustível, entre outros).
- **Boletim**: nota por unidade, por área e por nível, tempo por questão, o que estudar agora e versão para imprimir.
- **Oficina virtual**: 16 casos no modelo da prova prática (segurança, testes, diagnóstico e conserto). Aprova com 70 ou mais e nenhum erro de segurança.
- **Resumos**: o essencial e as pegadinhas das 17 áreas, com treino da área em um toque.
- **Plano de estudo**: data da prova, meta do dia, revisão espaçada do que foi errado e sequência de dias.
- **Treino por assunto** com explicação logo após cada resposta, e revisão dos erros.
- **Prova prática**: 14 roteiros com EPI, ferramentas, passos, **itens críticos que reprovam** e o jogo "monte a sequência".
- **Cartões de memória**: 107 cartões em 7 baralhos (bornes DIN 72552, sensores, siglas, códigos OBD, NRs, conversões e classes de segurança).
- **Desempenho**: domínio por área, prontidão para a prova, histórico e cópia de segurança (baixar e restaurar).
- **No computador**: A–D ou 1–4 respondem, as setas navegam e M marca para rever.

Os critérios de aprovação de cada versão estão em [docs/BANCA.md](docs/BANCA.md).

## Fontes usadas na pesquisa

- Firjan SENAI — Manual do Candidato, Certificação de Pessoas, Manutenção Automotiva (MC-0007): composição do exame escrito e prático, critérios (60% escrito; 70% prático e 100% nos itens críticos), conteúdo programático (Anexo II) e unidades de competência (Anexo III).
- SENAI — Técnico em Manutenção Automotiva, documento de referência para operacionalização (2023) e planos de curso (SENAI-MG 2023, SENAI-RS 2024 com eletromobilidade e ADAS).
- Normas e legislação citadas nas questões: NRs (1, 5, 6, 10, 12, 17, 23, 26), CONAMA 362/2005, 401/2008 e 416/2009, Lei 12.305/2010, ABNT NBR 10004 e 14725:2023 (FDS), CDC (arts. 21, 26, 39 e 40), PROCONVE L8 e API SQ (2025).
- Combustíveis, conferidos em dezembro de 2026: gasolina comum com 32% de etanol ([Resolução CNPE nº 9/2026](https://www.gov.br/mme/pt-br/assuntos/conselhos-e-comites/cnpe/resolucoes-do-cnpe/2026/resolucao-9-dou.pdf): temporária por 180 dias desde 1º/8/2026, prorrogável uma vez) e diesel B15.

Regras, datas e valores mudam por estado e por edital: confirme na escola SENAI onde a prova será feita.

## Como rodar e testar

```bash
npm ci
npm test            # dados, regras, geradores, figuras, armazenamento, oficina e site
npm run test:e2e    # navegador real em 390 px, 320 px e desktop (gera prints em e2e-prints/)
node scripts/servir.mjs 5180   # prévia local em http://127.0.0.1:5180/
```

A publicação no GitHub Pages (`.github/workflows/pages.yml`) só acontece se todos os testes passarem, e cada versão recebe um carimbo próprio (`?v=<commit>`).

## Estrutura

- `index.html`, `css/`, `fonts/` — página, visual e fontes hospedadas no próprio site.
- `js/engine.js` — regras (sorteio, correção, progresso, revisão espaçada); `js/oficina.js` — nota da oficina; `js/storage.js` — o que fica salvo no aparelho.
- `js/geradores*.js` — questões de cálculo; `js/figuras*.js` — instrumentos, gráficos e desenhos.
- `js/app.js`, `js/tela-*.js`, `js/boletim.js`, `js/ui.js` — telas.
- `data/q-*.js` — banco de questões (a alternativa `o[0]` é a correta; o app embaralha); `data/oficina.js`, `data/resumos.js`, `data/pratica.js`, `data/cartoes.js`.
- `sw.js` — funcionamento offline; só apaga as cópias antigas deste app.
