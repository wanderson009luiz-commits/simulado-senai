// Gera os PNG do ícone (192, 512 e o da tela inicial do iPhone) a partir de icon.svg.
// Uso: node scripts/gerar-icones.mjs
import { chromium } from 'playwright-core';
import { readFileSync, writeFileSync } from 'node:fs';
import { acharChromium } from './chromium.mjs';

const raiz = new URL('../', import.meta.url);
const svg = readFileSync(new URL('icon.svg', raiz), 'utf8');
const alvos = [['icon-192.png', 192], ['icon-512.png', 512], ['apple-touch-icon.png', 180]];

const navegador = await chromium.launch({ executablePath: acharChromium() });
try {
  for (const [arquivo, tamanho] of alvos) {
    const pagina = await navegador.newPage({ viewport: { width: tamanho, height: tamanho }, deviceScaleFactor: 1 });
    await pagina.setContent(`<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#18202C}svg{display:block;width:${tamanho}px;height:${tamanho}px}</style>${svg}`);
    writeFileSync(new URL(arquivo, raiz), await pagina.screenshot({ type: 'png', clip: { x: 0, y: 0, width: tamanho, height: tamanho } }));
    await pagina.close();
    console.log(`${arquivo} ${tamanho}x${tamanho}`);
  }
} finally {
  await navegador.close();
}
