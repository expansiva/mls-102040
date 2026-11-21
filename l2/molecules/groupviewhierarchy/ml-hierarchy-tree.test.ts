/// <mls fileReference="_102040_/l2/molecules/groupviewhierarchy/ml-hierarchy-tree.test.ts" enhancement="_blank"/>

import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

test('keeps Lit listeners and properties through collapse and node replacement', async (context) => {
 const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
 const playwrightPath = path.join(root, 'tools/browser/node_modules/playwright/index.mjs');
 if (!existsSync(playwrightPath)) {
  context.skip('Local Playwright is not installed');
  return;
 }
 const { chromium } = await import(pathToFileURL(playwrightPath).href);
 if (!existsSync(chromium.executablePath())) {
  context.skip('Local Chromium is not installed');
  return;
 }
 const result = await build({
  stdin: {
   contents: `
    import '/_102040_/l2/molecules/groupviewhierarchy/ml-hierarchy-tree.ts';
    import { html, render } from 'lit';
    window.mountTree = (label) => {
     window.changes = 0;
     render(html\`<groupviewhierarchy--ml-hierarchy-tree>
      <Node value="root" expanded data-class="fixture-class"><span>Root</span>
       <Node value="child"><button .value=\${label} @click=\${() => window.changes++}>Press</button></Node>
      </Node>
     </groupviewhierarchy--ml-hierarchy-tree>\`, document.body);
    };
   `,
   resolveDir: root,
   loader: 'ts',
  },
  bundle: true,
  write: false,
  format: 'iife',
  platform: 'browser',
  tsconfigRaw: { compilerOptions: { experimentalDecorators: true, useDefineForClassFields: false } },
  plugins: [{ name: 'project aliases', setup(plugin) {
   plugin.onResolve({ filter: /^\/_\d+_\// }, args => ({
    path: (() => {
     const file = path.join(root, `mls-${args.path.slice(2, 8)}`, args.path.slice(10));
     return existsSync(file) ? file : file.replace(/\.js$/, '.ts');
    })(),
   }));
  } }],
 });
 const browser = await chromium.launch();
 try {
  const page = await browser.newPage();
  await page.goto('about:blank');
  await page.addScriptTag({ content: result.outputFiles[0].text });
  await page.evaluate(() => (window as any).mountTree('first'));
  assert.equal(await page.locator('[role="treeitem"]').first().evaluate((el: Element) => el.classList.contains('fixture-class')), true);
  const button = page.getByRole('button', { name: 'Press' });
  await button.waitFor();
  assert.equal(await button.evaluate((el: Element) => (el as any).value), 'first');
  await button.click();
  assert.equal(await page.evaluate(() => (window as any).changes), 1);
  await page.getByText('Root').click();
  await page.getByText('Root').click();
  await button.click();
  assert.equal(await page.evaluate(() => (window as any).changes), 2);
  assert.equal(await button.evaluate((el: Element) => (el as any).value), 'first');
  await page.evaluate(() => (window as any).mountTree('second'));
  await button.waitFor();
  assert.equal(await button.evaluate((el: Element) => (el as any).value), 'second');
  await button.click();
  assert.equal(await page.evaluate(() => (window as any).changes), 1);
 } finally {
  await browser.close();
 }
});

