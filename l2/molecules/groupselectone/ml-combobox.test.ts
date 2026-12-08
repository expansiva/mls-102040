/// <mls fileReference="_102040_/l2/molecules/groupselectone/ml-combobox.test.ts" enhancement="_blank"/>

import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

test('the input stays while loading, the skeleton is the first load, and a click is ignored', async (context) => {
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
        import '/_102040_/l2/molecules/groupselectone/ml-combobox.ts';
        import { comboboxShowsLoadingSkeleton } from '/_102040_/l2/molecules/groupselectone/ml-combobox.ts';
        window.showsSkeleton = comboboxShowsLoadingSkeleton;
        window.mountCombo = () => {
          const host = document.createElement('div');
          document.body.replaceChildren(host);
          const el = document.createElement('groupselectone--ml-combobox');
          el.innerHTML = '<Item value="pro">Produto</Item><Item value="srv">Servico</Item>';
          host.append(el);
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
    const page = await browser.newPage();
    await page.goto('about:blank');
    await page.addScriptTag({ content: result.outputFiles[0].text });
    const decision = await page.evaluate(() => ({
      first: (window as any).showsSkeleton(true, '', false),
      typed: (window as any).showsSkeleton(true, 'pro', false),
      focused: (window as any).showsSkeleton(true, '', true),
      idle: (window as any).showsSkeleton(false, '', false),
    }));
    assert.deepEqual(decision, { first: true, typed: false, focused: false, idle: false });
    await page.evaluate(() => (window as any).mountCombo());
    const input = page.locator('input[role="combobox"]');
    await input.waitFor();
    await input.focus();
    await input.fill('pro');
    await page.evaluate(() => { (window as any).kept = document.querySelector('input[role="combobox"]'); });
    await page.evaluate(() => {
      const el = document.querySelector('groupselectone--ml-combobox') as any;
      el.loading = true;
      el.requestUpdate();
    });
    await page.waitForTimeout(50);
    const focused = await page.evaluate(() => {
      const input = document.querySelector('input[role="combobox"]') as HTMLInputElement | null;
      return {
        same: input === (window as any).kept,
        disabled: input?.disabled ?? null,
        text: input?.value ?? null,
        skeleton: document.querySelector('.animate-pulse') !== null,
      };
    });
    assert.equal(focused.same, true);
    assert.equal(focused.disabled, false);
    assert.equal(focused.text, 'pro');
    assert.equal(focused.skeleton, false);
    assert.equal(await page.locator('text=Loading...').count() + await page.locator('text=Carregando...').count() > 0, true);

    const clicked = await page.evaluate(() => {
      const el = document.querySelector('groupselectone--ml-combobox') as any;
      const before = el.value;
      el.selectItem({ value: 'srv', label: 'Servico', labelText: 'Servico', disabled: false, cls: '' });
      return { before, after: el.value, options: document.querySelectorAll('[role="option"]').length };
    });
    assert.equal(clicked.before, clicked.after);
    assert.equal(clicked.options, 0);

    await page.evaluate(() => (window as any).mountCombo());
    await page.evaluate(() => {
      const el = document.querySelector('groupselectone--ml-combobox') as any;
      el.loading = true;
      el.requestUpdate();
    });
    await page.waitForTimeout(50);
    const firstLoad = await page.evaluate(() => ({
      input: document.querySelector('input[role="combobox"]') !== null,
      skeleton: document.querySelector('.animate-pulse') !== null,
    }));
    assert.equal(firstLoad.input, false);
    assert.equal(firstLoad.skeleton, true);
    await page.close();
  } finally {
    await browser.close();
  }
});
