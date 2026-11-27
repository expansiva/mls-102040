/// <mls fileReference="_102040_/l2/molecules/groupviewcard/ml-card-content-live.test.ts" enhancement="_blank"/>

import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const CARDS = [
 'groupviewcard--ml-vertical-card',
 'groupviewcard--ml-profile-card',
 'groupviewcard--ml-view-card-horizontal',
 'groupviewcard--ml-view-card-media',
];

test('CardContent keeps Lit listeners and properties in every card of the group', async (context) => {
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
    import '/_102040_/l2/molecules/groupviewcard/ml-vertical-card.ts';
    import '/_102040_/l2/molecules/groupviewcard/ml-profile-card.ts';
    import '/_102040_/l2/molecules/groupviewcard/ml-view-card-horizontal.ts';
    import '/_102040_/l2/molecules/groupviewcard/ml-view-card-media.ts';
    window.mountCard = (tag, label) => {
     window.changes = 0;
     const host = document.createElement('div');
     host.id = 'host';
     document.body.replaceChildren(host);
     const el = document.createElement(tag);
     el.innerHTML = '<CardTitle>Title</CardTitle><CardContent><span class="inner-class">Body</span></CardContent>';
     host.append(el);
     const button = document.createElement('button');
     button.textContent = 'Press';
     button.value = label;
     button.addEventListener('click', () => window.changes++);
     el.querySelector('CardContent').append(button);
     return true;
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
     const candidates = [file, file.replace(/\.js$/, '.ts'), `${file}.ts`];
     return candidates.find((candidate) => existsSync(candidate)) ?? file;
    })(),
   }));
  } }],
 });
 const browser = await chromium.launch();
 try {
  for (const tag of CARDS) {
   const page = await browser.newPage();
   await page.goto('about:blank');
   await page.addScriptTag({ content: result.outputFiles[0].text });
   await page.evaluate(([t, label]: string[]) => (window as any).mountCard(t, label), [tag, 'first']);
   const button = page.getByRole('button', { name: 'Press' });
   await button.waitFor();
   assert.equal(await page.getByRole('button', { name: 'Press' }).count(), 1, `${tag}: one live control, no copy`);
   assert.equal(await button.evaluate((el: Element) => (el as any).value), 'first', tag);
   await button.click();
   assert.equal(await page.evaluate(() => (window as any).changes), 1, `${tag}: click reaches the consumer listener`);
   await page.evaluate((t: string) => {
    const el = document.querySelector(t) as any;
    el.selected = true;
    el.requestUpdate();
   }, tag);
   await page.waitForTimeout(100);
   assert.equal(await page.getByRole('button', { name: 'Press' }).count(), 1, `${tag}: no duplicate after re-render`);
   await button.click();
   assert.equal(await page.evaluate(() => (window as any).changes), 2, `${tag}: listener survives re-render`);
   assert.equal(await page.locator('.inner-class').count(), 1, `${tag}: static content kept once`);
   await page.close();
  }
 } finally {
  await browser.close();
 }
});
