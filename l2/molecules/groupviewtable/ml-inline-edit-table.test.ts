/// <mls fileReference="_102040_/l2/molecules/groupviewtable/ml-inline-edit-table.test.ts" enhancement="_blank"/>

import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

test('save-status keeps the row and the draft open until loading then success', async (context) => {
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
        import '/_102040_/l2/molecules/groupviewtable/ml-inline-edit-table.ts';
        const head = '<TableHeader><TableRow><TableHead key="name">Nome</TableHead></TableRow></TableHeader>';
        const actions = '<RowActions><RowAction action="edit">Editar</RowAction><RowAction action="save">Salvar</RowAction><RowAction action="cancel">Cancelar</RowAction></RowActions>';
        const draftActions = '<RowActions><RowAction action="save">Salvar</RowAction><RowAction action="cancel">Cancelar</RowAction></RowActions>';
        window.mount = (html) => {
          const host = document.createElement('div');
          document.body.replaceChildren(host);
          const el = document.createElement('groupviewtable--ml-inline-edit-table');
          el.innerHTML = html;
          window.events = [];
          for (const name of ['newRecord', 'edit', 'save', 'cancel']) {
            el.addEventListener(name, (event) => window.events.push({ name, detail: event.detail }));
          }
          host.append(el);
          return true;
        };
        const row = (status) => '<TableRow key="a"' + (status ? ' save-status="' + status + '"' : '') + '><TableCell><input class="nome" value="Alpha"></TableCell>' + actions + '</TableRow>';
        const draft = (status) => '<NewRecordRow key="novo"' + (status ? ' save-status="' + status + '"' : '') + '><TableCell><input class="nome" value=""></TableCell>' + draftActions + '</NewRecordRow>';
        const footer = '<TableFooter><RowAction action="new">Novo</RowAction></TableFooter>';
        window.plain = head + '<TableBody>' + row('') + '</TableBody>' + footer + draft('');
        window.tracked = head + '<TableBody>' + row('success') + '</TableBody>' + footer + draft('idle');
        window.clickText = (text) => {
          const node = Array.from(document.querySelectorAll('[data-ml-table-control]')).find((el) => (el.textContent || '').includes(text) && !el.classList.contains('ml-row-action-hidden'));
          node?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
          return !!node;
        };
        window.setStatus = (key, value) => {
          const row = document.querySelector('[key="' + key + '"]');
          row?.setAttribute('save-status', value);
          return row?.getAttribute('save-status') || '';
        };
        window.activeRow = () => {
          const save = Array.from(document.querySelectorAll('[data-ml-table-control]')).find((el) => (el.textContent || '').includes('Salvar') && !el.classList.contains('ml-row-action-hidden'));
          return save?.closest('tr') || document.querySelector('tr.ml-table-draft-row');
        };
        window.fillNome = (value) => {
          const input = window.activeRow()?.querySelector('input.nome');
          if (input) input.value = value;
          return input ? input.value : '';
        };
        window.view = () => {
          const host = document.querySelector('groupviewtable--ml-inline-edit-table');
          const save = Array.from(host.querySelectorAll('[data-ml-table-control]')).find((el) => (el.textContent || '').includes('Salvar') && !el.classList.contains('ml-row-action-hidden'));
          const draft = host.querySelector('tr.ml-table-draft-row');
          const typed = window.activeRow()?.querySelector('input.nome');
          return {
            saveOpen: !!save,
            draft: !!draft,
            busy: host.querySelector('[aria-busy="true"]') !== null,
            saveDisabled: save ? save.getAttribute('aria-disabled') : '',
            value: typed ? typed.value : '',
            saves: window.events.filter((event) => event.name === 'save').length,
            events: window.events,
          };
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
    const show = async (name: string) => {
      await page.evaluate((key) => (window as any).mount((window as any)[key]), name);
      await page.waitForTimeout(50);
    };
    const click = async (text: string) => {
      const hit = await page.evaluate((label) => (window as any).clickText(label), text);
      assert.equal(hit, true, text);
      await page.waitForTimeout(50);
    };
    const status = async (key: string, value: string) => {
      await page.evaluate(([rowKey, next]) => (window as any).setStatus(rowKey, next), [key, value]);
      await page.waitForTimeout(50);
    };
    const see = () => page.evaluate(() => (window as any).view());

    await show('plain');
    await click('Editar');
    await page.evaluate(() => (window as any).fillNome('Plano'));
    await click('Salvar');
    let state = await see();
    assert.equal(state.saveOpen, false);
    assert.equal(state.saves, 1);

    await show('plain');
    await click('Novo');
    state = await see();
    assert.equal(state.draft, true);
    await click('Salvar');
    state = await see();
    assert.equal(state.draft, false);
    assert.equal(state.events.some((event: { name: string; detail: { isNew?: boolean } }) => event.name === 'save' && event.detail.isNew === true), true);

    await show('tracked');
    await click('Editar');
    await page.evaluate(() => (window as any).fillNome('Musculacao'));
    await click('Salvar');
    state = await see();
    assert.equal(state.saveOpen, true);
    assert.equal(state.value, 'Musculacao');
    await status('a', 'error');
    state = await see();
    assert.equal(state.saveOpen, true);
    assert.equal(state.value, 'Musculacao');
    await click('Salvar');
    await status('a', 'loading');
    state = await see();
    assert.equal(state.busy, true);
    assert.equal(state.saveDisabled, 'true');
    const savesAtLoading = state.saves;
    await page.evaluate(() => (window as any).clickText('Salvar'));
    await page.waitForTimeout(50);
    state = await see();
    assert.equal(state.saves, savesAtLoading);
    assert.equal(state.value, 'Musculacao');
    await status('a', 'success');
    state = await see();
    assert.equal(state.saveOpen, false);

    await show('tracked');
    await click('Editar');
    await page.evaluate(() => (window as any).fillNome('Pilates'));
    await click('Salvar');
    await status('a', 'loading');
    await status('a', 'error');
    state = await see();
    assert.equal(state.saveOpen, true);
    assert.equal(state.value, 'Pilates');
    await click('Cancelar');
    state = await see();
    assert.equal(state.saveOpen, false);
    assert.equal(state.events.some((event: { name: string }) => event.name === 'cancel'), true);

    await show('tracked');
    await click('Novo');
    await page.evaluate(() => (window as any).fillNome('Ana'));
    await click('Salvar');
    state = await see();
    assert.equal(state.draft, true);
    assert.equal(state.value, 'Ana');
    await status('novo', 'loading');
    await status('novo', 'success');
    state = await see();
    assert.equal(state.draft, false);

    await show('tracked');
    await click('Novo');
    await page.evaluate(() => (window as any).fillNome('Bia'));
    await click('Salvar');
    await status('novo', 'error');
    state = await see();
    assert.equal(state.draft, true);
    assert.equal(state.value, 'Bia');
    await click('Salvar');
    await status('novo', 'loading');
    await status('novo', 'success');
    state = await see();
    assert.equal(state.draft, false);

    await page.close();
  } finally {
    await browser.close();
  }
});

