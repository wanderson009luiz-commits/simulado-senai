// Resumo de estudo por área: o essencial e as pegadinhas que a banca costuma usar.
// Valores que mudam por decisão do governo trazem a data de referência.
export default {
  fund: {
    essencial: [
      'VIN tem 17 caracteres (sem I, O e Q): 1ª a 3ª posições identificam país e fabricante; 4ª a 9ª descrevem o veículo; a 10ª costuma indicar o ano-modelo.',
      'Materiais: ferro fundido no bloco (amortece e resiste ao desgaste), alumínio no cabeçote (leve, dissipa calor), cobre nos condutores, borracha nas vedações.',
      'Classe do parafuso 8.8: resistência à tração de 800 MPa e escoamento de 640 MPa. Parafuso de torque angular (escoamento) não se reaproveita.',
      'Óleo de motor: viscosidade pela SAE (5W-30) e desempenho pela API ou ACEA. Vale o que o manual pede.',
      'Fluido de freio DOT 3, 4 e 5.1 é à base de glicol e absorve água; o DOT 5 é de silicone e não se mistura com os outros.',
      'Octanagem é resistência à detonação (ciclo Otto); cetano é facilidade de inflamar (Diesel).',
      'Combustíveis (dezembro de 2026): gasolina comum com 32% de etanol anidro, medida temporária de 180 dias desde 1º/8/2026, prorrogável uma vez (antes eram 30%); diesel B com 15% de biodiesel.',
    ],
    pegadinhas: [
      'A letra W no óleo vem de "winter" (partida a frio), não de peso.',
      'Fluido de freio velho ferve antes: a água absorvida baixa o ponto de ebulição.',
      'Aditivo de arrefecimento também protege contra corrosão; completar só com água da torneira é erro.',
    ],
  },
  metro: {
    essencial: [
      '1 polegada = 25,4 mm. 1 kgf·m ≈ 9,81 N·m. 1 lbf·ft ≈ 1,356 N·m. 1 bar ≈ 14,5 psi.',
      'Paquímetro: resoluções 0,1, 0,05 e 0,02 mm (nônio de 10, 20 e 50 divisões). Leitura = milímetros antes do zero do nônio + traço que coincide × resolução.',
      'Micrômetro 0,01 mm: passo do fuso 0,5 mm e tambor com 50 divisões. Confira o zero antes de medir.',
      'Relógio comparador: ponteiro grande em 0,01 mm; o pequeno conta as voltas (1 mm cada).',
      'Folga de mancal: Plastigage ou micrômetro com súbito. Folga de válvula: calibrador de lâminas.',
      'Desenho no 1º diedro (padrão no Brasil): vista superior fica abaixo da frontal; vista lateral esquerda fica à direita.',
      'Linhas: contínua larga = aresta visível; tracejada = aresta oculta; traço e ponto = eixo ou simetria. Escala 1:2 reduz; 2:1 amplia.',
      'Torquímetro com extensor alinhado ao cabo: regulagem = torque × L ÷ (L + E).',
    ],
    pegadinhas: [
      'Esquecer o meio milímetro na bainha do micrômetro erra a leitura em 0,50 mm.',
      'Torquímetro de estalo: depois do clique, pare. Puxar de novo passa do torque.',
      'Guarde o torquímetro de estalo na menor regulagem da escala.',
    ],
  },
  calc: {
    essencial: [
      'Cilindrada de um cilindro = π × D² ÷ 4 × curso (converta mm para cm para obter cm³). Multiplique pelo número de cilindros.',
      'Taxa de compressão = (volume deslocado + câmara) ÷ câmara.',
      'Relação de transmissão = dentes da movida ÷ dentes da motora. Torque multiplica; rotação divide.',
      'Relação total = relação da marcha × relação do diferencial.',
      'Potência em kW = torque (N·m) × rpm ÷ 9549. Em cv: kW × 1,36.',
      'Lei de Ohm V = R × I; potência P = V × I.',
      'Pascal: a pressão é a mesma no circuito; força = pressão × área do pistão.',
    ],
    pegadinhas: [
      'Dividir só o volume deslocado pela câmara dá um número 1 a menos que a taxa de compressão.',
      'Diâmetro do pneu = aro em mm + duas vezes a altura do flanco.',
      'Leia a unidade pedida antes de marcar: kW ou cv, bar ou psi, N·m ou kgf·m.',
    ],
  },
  motor: {
    essencial: [
      'Quatro tempos: admissão, compressão, expansão e escape. Um ciclo usa duas voltas do virabrequim; o comando gira com metade da rotação.',
      'Otto: ignição por centelha. Diesel: inflama pelo calor da compressão.',
      'Compressão seca e com óleo: se sobe muito com óleo, são anéis ou cilindro; se não muda, válvulas.',
      'Vazamento de cilindro (estanqueidade): ar na admissão = válvula de admissão; no escape = válvula de escape; no respiro = anéis; bolhas no reservatório = junta ou trinca.',
      'Dois cilindros vizinhos baixos sem melhorar com óleo: junta do cabeçote.',
      'Arrefecimento: a tampa pressurizada eleva o ponto de ebulição. Termostática travada fechada superaquece; travada aberta, o motor demora a esquentar.',
      'Ovalização = diferença entre diâmetros perpendiculares na mesma altura; conicidade = diferença entre topo e base.',
      'Diesel common rail trabalha com pressão muito alta: nunca procure vazamento com a mão. SCR usa ARLA 32.',
    ],
    pegadinhas: [
      'Luz de pressão de óleo acesa com o motor ligado: desligue o motor.',
      'Superaquecimento só no trânsito aponta para ventilação; também na estrada, para circulação ou troca de calor.',
      'Correia dentada vencida em motor de interferência pode causar choque entre válvulas e pistões.',
    ],
  },
  inj: {
    essencial: [
      'Sensores: rotação (CKP), fase (CMP), pressão ou massa de ar (MAP/MAF), borboleta (TPS), temperatura (ECT/IAT), sonda lambda e detonação.',
      'Atuadores: injetores, bobinas, borboleta motorizada, bomba de combustível, válvula do canister.',
      'Lambda 1 é a mistura estequiométrica. Sonda de banda estreita: perto de 0,1 V = pobre; perto de 0,9 V = rica.',
      'Correção de combustível positiva: a central está pondo mais (viu mistura pobre). Negativa: está tirando (viu rica).',
      'Sensor de detonação faz a central atrasar o ponto.',
      'Sem rotação (CKP) a central não comanda injeção nem centelha.',
      'Método: ler códigos, ver dados ao vivo, testar o componente e o chicote, reparar e confirmar.',
    ],
    pegadinhas: [
      'Código de sonda pobre nem sempre é sonda ruim: ela pode estar avisando entrada falsa de ar ou falta de combustível.',
      'Correção alta só em marcha lenta: entrada de ar. Correção que cresce com a carga: falta de combustível.',
      'Luz de injeção piscando indica falha de combustão que pode danificar o catalisador.',
    ],
  },
  elet: {
    essencial: [
      'Multímetro: tensão em paralelo; corrente em série; resistência com o circuito desligado.',
      'Queda de tensão se mede com o circuito funcionando. Cabos e conexões bons perdem poucos décimos de volt.',
      'Bornes DIN: 30 positivo direto; 15 pós-chave; 31 massa; 50 partida; 85 e 86 bobina do relé; 87 saída; 87a fechado em repouso.',
      'Relé: corrente pequena na bobina comanda corrente grande no contato.',
      'Fusível protege o fio. Nunca instale valor maior.',
      'Série: resistências somam. Paralelo: a equivalente é menor que a menor delas.',
      'Diodo conduz em um sentido; o de roda livre protege quem comanda o relé.',
    ],
    pegadinhas: [
      'Tensão em circuito aberto pode parecer normal mesmo com mau contato: teste com carga.',
      'Massa ruim faz a corrente procurar outro caminho: lâmpadas fracas e comportamento estranho.',
      'Amperímetro em paralelo com a bateria vira curto-circuito.',
    ],
  },
  carga: {
    essencial: [
      'Bateria de 12 V chumbo-ácido em repouso: cerca de 12,6 V cheia; 12,4 V perto de 75%; 12,2 V perto de 50%.',
      'Ah é a capacidade; CCA é a corrente de partida a frio. Start-stop pede AGM ou EFB, igual à original.',
      'Alternador: em geral 13,8 a 14,7 V com o motor ligado. Alternador inteligente pode variar de propósito.',
      'Ondulação (ripple) alta no osciloscópio indica diodo do retificador com defeito.',
      'Fuga de corrente: medir com os módulos já adormecidos; acima de cerca de 50 mA investigue, fusível por fusível.',
      'Motor de partida pesado: meça a queda de tensão no positivo e no massa durante a partida.',
      'Partida auxiliar: positivo com positivo; o negativo do doador vai a um ponto de massa do carro parado, longe da bateria.',
    ],
    pegadinhas: [
      'Para desligar a bateria, tire primeiro o negativo; para ligar, ele entra por último.',
      'Bateria nova que descarrega de novo pede teste de carga e de fuga antes de outra troca.',
      'Nunca desligue a bateria com o motor funcionando para "testar o alternador".',
    ],
  },
  ilum: {
    essencial: [
      'H4 tem dois filamentos (alto e baixo); H7 tem um. P21/5W atende lanterna e freio na mesma lâmpada.',
      'Regulagem de farol: pneus calibrados, carro na condição indicada pelo fabricante e aparelho alinhado.',
      'Halogênea: não toque no vidro. Xenônio usa alta tensão no reator: desligue antes de mexer.',
      'Relé de pisca tradicional acelera quando uma lâmpada queima.',
      'Diagnóstico: fusível, lâmpada, alimentação, massa e comando, nessa ordem prática.',
    ],
    pegadinhas: [
      'Luz de freio e lanterna interferindo uma na outra: procure o massa comum.',
      'Trocar lâmpada comum por LED pode gerar erro no módulo ou pisca rápido.',
      'Facho baixo alto demais ofusca; o defeito é de regulagem, não de potência.',
    ],
  },
  conf: {
    essencial: [
      'Airbag e pré-tensionador são pirotécnicos: desligue a bateria e aguarde o tempo do fabricante antes de mexer.',
      'Não meça resistência do inflador com multímetro. Guarde a bolsa com a face de abertura para cima.',
      'Ar-condicionado: compressor, condensador, filtro secador, expansão e evaporador.',
      'Gás R134a e R1234yf não se misturam. Recolha com estação, faça vácuo e carregue por peso.',
      'Pressão baixa demais impede o compressor de ligar (proteção).',
      'Depois de desligar a bateria, alguns vidros precisam reaprender o antiesmagamento.',
      'Acessório novo: fusível próprio e alimentação correta, para não criar fuga de corrente.',
    ],
    pegadinhas: [
      'Completar gás sem achar o vazamento é serviço que volta.',
      'Mau cheiro no ar costuma ser umidade e fungo no evaporador, não falta de gás.',
      'Nunca procure vazamento com chama.',
    ],
  },
  redes: {
    essencial: [
      'OBD: conector de 16 pinos. Códigos P (trem de força), C (chassi), B (carroceria) e U (rede).',
      'Segundo caractere 0 = código genérico; 1 = do fabricante.',
      'CAN: par trançado; em repouso os dois fios ficam perto de 2,5 V. Terminadores de 120 Ω nas pontas: com a bateria desligada, mede-se cerca de 60 Ω entre CAN-H e CAN-L.',
      'LIN: um fio só, mais lento, com mestre e escravos.',
      'Dados congelados (freeze frame) mostram as condições no momento da falha.',
      'Frequência = 1 ÷ período. Ciclo de trabalho = tempo ligado ÷ período.',
    ],
    pegadinhas: [
      'Apagar o código não conserta nada e apaga a pista.',
      '120 Ω entre H e L indica um terminador ausente ou fio interrompido; perto de 0 Ω indica curto.',
      'Código aponta um circuito, não condena a peça.',
    ],
  },
  freios: {
    essencial: [
      'Circuito duplo por segurança (diagonal ou por eixo). O servo usa vácuo para reduzir o esforço no pedal.',
      'Pedal esponjoso: ar no sistema. Pedal que afunda aos poucos: vazamento, inclusive interno no cilindro mestre.',
      'Disco tem espessura mínima gravada. Empeno ou variação de espessura causa trepidação ao frear.',
      'ABS lê a rotação de cada roda e evita o travamento; o pedal pulsa. O ESP usa o ABS, o sensor de guinada e o de ângulo do volante.',
      'Sangria na ordem do fabricante, com fluido novo de embalagem lacrada.',
      'Freio pneumático de caminhão: a câmara com mola de estacionamento guarda muita força; siga o procedimento.',
    ],
    pegadinhas: [
      'Puxa ao frear: compare os dois lados (pinça, flexível, pastilha contaminada).',
      'Pó de freio não se sopra com ar: use limpador líquido.',
      'Recuar pistão com fluido velho pode empurrar sujeira para o ABS: siga o manual.',
    ],
  },
  susp: {
    essencial: [
      'Câmber: inclinação da roda vista de frente. Cáster: inclinação do eixo de esterçamento vista de lado. Convergência: diferença vista de cima.',
      'Desgaste no centro = pressão alta; nos dois ombros = pressão baixa; um ombro só = câmber; serrilhado = convergência.',
      'A mola sustenta o carro; o amortecedor controla a oscilação.',
      'Torre McPherson: comprima a mola com compressor antes de soltar a porca.',
      'Buchas recebem o torque final com o carro na altura de rodagem.',
      'Pneu 195/55 R16 87V: largura 195 mm, flanco 55%, aro 16, carga 87, velocidade V. Calibre a frio.',
      'Sulco mínimo legal 1,6 mm (TWI). DOT: quatro dígitos finais são semana e ano.',
    ],
    pegadinhas: [
      'Antes de alinhar, elimine folgas e calibre os pneus.',
      'Vibração em certa velocidade é balanceamento; puxar é geometria, pneu ou freio.',
      'Direção elétrica trocada precisa de calibração pelo scanner.',
    ],
  },
  trans: {
    essencial: [
      'Embreagem: disco, platô, volante e rolamento. Patina = rotação sobe sem velocidade; não desacopla = marchas arranham.',
      'Sincronizador iguala as rotações antes do engate. Diferencial permite rotações diferentes nas curvas.',
      'Homocinética externa gasta estala em curva; rolamento de roda ronca.',
      'Automático: conversor de torque (bomba, turbina e estator), conjuntos planetários e ATF conferido na condição do fabricante.',
      'CVT: polias de diâmetro variável e fluido específico. DCT: uma embreagem para marchas pares, outra para ímpares.',
      'Automatizado: depois da troca de embreagem, fazer o aprendizado pelo scanner.',
    ],
    pegadinhas: [
      'GL-5 pode atacar sincronizadores em caixa que pede GL-4.',
      'Todas as marchas arranham, inclusive a ré: embreagem. Só uma: sincronizador.',
      'Modo de emergência: leia códigos e confira o ATF antes de abrir a caixa.',
    ],
  },
  hib: {
    essencial: [
      'MHEV só auxilia o motor (em geral 48 V); HEV anda no elétrico em trechos; PHEV carrega na tomada; BEV é só elétrico.',
      'Cabos laranja indicam alta tensão. Intervir exige treinamento, procedimento do fabricante e EPI.',
      'Sequência: desligar e afastar a chave, soltar o 12 V, retirar o plugue de serviço, aguardar, bloquear e comprovar ausência de tensão (instrumento CAT III 1000 V).',
      'Luva isolante classe 0 (até 1000 V em CA) com teste de ar antes do uso.',
      'Inversor converte CC e CA; conversor DC-DC carrega o 12 V; BMS cuida das células.',
      'Recarga: Tipo 2 em corrente alternada e CCS2 em corrente contínua são os comuns no Brasil.',
      'ADAS: câmera e radar pedem calibração após para-brisa, para-choque ou geometria.',
    ],
    pegadinhas: [
      'Em READY o motor a combustão pode ligar sozinho.',
      'Desligar só o 12 V não descarrega o sistema de alta tensão.',
      'Bateria de lítio danificada pode reacender horas depois: isole e resfrie com muita água.',
    ],
  },
  ssma: {
    essencial: [
      'NR-1 (riscos e PGR), NR-5 (CIPA), NR-6 (EPI com CA, sem custo para o trabalhador), NR-10 (eletricidade), NR-12 (máquinas), NR-17 (ergonomia), NR-35 (altura acima de 2 m).',
      'Hierarquia: eliminar, substituir, proteger coletivamente, organizar e só então EPI.',
      'Fogo: A sólidos; B líquidos inflamáveis; C elétrico energizado; D metais; K cozinha.',
      'Mapa de riscos: verde físico, vermelho químico, marrom biológico, amarelo ergonômico, azul acidentes.',
      'Óleo usado vai para rerrefino; baterias e pneus, para logística reversa; estopa e filtro contaminados são resíduo perigoso.',
      'Socorro: SAMU 192, Bombeiros 193. Choque: corte a energia antes de tocar. Olho com ácido: lavar muito.',
    ],
    pegadinhas: [
      'Água nunca em fogo elétrico nem em líquido inflamável.',
      'Macaco levanta, cavalete sustenta.',
      'Objeto cravado não se retira: imobilize e chame socorro.',
    ],
  },
  gestao: {
    essencial: [
      'PDCA: planejar, executar, verificar e agir. 5S: utilização, ordenação, limpeza, padronização e disciplina.',
      'Ishikawa organiza causas (6M); Pareto prioriza o que mais pesa; 5 porquês chega à causa raiz.',
      'Manutenção preventiva (por prazo), preditiva (por condição medida) e corretiva (após a falha).',
      'Código de Defesa do Consumidor: orçamento prévio aprovado; peças novas, originais ou com a especificação do fabricante, e outras só se o cliente autorizar; 90 dias para reclamar de serviço durável.',
      'Produtividade = horas vendidas ÷ horas disponíveis. Qualidade aparece no índice de retorno.',
      'ISO 9001 qualidade, ISO 14001 ambiente, ISO 45001 saúde e segurança.',
    ],
    pegadinhas: [
      'Eficácia é atingir o resultado; eficiência é gastar menos para isso.',
      'Orçamento vale 10 dias, salvo acordo em contrário.',
      'Garantia da oficina soma-se à garantia legal, não a substitui.',
    ],
  },
  insp: {
    essencial: [
      'Monobloco: zonas de deformação absorvem energia; a célula dos ocupantes deve permanecer íntegra.',
      'Aços de alta e ultra-alta resistência não se aquecem: substituir nos pontos de corte do fabricante.',
      'Repintura: desengraxar, lixar, primer, base e verniz. Catalisador com isocianato pede respirador adequado.',
      'Sinistro: pequena, média e grande monta. Grande monta não volta a circular.',
      'Inspeção: frenômetro (freio), regloscópio (farol), opacímetro (fumaça diesel), analisador de gases (Otto), decibelímetro (ruído).',
    ],
    pegadinhas: [
      'Dano oculto achado na desmontagem pede registro e complemento de orçamento antes de executar.',
      'Para-brisa colado só libera o carro depois do tempo de cura.',
      'Massa em camada grossa trinca e marca a pintura.',
    ],
  },
};
