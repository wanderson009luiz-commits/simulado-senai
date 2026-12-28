// O site estático: arquivos que a página pede existem, política de segurança e carimbo de versão.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ler = (rel) => fs.readFileSync(path.join(raiz, rel), 'utf8');
const existe = (rel) => fs.existsSync(path.join(raiz, rel.split('?')[0]));
const jsArquivos = fs.readdirSync(path.join(raiz, 'js')).map((n) => `js/${n}`);

test('index.html tem CSP restritiva e tudo o que ele pede existe', () => {
  const html = ler('index.html');
  assert.match(html, /Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'/);
  assert.ok(!/unsafe-inline|unsafe-eval|https?:\/\/(?!www\.w3\.org)/.test(html.replace(/<!--[\s\S]*?-->/g, '')), 'nada externo ou inseguro na página');
  for (const [, ref] of html.matchAll(/(?:href|src)="([^"#][^"]*)"/g)) assert.ok(existe(ref), `falta ${ref}`);
  assert.match(html, /lang="pt-BR"/);
});

test('nenhum estilo embutido (style="...") nem eval no JavaScript', () => {
  for (const arq of [...jsArquivos, 'index.html']) {
    const txt = ler(arq);
    assert.ok(!/\sstyle="/.test(txt), `${arq} tem style="`);
    assert.ok(!/\beval\(|new Function\(/.test(txt), `${arq} usa eval`);
  }
});

test('todo import aponta para arquivo existente e leva o carimbo ?v=dev', () => {
  for (const arq of jsArquivos) {
    const txt = ler(arq);
    for (const [, ref] of txt.matchAll(/from '([^']+)'/g)) {
      assert.match(ref, /\?v=dev$/, `${arq}: import sem carimbo ${ref}`);
      assert.ok(existe(path.posix.join('js', ref)), `${arq}: falta ${ref}`);
    }
  }
});

test('versão "dev" marcada nos lugares que a publicação substitui', () => {
  assert.match(ler('js/app.js'), /const VERSAO = 'dev';/);
  assert.match(ler('sw.js'), /const VERSAO = 'dev';/);
});

test('manifesto válido e ícones existentes', () => {
  const m = JSON.parse(ler('manifest.webmanifest'));
  assert.equal(m.lang, 'pt-BR');
  for (const i of m.icons) assert.ok(existe(i.src), `falta ${i.src}`);
});

test('fontes do CSS existem no próprio site', () => {
  const css = ler('css/fontes.css');
  const urls = [...css.matchAll(/url\('\.\.\/([^']+)'\)/g)].map((m) => m[1]);
  assert.ok(urls.length >= 6);
  for (const u of urls) assert.ok(existe(u), `falta ${u}`);
});

test('a publicação só sai depois dos testes e carimba a versão', () => {
  const wf = ler('.github/workflows/pages.yml');
  assert.match(wf, /needs: testes/);
  assert.match(wf, /npm test/);
  assert.match(wf, /npm run test:e2e/);
  assert.match(wf, /s\/\?v=dev\/\?v=\$V\/g/);
  assert.match(wf, /const VERSAO = '\$V';/);
});

test('o app guarda para uso sem internet todos os arquivos que ele importa', () => {
  const sw = ler('sw.js');
  const lista = [...sw.match(/const ARQUIVOS = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  for (const u of lista) if (u !== './') assert.ok(existe(u), `sw.js lista arquivo que não existe: ${u}`);
  const dados = fs.readdirSync(path.join(raiz, 'data')).map((n) => `data/${n}`);
  for (const arq of [...jsArquivos, ...dados]) assert.ok(lista.includes(`./${arq}?v=dev`), `falta no sw.js: ${arq}`);
  for (const nome of fs.readdirSync(path.join(raiz, 'fonts')).filter((n) => n.endsWith('.woff2'))) assert.ok(lista.includes(`./fonts/${nome}`), `falta a fonte ${nome}`);
});

test('ao atualizar, o service worker só apaga as cópias antigas deste app', async () => {
  const guardados = new Set(['torque-antigo', 'torque-dev', 'outro-app-v1', 'cache-do-vizinho']);
  const ouvintes = {};
  vm.runInNewContext(ler('sw.js'), {
    self: { addEventListener: (tipo, f) => { ouvintes[tipo] = f; }, skipWaiting() {}, clients: { claim: async () => {} }, location: { origin: 'https://exemplo.test' } },
    caches: { keys: async () => [...guardados], delete: async (k) => guardados.delete(k) },
  });
  let espera;
  ouvintes.activate({ waitUntil: (p) => { espera = p; } });
  await espera;
  assert.deepEqual([...guardados].sort(), ['cache-do-vizinho', 'outro-app-v1', 'torque-dev']);
});
