// Cartões de memória: frente (f) e verso (v).
export const BARALHOS = [
  {
    id: 'din', nome: 'Bornes DIN 72552', cartoes: [
      { f: '15', v: 'Positivo pós-chave (ignição ligada)' }, { f: '30', v: 'Positivo direto da bateria' }, { f: '31', v: 'Massa (negativo)' },
      { f: '50', v: 'Comando do motor de partida' }, { f: '85 e 86', v: 'Bobina do relé' }, { f: '87', v: 'Contato normalmente aberto do relé' },
      { f: '87a', v: 'Contato normalmente fechado do relé' }, { f: '30 (no relé)', v: 'Entrada comum de potência do relé' }, { f: '49 / 49a', v: 'Entrada / saída do relé do pisca' },
      { f: '54', v: 'Luz de freio' }, { f: '56', v: 'Farol (56a = alto; 56b = baixo)' }, { f: '58', v: 'Lanternas e luz de placa' },
      { f: '61', v: 'Luz de controle do alternador (carga)' }, { f: '75', v: 'Acessórios (rádio, tomada)' }, { f: 'D+', v: 'Saída do alternador para a luz de carga/excitação' },
    ],
  },
  {
    id: 'sensores', nome: 'Sensores e atuadores', cartoes: [
      { f: 'MAP', v: 'Pressão absoluta do coletor (vácuo baixo = sinal alto)' }, { f: 'MAF / HFM', v: 'Massa de ar admitida (filme aquecido)' }, { f: 'IAT', v: 'Temperatura do ar admitido (NTC)' },
      { f: 'ECT', v: 'Temperatura do líquido de arrefecimento (NTC)' }, { f: 'TPS', v: 'Posição da borboleta (potenciômetro, 2 pistas no eletrônico)' }, { f: 'APP', v: 'Posição do pedal do acelerador (2 pistas)' },
      { f: 'CKP', v: 'Rotação e posição do virabrequim (indutivo ou Hall)' }, { f: 'CMP', v: 'Fase/posição do comando de válvulas' }, { f: 'KS', v: 'Sensor de detonação (piezoelétrico)' },
      { f: 'HO2S / sonda lambda', v: 'Oxigênio no escape: 0,1–0,9 V (banda estreita)' }, { f: 'VSS', v: 'Velocidade do veículo' }, { f: 'OCV', v: 'Válvula de óleo do variador de fase (VVT)' },
      { f: 'Canister / EVAP', v: 'Vapores do tanque, dosados pela válvula de purga' }, { f: 'EGR', v: 'Recircula gás de escape: menos NOx' }, { f: 'ECU / ECM / PCM', v: 'Central de gerenciamento do motor (PCM inclui transmissão)' },
      { f: 'MIL', v: 'Luz de anomalia do motor (fixa: falha; piscando: falha de combustão grave)' },
    ],
  },
  {
    id: 'sistemas', nome: 'Sistemas e siglas', cartoes: [
      { f: 'ABS', v: 'Antitravamento das rodas na frenagem' }, { f: 'EBD', v: 'Distribuição eletrônica da frenagem entre eixos' }, { f: 'ESP / ESC', v: 'Controle de estabilidade (guinada, ângulo de direção, aceleração lateral)' },
      { f: 'TCS / ASR', v: 'Controle de tração' }, { f: 'BAS', v: 'Assistência de frenagem de emergência' }, { f: 'HSA', v: 'Assistente de partida em rampa' },
      { f: 'EPB', v: 'Freio de estacionamento eletrônico' }, { f: 'EPS', v: 'Direção com assistência elétrica' }, { f: 'SRS', v: 'Sistema de retenção suplementar (airbags e pré-tensionadores)' },
      { f: 'TPMS', v: 'Monitoramento da pressão dos pneus' }, { f: 'ACC', v: 'Piloto automático adaptativo (distância do carro da frente)' }, { f: 'LKA', v: 'Assistente de permanência em faixa' },
      { f: 'AEB', v: 'Frenagem autônoma de emergência' }, { f: 'DPF', v: 'Filtro de partículas do diesel (regeneração)' }, { f: 'SCR + ARLA 32', v: 'Redução catalítica de NOx com ureia (32,5%)' },
      { f: 'BMS', v: 'Gerenciamento da bateria de tração' }, { f: 'DC-DC', v: 'Conversor que carrega o 12 V no elétrico' }, { f: 'HEV / PHEV / BEV', v: 'Híbrido / híbrido plug-in / elétrico a bateria' },
    ],
  },
  {
    id: 'obd', nome: 'Códigos OBD', cartoes: [
      { f: 'P / B / C / U', v: 'Trem de força / carroceria / chassi / rede' }, { f: '2º dígito 0 ou 1', v: '0 = genérico (padrão); 1 = do fabricante' }, { f: 'P0300', v: 'Falha de combustão aleatória/múltipla' },
      { f: 'P0301 a P0304', v: 'Falha de combustão no cilindro 1 a 4' }, { f: 'P0171', v: 'Mistura pobre, banco 1' }, { f: 'P0172', v: 'Mistura rica, banco 1' },
      { f: 'P0420', v: 'Eficiência do catalisador abaixo do limite, banco 1' }, { f: 'P0128', v: 'Temperatura abaixo da regulagem do termostato' }, { f: 'P0335', v: 'Circuito do sensor de rotação (CKP)' },
      { f: 'P0340', v: 'Circuito do sensor de fase (CMP)' }, { f: 'P0117 / P0118', v: 'Sensor de temperatura do motor: sinal baixo / sinal alto' }, { f: 'P0107 / P0108', v: 'Sensor MAP: sinal baixo / sinal alto' },
      { f: 'P0135', v: 'Aquecedor da sonda lambda (banco 1, sensor 1)' }, { f: 'P0562', v: 'Tensão do sistema baixa' }, { f: 'U0100', v: 'Perda de comunicação com a central do motor' },
    ],
  },
  {
    id: 'nr', nome: 'Normas Regulamentadoras', cartoes: [
      { f: 'NR-1', v: 'Disposições gerais e gerenciamento de riscos (GRO/PGR)' }, { f: 'NR-5', v: 'CIPA: prevenção de acidentes e de assédio' }, { f: 'NR-6', v: 'EPI (com CA)' },
      { f: 'NR-7', v: 'PCMSO: saúde ocupacional e exames' }, { f: 'NR-9', v: 'Exposições a agentes físicos, químicos e biológicos' }, { f: 'NR-10', v: 'Segurança em eletricidade (curso básico de 40 h)' },
      { f: 'NR-12', v: 'Máquinas e equipamentos (elevadores, prensas)' }, { f: 'NR-15', v: 'Atividades e operações insalubres' }, { f: 'NR-17', v: 'Ergonomia' },
      { f: 'NR-20', v: 'Inflamáveis e combustíveis' }, { f: 'NR-23', v: 'Proteção contra incêndios' }, { f: 'NR-26', v: 'Sinalização de segurança (cores e rotulagem)' },
      { f: 'NR-35', v: 'Trabalho em altura' },
    ],
  },
  {
    id: 'unidades', nome: 'Unidades e conversões', cartoes: [
      { f: '1 polegada', v: '25,4 mm' }, { f: '1 kgf·m', v: '≈ 9,81 N·m' }, { f: '1 lbf·ft', v: '≈ 1,356 N·m' },
      { f: '1 bar', v: '≈ 14,5 psi = 100 kPa = 10 N/cm²' }, { f: '1 kgf/cm²', v: '≈ 0,981 bar ≈ 14,22 psi' }, { f: '1 cv', v: '≈ 735,5 W' },
      { f: '1 hp', v: '≈ 745,7 W' }, { f: '1 litro', v: '1.000 cm³' }, { f: 'Resolução do paquímetro', v: 'Menor divisão da escala fixa ÷ divisões do nônio' },
      { f: 'Resolução do micrômetro', v: 'Passo 0,5 mm ÷ 50 divisões = 0,01 mm' }, { f: 'Taxa de compressão', v: '(Vu + Vc) ÷ Vc' }, { f: 'Cilindrada', v: 'π × D² ÷ 4 × curso × nº de cilindros' },
      { f: 'Lei de Ohm', v: 'V = R × I' }, { f: 'Potência elétrica', v: 'P = V × I' },
    ],
  },
  {
    id: 'cores', nome: 'Cores, classes e resíduos', cartoes: [
      { f: 'Mapa de riscos: verde', v: 'Riscos físicos (ruído, calor, vibração)' }, { f: 'Mapa de riscos: vermelho', v: 'Riscos químicos (gases, fumos, poeiras)' }, { f: 'Mapa de riscos: marrom', v: 'Riscos biológicos' },
      { f: 'Mapa de riscos: amarelo', v: 'Riscos ergonômicos' }, { f: 'Mapa de riscos: azul', v: 'Riscos de acidentes (mecânicos)' }, { f: 'Incêndio classe A', v: 'Sólidos que deixam brasa (água)' },
      { f: 'Incêndio classe B', v: 'Líquidos inflamáveis (pó, CO2, espuma)' }, { f: 'Incêndio classe C', v: 'Equipamentos elétricos energizados (CO2, pó; nunca água)' }, { f: 'Incêndio classe D', v: 'Metais pirofóricos (pó especial)' },
      { f: 'Incêndio classe K', v: 'Óleos e gorduras de cozinha' }, { f: 'Cor vermelha', v: 'Combate a incêndio' }, { f: 'Cor amarela', v: 'Cuidado/atenção' },
      { f: 'Cor verde', v: 'Segurança e primeiros socorros' }, { f: 'Cor azul', v: 'Ação obrigatória (ex.: use EPI)' }, { f: 'Óleo usado (OLUC)', v: 'Coleta autorizada e rerrefino (CONAMA 362/2005)' },
      { f: 'Resíduo Classe I', v: 'Perigoso (filtros, estopas com óleo) — ABNT NBR 10004' },
    ],
  },
];
