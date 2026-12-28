// Teste de ponta a ponta no navegador (Playwright): celular 390 px, 320 px e desktop.
// Uso: node tests/e2e/run.mjs [pasta-de-prints]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { acharChromium } from '../../scripts/chromium.mjs';
import { criarServidor } from '../../scripts/servir.mjs';
import { PRATICA } from '../../data/pratica.js';
import CASOS from '../../data/oficina.js';
import { BANCO } from '../../js/banco.js?v=dev';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const pastaPrints = path.resolve(process.argv[2] || path.join(aqui, 'prints'));
fs.mkdirSync(pastaPrints, { recursive: true });

const servidor = criarServidor();
await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${servidor.address().port}/`;
const navegador = await chromium.launch({ executablePath: acharChromium() });
const CEL = { width: 390, height: 844 };
const MINI = { width: 320, height: 640 };
const DESK = { width: 1366, height: 900 };

let passou = 0;
let falhas = 0;
function check(cond, msg) {
  if (cond) { passou++; console.log('  ✓', msg); } else { falhas++; console.log('  ✗', msg); }
}

async function novaPagina(viewport) {
  const contexto = await navegador.newContext({ viewport, locale: 'pt-BR', acceptDownloads: true });
  const pagina = await contexto.newPage();
  const problemas = [];
  pagina.on('console', (m) => { if (m.type() === 'error') problemas.push(`console: ${m.text()}`); });
  pagina.on('pageerror', (e) => problemas.push(`erro: ${e.message}`));
  // ERR_ABORTED é o navegador cancelando um download porque o próprio teste recarregou ou trocou
  // a página. Arquivo que falta chega como resposta 404 e é pego logo abaixo.
  pagina.on('requestfailed', (r) => {
    const motivo = r.failure()?.errorText;
    if (motivo !== 'net::ERR_ABORTED') problemas.push(`falhou (${motivo}): ${r.url()}`);
  });
  pagina.on('response', (r) => { if (r.status() >= 400) problemas.push(`${r.status()}: ${r.url()}`); });
  pagina.on('dialog', (d) => d.accept());
  return { contexto, pagina, problemas };
}

async function semRolagemLateral(pagina) {
  return pagina.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
}

async function print(pagina, nome) {
  await pagina.screenshot({ path: path.join(pastaPrints, `${nome}.png`), fullPage: true });
}

async function ir(pagina, rota) {
  await pagina.goto(`${base}${rota}`);
  await pagina.waitForSelector('main h1, main .questao, main .resultado', { timeout: 10000 });
}

// Lê a medida desenhada no paquímetro/micrômetro pela geometria do SVG (como uma pessoa leria).
async function lerFigura(pagina) {
  return pagina.evaluate(() => {
    const svg = document.querySelector('.fig');
    const num = (el, a) => Number(el.getAttribute(a));
    if (svg.classList.contains('fig-paq')) {
      const rotulo = [...svg.querySelectorAll('text.fig-num:not(.fig-num-p)')][0];
      const inicio = Number(rotulo.textContent) * 10 - num(rotulo, 'x') / 20;
      const zero = [...svg.querySelectorAll('line.fig-traco')].find((l) => num(l, 'y1') === 96);
      return Math.round((inicio + num(zero, 'x1') / 20) * 1000) / 1000;
    }
    const rotulo = [...svg.querySelectorAll('text.fig-num')].find((t) => num(t, 'y') < 130);
    const inicio = Number(rotulo.textContent) - (num(rotulo, 'x') - 30) / 36;
    const borda = num(svg.querySelector('.fig-tambor'), 'x');
    return Math.round((inicio + (borda - 30) / 36) * 100) / 100;
  });
}

try {
  console.log('Início em 3 tamanhos de tela');
  for (const [nome, vp] of [['celular', CEL], ['320', MINI], ['desktop', DESK]]) {
    const { contexto, pagina, problemas } = await novaPagina(vp);
    await ir(pagina, '');
    check((await pagina.textContent('h1')).includes('Manutenção Automotiva'), `${nome}: título da tela inicial`);
    check(await semRolagemLateral(pagina), `${nome}: sem rolagem para os lados`);
    const folga = await pagina.evaluate(() => parseFloat(getComputedStyle(document.querySelector('main')).paddingBottom) >= document.querySelector('.nav').offsetHeight);
    check(folga, `${nome}: menu de baixo não cobre o conteúdo`);
    await print(pagina, `01-inicio-${nome}`);
    check(problemas.length === 0, `${nome}: console e rede limpos ${problemas.join(' | ')}`);
    await contexto.close();
  }

  console.log('Simulado completo no celular');
  {
    const { contexto, pagina, problemas } = await novaPagina(CEL);
    await ir(pagina, '#/simulados');
    await pagina.click('[data-tipo="geral"]');
    await pagina.waitForSelector('.questao');
    check(/^\d{1,2}:\d{2}(:\d{2})?$/.test((await pagina.textContent('#relogio')).trim()), 'relógio aparece');
    await print(pagina, '02-prova-celular');
    await pagina.click('[data-acao="marcar"]');
    check((await pagina.textContent('[data-acao="marcar"]')).includes('Marcada'), 'marcar questão');
    for (let i = 0; i < 3; i++) {
      await pagina.click('.alt[data-i="0"]');
      await pagina.click('[data-acao="proxima"]');
    }
    await pagina.reload();
    await pagina.waitForSelector('.questao');
    check((await pagina.textContent('.prova-topo')).includes('3/20 respondidas'), 'recarregar não perde as respostas');
    for (let i = 3; i < 20; i++) {
      await pagina.click('.alt[data-i="1"]');
      if (i < 19) await pagina.click('[data-acao="proxima"]');
    }
    await pagina.click('.acoes [data-acao="entregar"]');
    await pagina.waitForSelector('.resultado .selo');
    const hist = await pagina.evaluate(() => JSON.parse(localStorage.getItem('torque-senai.v1')).historico.length);
    check(hist === 1, 'resultado guardado no histórico');
    check((await pagina.locator('.areas li').count()) > 0, 'nota por área');
    check((await pagina.locator('.rev').count()) === 20, 'correção comentada das 20 questões');
    await pagina.locator('.rev').first().click();
    await print(pagina, '03-resultado-celular');
    await ir(pagina, '');
    check(!(await pagina.textContent('.numeros')).includes('—'), 'início mostra a nota do último simulado');
    check(problemas.length === 0, `simulado: console e rede limpos ${problemas.join(' | ')}`);
    await contexto.close();
  }

  console.log('Treino com explicação, bancada, prática, cartões e desempenho');
  {
    const { contexto, pagina, problemas } = await novaPagina(CEL);
    await ir(pagina, '#/treino');
    await pagina.check('input[name="area"][value="motor"]');
    await pagina.click('#form-treino button[type="submit"]');
    await pagina.waitForSelector('.questao');
    await pagina.click('.alt[data-i="0"]');
    check(await pagina.isVisible('.explica'), 'treino mostra a explicação na hora');
    await print(pagina, '04-treino-explicacao-celular');
    await pagina.click('[data-acao="estudo-proxima"]');
    check((await pagina.textContent('.q-topo')).includes('2 de 10'), 'treino avança para a próxima');

    await ir(pagina, '#/paquimetro');
    await pagina.click('[data-acao="res"][data-r="0.02"]');
    const paq = await lerFigura(pagina);
    await pagina.fill('#campo-leitura', String(paq.toFixed(2)).replace('.', ','));
    await pagina.click('#form-leitura button[type="submit"]');
    check((await pagina.textContent('.explica')).includes('Certa!'), `paquímetro 0,02: leitura ${paq} aceita`);
    check((await pagina.locator('.fig-destaque').count()) === 1, 'paquímetro mostra o traço que coincide');
    await print(pagina, '05-paquimetro-celular');
    await pagina.click('[data-acao="nova-leitura"]');
    await pagina.fill('#campo-leitura', '0,01');
    await pagina.click('#form-leitura button[type="submit"]');
    check((await pagina.textContent('.explica')).includes('Não foi dessa vez'), 'leitura errada é apontada');

    await ir(pagina, '#/micrometro');
    const mic = await lerFigura(pagina);
    await pagina.fill('#campo-leitura', mic.toFixed(2).replace('.', ','));
    await pagina.click('#form-leitura button[type="submit"]');
    check((await pagina.textContent('.explica')).includes('Certa!'), `micrômetro: leitura ${mic} aceita`);
    await print(pagina, '06-micrometro-celular');

    await ir(pagina, '#/bancada');
    await pagina.click('#form-calc button[type="submit"]');
    await pagina.waitForSelector('.questao');
    await pagina.click('.alt[data-i="2"]');
    await pagina.click('[data-acao="estudo-proxima"]');
    check((await pagina.locator('.questao').count()) === 1, 'cálculos geram a próxima questão');

    const rot = PRATICA.find((p) => p.id === 'sincronismo');
    await ir(pagina, '#/pratica/sincronismo');
    await pagina.click('[data-acao="seq-iniciar"]');
    await pagina.click(`[data-acao="seq-passo"][data-i="${rot.passos.length - 1}"]`);
    check((await pagina.textContent('.jogo .nota')).includes('Erros: 1'), 'sequência: passo fora de ordem conta erro');
    for (let i = 0; i < rot.passos.length; i++) await pagina.click(`[data-acao="seq-passo"][data-i="${i}"]`);
    check((await pagina.textContent('.jogo')).includes('Sequência completa'), 'sequência da prova prática completa');
    await print(pagina, '07-pratica-celular');

    await ir(pagina, '#/cartoes/din');
    await pagina.click('[data-acao="virar"]');
    check(await pagina.isVisible('.verso'), 'cartão vira');
    await pagina.click('[data-acao="sabia"]');
    check((await pagina.textContent('h1')).includes('2/'), 'próximo cartão');

    await ir(pagina, '#/desempenho');
    check((await pagina.locator('.areas li').count()) === 17, 'desempenho lista as 17 áreas');
    const [download] = await Promise.all([pagina.waitForEvent('download'), pagina.click('[data-acao="exportar"]')]);
    check(download.suggestedFilename().startsWith('torque-senai-progresso-'), 'baixa a cópia de segurança');
    const arquivo = path.join(pastaPrints, 'copia.json');
    await download.saveAs(arquivo);
    await pagina.setInputFiles('#arquivo-importar', arquivo);
    await pagina.waitForSelector('#aviso:not([hidden])');
    check((await pagina.textContent('#aviso')).includes('restaurada'), 'restaura a cópia de segurança');
    await print(pagina, '08-desempenho-celular');
    check(problemas.length === 0, `telas: console e rede limpos ${problemas.join(' | ')}`);
    await contexto.close();
  }

  console.log('Plano do dia, revisão, resumos e teclado');
  {
    const { contexto, pagina, problemas } = await novaPagina(CEL);
    await ir(pagina, '');
    check((await pagina.textContent('.hoje')).includes('de 20 questões'), 'início mostra a meta do dia');
    const d = new Date(Date.now() + 10 * 86400000);
    const data = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    await pagina.fill('#data-prova', data);
    await pagina.waitForFunction(() => document.querySelector('.hoje').textContent.includes('para a prova'));
    check((await pagina.textContent('.hoje')).includes('Faltam 10 dias'), 'data da prova vira contagem de dias');

    // Uma questão vista há tempo aparece na revisão do dia.
    await pagina.evaluate((id) => {
      const e = JSON.parse(localStorage.getItem('torque-senai.v1'));
      e.progresso[id] = { v: 1, a: 0, ok: false, t: 1, cx: 0, d: 1 };
      localStorage.setItem('torque-senai.v1', JSON.stringify(e));
    }, BANCO[0].id);
    await pagina.reload();
    await pagina.waitForSelector('[data-acao="revisao-dia"]');
    check((await pagina.textContent('[data-acao="revisao-dia"]')).includes('(1)'), 'revisão do dia conta a questão atrasada');
    await print(pagina, '11-hoje-celular');
    await pagina.click('[data-acao="revisao-dia"]');
    await pagina.waitForSelector('.questao');
    check((await pagina.textContent('.q-pergunta')) === BANCO[0].p, 'revisão abre a questão certa');

    await ir(pagina, '#/resumo');
    check((await pagina.locator('.lista .item').count()) === 17, 'há resumo para as 17 áreas');
    await pagina.click('.lista a[href="#/resumo/elet"]');
    await pagina.waitForSelector('.pegadinha');
    await print(pagina, '12-resumo-celular');
    await pagina.click('[data-acao="treinar-area"]');
    await pagina.waitForSelector('.questao');
    check((await pagina.textContent('.q-topo')).includes('1 de 10'), 'o resumo leva a 10 questões da área');
    await pagina.keyboard.press('b');
    check(await pagina.isVisible('.explica'), 'tecla B responde');
    await pagina.keyboard.press('ArrowRight');
    check((await pagina.textContent('.q-topo')).includes('2 de 10'), 'seta avança');
    await ir(pagina, '');
    check(/1 de \d+ questões · 1 dia seguido/.test((await pagina.textContent('.hoje')).replace(/\s+/g, ' ')), 'resposta conta no dia e na sequência');
    check(problemas.length === 0, `plano e resumos: console e rede limpos ${problemas.join(' | ')}`);
    await contexto.close();
  }

  console.log('Simulado por unidade, boletim, impressão e treino dos erros');
  {
    const { contexto, pagina, problemas } = await novaPagina(CEL);
    await ir(pagina, '#/simulados');
    await pagina.click('[data-tipo="uc1"]');
    await pagina.waitForSelector('.questao');
    await pagina.keyboard.press('m');
    check((await pagina.textContent('[data-acao="marcar"]')).includes('Marcada'), 'tecla M marca');
    await pagina.keyboard.press('c');
    check((await pagina.locator('.alt[data-i="2"].marcada').count()) === 1, 'tecla C responde na prova');
    await pagina.waitForTimeout(1200);
    await pagina.keyboard.press('ArrowRight');
    check((await pagina.textContent('.q-topo')).includes('Questão 2 de'), 'seta vai à próxima questão');
    await pagina.keyboard.press('a');
    await pagina.locator('details.mapa summary').click();
    await pagina.click('details.mapa [data-acao="entregar"]');
    await pagina.waitForSelector('.resultado .selo');
    const texto = await pagina.textContent('main');
    check(texto.includes('Por unidade'), 'boletim mostra a nota por unidade');
    check(texto.includes('O que estudar agora'), 'boletim diz o que estudar');
    check(texto.includes('Seu tempo'), 'boletim mostra o tempo por questão');
    const h = await pagina.evaluate(() => JSON.parse(localStorage.getItem('torque-senai.v1')).historico[0]);
    check(h.tempos[0] >= 1 && h.porUnidade.length > 0, 'tempo e unidades guardados');
    await pagina.locator('.rev').first().click();
    await print(pagina, '13-boletim-celular');
    await pagina.emulateMedia({ media: 'print' });
    check(await pagina.isHidden('.nav') && await pagina.isHidden('.revisao'), 'impressão leva só o boletim');
    await print(pagina, '14-boletim-impresso');
    await pagina.emulateMedia({ media: 'screen' });
    await pagina.click('[data-acao="treinar-erradas"]');
    await pagina.waitForSelector('.placar');
    check((await pagina.textContent('h1')).includes('errei'), 'treina só o que errou');
    await pagina.click('.alt[data-i="0"]');
    // Questões geradas na hora não têm comentário por alternativa; as do banco precisam conferir uma a uma.
    const estudo = await pagina.evaluate(() => JSON.parse(localStorage.getItem('torque-senai.v1')).estudo.questoes);
    const doBanco = estudo.map((q) => [q, BANCO.find((b) => b.id === q.id && b.p === q.pergunta)]).filter(([, b]) => b);
    const conferido = doBanco.length > 0 && doBanco.every(([q, b]) => q.alternativas.every((alt, i) => {
      const certa = b.fix ? b.k ?? 0 : 0;
      const k = b.o.indexOf(alt);
      return i === q.correta ? k === certa && q.comentarios[i] === '' : q.comentarios[i] === (b.w?.[k > certa ? k - 1 : k] ?? '');
    }));
    check(conferido, 'no treino dos erros cada comentário fica na sua alternativa');
    check(problemas.length === 0, `boletim: console e rede limpos ${problemas.join(' | ')}`);
    await contexto.close();
  }

  console.log('Oficina virtual: atendimento aprovado e reprovado por segurança');
  {
    const caso = CASOS.find((c) => c.id === 'of-alternador');
    const chaves = caso.testes.filter((t) => t.tipo === 'chave');
    const risco = caso.testes.find((t) => t.tipo === 'risco');
    const { contexto, pagina, problemas } = await novaPagina(CEL);
    await ir(pagina, '#/oficina');
    check((await pagina.locator('.lista .item').count()) === CASOS.length, `lista os ${CASOS.length} casos`);
    await pagina.click('a[href="#/oficina/of-alternador"]');
    await pagina.waitForSelector('[data-acao="of-seg"]');
    await pagina.click('[data-acao="of-seg"][data-i="0"]');
    for (const t of chaves) await pagina.click(`[data-acao="of-teste"][data-t="${t.id}"]`);
    check((await pagina.locator('.achado').count()) === chaves.length, 'cada verificação mostra o que se achou');
    check((await pagina.locator('.achado .fig').count()) === 1, 'o teste de ripple mostra a forma de onda');
    await pagina.reload();
    await pagina.waitForSelector('[data-acao="of-concluir"]');
    check((await pagina.locator('.achado').count()) === chaves.length, 'recarregar não perde o atendimento');
    await pagina.click('[data-acao="of-concluir"]');
    await pagina.click('[data-acao="of-diag"][data-i="0"]');
    await pagina.click('[data-acao="of-cons"][data-i="0"]');
    check((await pagina.textContent('.resultado')).includes('APROVADO'), 'caminho certo aprova');
    check((await pagina.textContent('.resultado')).includes('Nota 100'), 'caminho essencial vale 100');
    check(await semRolagemLateral(pagina), 'relatório do caso sem rolagem para os lados');
    await print(pagina, '15-oficina-aprovado-celular');
    await ir(pagina, '#/oficina');
    check((await pagina.textContent('a[href="#/oficina/of-alternador"]')).includes('aprovado (100)'), 'a lista guarda a melhor nota');
    await print(pagina, '17-oficina-lista-celular');

    await ir(pagina, '#/oficina/of-alternador');
    await pagina.click('[data-acao="of-novo"]');
    await pagina.click('[data-acao="of-seg"][data-i="0"]');
    await pagina.click(`[data-acao="of-teste"][data-t="${risco.id}"]`);
    for (const t of chaves) await pagina.click(`[data-acao="of-teste"][data-t="${t.id}"]`);
    await pagina.click('[data-acao="of-concluir"]');
    await pagina.click('[data-acao="of-diag"][data-i="0"]');
    await pagina.click('[data-acao="of-cons"][data-i="0"]');
    check((await pagina.textContent('.resultado')).includes('REFAZER'), 'ação de risco reprova');
    check((await pagina.textContent('main')).includes('Erros de segurança'), 'o relatório aponta o erro de segurança');
    check((await pagina.locator('.achado-risco .selo-rev').count()) === 1, 'a ação de risco aparece marcada, não só pela cor');
    await print(pagina, '16-oficina-reprovado-celular');
    await ir(pagina, '#/oficina');
    check((await pagina.textContent('a[href="#/oficina/of-alternador"]')).includes('aprovado (100)'), 'tentativa pior não apaga a aprovação');
    check(problemas.length === 0, `oficina: console e rede limpos ${problemas.join(' | ')}`);
    await contexto.close();
  }

  console.log('Sem internet depois da primeira visita');
  {
    const outro = criarServidor();
    await new Promise((ok) => outro.listen(0, '127.0.0.1', ok));
    const local = `http://127.0.0.1:${outro.address().port}/`;
    const { contexto, pagina } = await novaPagina(CEL);
    await pagina.goto(local);
    await pagina.waitForSelector('main h1');
    // No site publicado (https) o próprio app registra; aqui o teste registra.
    await pagina.evaluate(async () => {
      await navigator.serviceWorker.register('./sw.js?v=dev');
      await navigator.serviceWorker.ready;
    });
    await pagina.waitForFunction(async () => !!navigator.serviceWorker.controller && (await (await caches.open('torque-dev')).keys()).length >= 40);
    outro.closeAllConnections();
    await new Promise((ok) => outro.close(ok));
    await pagina.reload();
    await pagina.waitForSelector('main h1');
    check((await pagina.textContent('h1')).includes('Manutenção Automotiva'), 'abre sem servidor');
    await pagina.goto(`${local}#/oficina/of-fuga`);
    await pagina.waitForSelector('[data-acao="of-seg"]');
    check(true, 'oficina funciona sem servidor');
    await contexto.close();
  }

  console.log('320 px e desktop sem rolagem lateral nas telas principais');
  for (const [nome, vp] of [['320', MINI], ['desktop', DESK]]) {
    const { contexto, pagina, problemas } = await novaPagina(vp);
    for (const rota of ['#/simulados', '#/oficina', '#/oficina/of-alternador', '#/resumo', '#/resumo/elet', '#/treino', '#/paquimetro', '#/micrometro', '#/pratica/freios', '#/cartoes/obd', '#/desempenho', '#/info']) {
      await ir(pagina, rota);
      check(await semRolagemLateral(pagina), `${nome} ${rota}: sem rolagem para os lados`);
    }
    await ir(pagina, '#/simulados');
    await pagina.click('[data-tipo="rapido"]');
    await pagina.waitForSelector('.questao');
    check(await semRolagemLateral(pagina), `${nome} prova: sem rolagem para os lados`);
    await print(pagina, `09-prova-${nome}`);
    await ir(pagina, '#/info');
    await print(pagina, `10-info-${nome}`);
    check(problemas.length === 0, `${nome}: console e rede limpos ${problemas.join(' | ')}`);
    await contexto.close();
  }
} catch (erro) {
  falhas++;
  console.log('  ✗ erro inesperado:', erro.message);
} finally {
  await navegador.close();
  servidor.close();
}

console.log(`\n${passou} ok, ${falhas} falha(s). Prints em ${pastaPrints}`);
process.exit(falhas ? 1 : 0);
