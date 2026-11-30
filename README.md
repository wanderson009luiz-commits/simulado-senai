# Torque · Simulado SENAI — Técnico em Manutenção Automotiva

App de estudo para a **certificação por competência do SENAI** (Técnico em Manutenção Automotiva), no estilo dos simulados do DETRAN. Funciona no celular e no computador, inclusive sem internet depois da primeira visita. O progresso fica salvo no próprio aparelho.

## O que tem

- **Simulado da prova escrita**: 20 questões situacionais com 4 alternativas, 2 horas, nota mínima de 60% (formato do Manual do Candidato Firjan SENAI). Também há maratona (40 questões), rapidinho (10) e simulados por unidade de competência (UC1 a UC6).
- **377 questões comentadas** em 17 áreas: fundamentos e materiais, metrologia e desenho técnico, cálculos, motores Otto e Diesel, injeção e ignição, eletricidade e esquemas, carga e partida, iluminação, segurança e conforto, diagnóstico e redes (OBD, CAN, LIN), freios/ABS/ESP, suspensão e direção, transmissão, híbridos/elétricos/ADAS, segurança do trabalho e meio ambiente, gestão e qualidade, inspeção e carroceria.
- **Treino por assunto** com explicação logo após cada resposta e **revisão dos erros**.
- **Bancada de medição**: leitura de paquímetro (0,1 · 0,05 · 0,02 mm) e micrômetro (0,01 mm) desenhados na tela, com correção mostrando o traço que coincide.
- **Cálculos sem fim**: Lei de Ohm, potência, série e paralelo, conversões de torque e pressão, polegada, cilindrada, taxa de compressão, relação de transmissão, freio hidráulico (Pascal), corrente de fuga, ovalização e conicidade — números novos a cada questão.
- **Prova prática**: 14 roteiros (scanner, bateria, queda de tensão, corrente de fuga, sistema de carga, sensores, esquema elétrico, súbito, cabeçote, virabrequim, freios, sincronismo, McPherson, desenergização de elétricos) com EPI, ferramentas, passos, **itens críticos que reprovam** e o jogo "monte a sequência".
- **Cartões de memória**: bornes DIN 72552, sensores e atuadores, siglas de sistemas, códigos OBD, NRs, conversões e cores/classes de segurança.
- **Desempenho**: domínio por área, prontidão para a prova, histórico de simulados e cópia de segurança (baixar e restaurar).

## Fontes usadas na pesquisa

- Firjan SENAI — Manual do Candidato, Certificação de Pessoas, Manutenção Automotiva (MC-0007): composição do exame escrito e prático, critérios (60% escrito; 70% prático e 100% nos itens críticos), conteúdo programático (Anexo II) e unidades de competência (Anexo III).
- SENAI — Técnico em Manutenção Automotiva, documento de referência para operacionalização (2023) e planos de curso (SENAI-MG 2023, SENAI-RS 2024 com eletromobilidade e ADAS).
- Normas e legislação citadas nas questões: NRs (1, 5, 6, 10, 12, 17, 23, 26), CONAMA 362/2005, 401/2008 e 416/2009, Lei 12.305/2010, ABNT NBR 10004 e 14725:2023 (FDS), CDC (arts. 21, 26, 39 e 40), PROCONVE L8, API SQ (2025) e gasolina E30 (agosto de 2025).

Regras, datas e valores mudam por estado e por edital: confirme na escola SENAI onde a prova será feita.

## Como rodar e testar

```bash
npm ci
npm test            # dados, regras, geradores, figuras, armazenamento e site
npm run test:e2e    # navegador real em 390 px, 320 px e desktop (gera prints em e2e-prints/)
node scripts/servir.mjs 5180   # prévia local em http://127.0.0.1:5180/
```

A publicação no GitHub Pages (`.github/workflows/pages.yml`) só acontece se todos os testes passarem, e cada versão recebe um carimbo próprio (`?v=<commit>`).

## Estrutura

- `index.html`, `css/`, `fonts/` — página, visual e fontes hospedadas no próprio site.
- `js/engine.js` — regras (sorteio, correção, progresso); `js/geradores.js` — questões de cálculo; `js/figuras.js` — paquímetro e micrômetro; `js/app.js` — telas.
- `data/q-*.js` — banco de questões (alternativa `o[0]` é a correta; o app embaralha); `data/pratica.js` — roteiros; `data/cartoes.js` — cartões.
- `sw.js` — funcionamento offline.
