/// <mls fileReference="_102040_/l2/molecules/groupviewtable/ml-inline-edit-table.test.ts" enhancement="_blank"/>

import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import less from 'less';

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

test('a narrow row is a card and the typed value stays when the width changes', async (context) => {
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
  const lessPath = path.join(path.dirname(fileURLToPath(import.meta.url)), 'ml-inline-edit-table.less');
  const css = (await less.render(readFileSync(lessPath, 'utf8'), { filename: lessPath })).css;
  const result = await build({
    stdin: {
      contents: `
        import '/_102040_/l2/molecules/groupviewtable/ml-inline-edit-table.ts';
        const head = '<TableHeader><TableRow><TableHead key="name">Nome</TableHead><TableHead key="price">Preco</TableHead></TableRow></TableHeader>';
        const actions = '<RowActions><RowAction action="edit">Editar</RowAction><RowAction action="save">Salvar</RowAction><RowAction action="cancel">Cancelar</RowAction></RowActions>';
        const draftActions = '<RowActions><RowAction action="save">Salvar</RowAction><RowAction action="cancel">Cancelar</RowAction></RowActions>';
        const row = '<TableRow key="a"><TableCell><input class="nome" value="Alpha"></TableCell><TableCell>Plano mensal da academia</TableCell>' + actions + '</TableRow>';
        const draft = '<NewRecordRow key="novo"><TableCell><input class="nome" value=""></TableCell><TableCell><input class="preco" value=""></TableCell>' + draftActions + '</NewRecordRow>';
        const footer = '<TableFooter><RowAction action="new">Novo</RowAction></TableFooter>';
        window.mount = () => {
          const host = document.createElement('div');
          document.body.replaceChildren(host);
          const el = document.createElement('groupviewtable--ml-inline-edit-table');
          el.innerHTML = head + '<TableBody>' + row + '</TableBody>' + footer + draft;
          host.append(el);
          return true;
        };
        window.clickText = (text) => {
          const node = Array.from(document.querySelectorAll('[data-ml-table-control]')).find((el) => (el.textContent || '').includes(text) && !el.classList.contains('ml-row-action-hidden'));
          node?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
          return !!node;
        };
        window.keepNome = () => {
          const input = document.querySelector('tr[data-row-key="a"] input.nome');
          window.kept = input;
          return !!input;
        };
        window.measure = () => {
          const host = document.querySelector('groupviewtable--ml-inline-edit-table');
          const box = host.getBoundingClientRect();
          const visible = (el) => {
            const style = getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') return false;
            const rect = el.getBoundingClientRect();
            return rect.width > 0 || rect.height > 0;
          };
          const clipped = Array.from(host.querySelectorAll('td, input, .ml-table-action, .ml-card-label')).filter((el) => {
            if (!visible(el)) return false;
            const rect = el.getBoundingClientRect();
            return rect.right > box.right + 1 || rect.left < box.left - 1;
          }).length;
          const labels = Array.from(host.querySelectorAll('tr[data-row-key="a"] .ml-card-label, tr.ml-table-draft-row .ml-card-label')).filter(visible).map((el) => el.textContent);
          const action = Array.from(host.querySelectorAll('tr[data-row-key="a"] .ml-table-action')).find(visible);
          const actionRect = action ? action.getBoundingClientRect() : null;
          const cells = Array.from(host.querySelectorAll('tr[data-row-key="a"] td')).filter(visible);
          const lastCell = cells[cells.length - 1];
          const input = document.querySelector('tr[data-row-key="a"] input.nome');
          return {
            clipped,
            scroll: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
            labels,
            actionH: actionRect ? actionRect.height : 0,
            actionsAtFoot: !!(actionRect && lastCell && action.closest('td') === lastCell),
            thead: getComputedStyle(host.querySelector('thead')).display,
            table: getComputedStyle(host.querySelector('table')).display,
            value: input ? input.value : '',
            same: input === window.kept,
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
    await page.addStyleTag({ content: 'html,body{margin:0} groupviewtable--ml-inline-edit-table{display:block;max-width:100%}' });
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: result.outputFiles[0].text });
    const fit = async (width: number) => {
      await page.setViewportSize({ width, height: 800 });
      await page.waitForTimeout(50);
      return page.evaluate(() => (window as any).measure());
    };
    await page.setViewportSize({ width: 900, height: 800 });
    await page.evaluate(() => (window as any).mount());
    await page.waitForTimeout(50);
    const wide = await fit(900);
    assert.equal(wide.thead, 'table-header-group');
    assert.equal(wide.table, 'table');
    assert.deepEqual(wide.labels, []);

    for (const width of [390, 360]) {
      const read = await fit(width);
      assert.equal(read.scroll, false, `scroll ${width}`);
      assert.equal(read.clipped, 0, `clipped ${width}`);
      assert.deepEqual(read.labels, ['Nome', 'Preco']);
      assert.equal(read.actionsAtFoot, true);
      assert.ok(read.actionH >= 44, `action ${read.actionH}`);
    }

    await fit(900);
    await page.evaluate(() => (window as any).clickText('Editar'));
    await page.waitForTimeout(50);
    await page.evaluate(() => {
      const input = document.querySelector('tr[data-row-key="a"] input.nome') as HTMLInputElement;
      input.value = 'Musculacao';
      (window as any).kept = input;
    });
    const edited = await fit(390);
    assert.equal(edited.scroll, false);
    assert.equal(edited.clipped, 0);
    assert.equal(edited.same, true);
    assert.equal(edited.value, 'Musculacao');
    assert.ok(edited.actionH >= 44);

    const tightEdit = await fit(360);
    assert.equal(tightEdit.scroll, false);
    assert.equal(tightEdit.clipped, 0);
    assert.equal(tightEdit.value, 'Musculacao');

    await page.evaluate(() => (window as any).clickText('Novo'));
    await page.waitForTimeout(50);
    const draft = await fit(390);
    assert.equal(draft.scroll, false);
    assert.equal(draft.clipped, 0);
    const draftLabels = await page.evaluate(() => Array.from(document.querySelectorAll('tr.ml-table-draft-row .ml-card-label')).map((el) => el.textContent));
    assert.deepEqual(draftLabels, ['Nome', 'Preco']);
    const draftAction = await page.evaluate(() => {
      const el = document.querySelector('tr.ml-table-draft-row .ml-table-action') as HTMLElement;
      return el.getBoundingClientRect().height;
    });
    assert.ok(draftAction >= 44);
    const draftTight = await fit(360);
    assert.equal(draftTight.scroll, false);
    assert.equal(draftTight.clipped, 0);

    const back = await fit(900);
    assert.equal(back.thead, 'table-header-group');
    assert.equal(back.table, 'table');
    assert.equal(back.value, 'Musculacao');

    await page.close();
  } finally {
    await browser.close();
  }
});

test('a field label inside a cell is hidden once and keeps its accessible name', async (context) => {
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
  const lessPath = path.join(path.dirname(fileURLToPath(import.meta.url)), 'ml-inline-edit-table.less');
  const css = (await less.render(readFileSync(lessPath, 'utf8'), { filename: lessPath })).css;
  const result = await build({
    stdin: {
      contents: `
        import '/_102040_/l2/molecules/groupviewtable/ml-inline-edit-table.ts';
        const head = '<TableHeader><TableRow><TableHead key="name">Nome</TableHead></TableRow></TableHeader>';
        const row = '<TableRow key="a"><TableCell><label class="ml-label" for="nome-a">Nome</label><input id="nome-a" class="nome" value="Alpha"><div id="ativo-label" class="ml-label">Ativo</div><span class="ml-label">Plano</span></TableCell></TableRow>';
        window.mount = () => {
          const host = document.createElement('div');
          document.body.replaceChildren(host);
          const el = document.createElement('groupviewtable--ml-inline-edit-table');
          el.innerHTML = head + '<TableBody>' + row + '</TableBody>';
          host.append(el);
        };
        window.measure = () => {
          const host = document.querySelector('groupviewtable--ml-inline-edit-table');
          const field = host.querySelector('td label.ml-label');
          const input = host.querySelector('input.nome');
          const cell = input.closest('td');
          const shown = (el) => {
            if (!el) return false;
            const style = getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') return false;
            const rect = el.getBoundingClientRect();
            return rect.width > 2 && rect.height > 2;
          };
          const names = Array.from(host.querySelectorAll('th, .ml-card-label')).filter(shown).map((el) => (el.textContent || '').trim()).filter((text) => text === 'Nome');
          const fieldRect = field.getBoundingClientRect();
          return {
            others: Array.from(host.querySelectorAll('td div.ml-label[id], td span.ml-label:not(.ml-card-label)')).filter(shown).length,
            once: names.length,
            hidden: !shown(field),
            gap: Math.round(input.getBoundingClientRect().top - cell.getBoundingClientRect().top),
            box: Math.round(fieldRect.width * fieldRect.height),
            name: input.labels && input.labels[0] ? input.labels[0].textContent : '',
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
    await page.addStyleTag({ content: 'html,body{margin:0}' });
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: result.outputFiles[0].text });
    await page.evaluate(() => (window as any).mount());
    for (const width of [900, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await page.waitForTimeout(50);
      const read = await page.evaluate(() => (window as any).measure());
      assert.equal(read.once, 1, `name ${width}`);
      assert.equal(read.hidden, true, `hidden ${width}`);
      assert.equal(read.others, 0, `div and span labels ${width}`);
      assert.ok(read.gap < 24, `gap ${width} ${read.gap}`);
      assert.ok(read.box <= 1, `box ${width} ${read.box}`);
      assert.equal(read.name, 'Nome', `accessible ${width}`);
    }
    await page.close();
  } finally {
    await browser.close();
  }
});

