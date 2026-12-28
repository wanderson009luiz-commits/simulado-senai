# Banca do Torque — os nove crivos

Uma versão só é aprovada quando passa em todos. Cada crivo tem um critério que dá para conferir.

| Crivo | Guarda | Aprovado quando |
|---|---|---|
| **Homero** (o narrador) | redação | situação de oficina clara, comando direto, português correto, nenhuma frase truncada ou incoerente |
| **Têmis** (a justiça) | gabarito | uma só resposta correta; distratores plausíveis e inequivocamente errados; cada errada comentada; sem pista pelo tamanho |
| **Argos** (os cem olhos) | técnica | número, cálculo, norma e sigla conferidos; testes automáticos verdes |
| **Atlas** (sustenta o mundo) | cobertura | todo tópico do conteúdo programático (T01 a T41) tem questões |
| **Láquesis** (mede o fio) | medição | níveis fácil, médio e difícil em cada área; critério de aprovação igual ao da prova; boletim com métricas |
| **Aracne** (a tecelã) | interface | figuras legíveis no celular; questão leva ao resumo e ao treino; teclado e leitor de tela |
| **Orfeu** (a música) | ritmo | revisão espaçada, meta diária até a data da prova, sequência de dias |
| **Talos** (o guardião) | robustez | funciona offline; nada se perde; não interfere em outros apps do mesmo endereço; ponta a ponta verde |
| **Midas** (o toque de ouro) | valor | o que um simulado comum não tem: oficina virtual com diagnóstico e itens críticos, comentário por alternativa |

## Conteúdo programático (campo `tm` das questões)

- T01 veículos e VIN
- T02 materiais
- T03 ferramentas e equipamentos
- T04 elementos de máquinas
- T05 metrologia
- T06 desenho técnico
- T07 matemática aplicada
- T08 qualidade no diagnóstico
- T09 NRs e meio ambiente
- T10 organização de atividades
- T11 organização do ambiente
- T12 segurança do trabalho e incêndio
- T13 qualidade
- T14 PDCA, 5S, Ishikawa
- T15 freios, ABS, ESP
- T16 suspensão
- T17 direção
- T18 rodas, pneus, alinhamento
- T19 motor (mecânica)
- T20 arrefecimento e lubrificação
- T21 injeção e ignição
- T22 exaustão e emissões
- T23 embreagem, câmbio manual, diferencial
- T24 câmbio automático e automatizado
- T25 carga e partida
- T26 sinalização e iluminação
- T27 airbag, cintos, limpadores
- T28 conforto e climatização
- T29 entretenimento
- T30 redes e diagnóstico
- T31 híbridos e elétricos
- T32 assistentes de condução (ADAS)
- T33 gestão, ordem de serviço, consumidor
- T34 produção enxuta
- T35 funilaria, pintura, vidros
- T36 inspeção veicular
- T37 sinistros
- T38 ética e relações de trabalho
- T39 fluidos, combustíveis, filtros
- T40 primeiros socorros
- T41 motocicletas e pesados

Base: Manual do Candidato Firjan SENAI MC-0007 (Anexos II e III), currículo do Técnico em Manutenção Automotiva do SENAI (2023/2024) e o estilo de provas de banca (afirmativas I-II-III, associação de colunas, figuras).

## Formato da questão

```js
{ id: 'mo01', tm: 'T19', n: 2, t: 'situacao',
  c: 'situação', p: 'comando?',
  o: ['correta', 'errada 1', 'errada 2', 'errada 3'],
  e: 'por que a correta está certa',
  w: ['por que a errada 1 está errada', 'idem 2', 'idem 3'],
  f: { /* figura opcional */ } }
```

`n`: 1 fácil, 2 médio, 3 difícil. `t`: direta, situacao, afirmativas, figura, calculo, sequencia, associacao.

## Veredito de dezembro de 2026

| Crivo | Veredito | Prova | O que não foi conferido |
|---|---|---|---|
| Homero | passa | banco reescrito; releitura das alternativas alteradas e das longas, com as frases truncadas corrigidas | releitura de ponta a ponta por outra pessoa |
| Têmis | passa | gabarito das 456 revisado; toda alternativa errada comentada; a certa é a maior em 31% e a menor em 26% das questões de texto (antes, quase nunca a menor) | revisão por avaliador do SENAI |
| Argos | passa | testes de unidade e de navegador verdes; teor de etanol conferido no Diário Oficial | cada número de norma em fonte primária |
| Atlas | passa | todo tópico de T01 a T41 tem pelo menos duas questões | peso que a prova real dá a cada tópico |
| Láquesis | passa | três níveis nas 17 áreas; 60% no geral e por unidade; boletim com tempo | calibração dos níveis com candidatos reais |
| Aracne | passa com ressalva | prints em 390 px, 320 px e computador; atalhos de teclado | leitor de tela de verdade |
| Orfeu | passa | revisão espaçada, meta diária e sequência cobertas por teste | — |
| Talos | passa | abre sem internet (teste em navegador); só apaga cópias deste app (teste próprio) | aparelhos antigos e iPhone |
| Midas | passa | oficina virtual com 16 casos e item crítico que reprova | não substitui a bancada de verdade |

Nenhuma questão é da prova real: todas foram escritas para este app, com base no manual e no currículo citados acima.
