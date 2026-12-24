/// <mls fileReference="_102040_/l2/molecules/groupviewtable/ml-record-form-table.test.ts" enhancement="_blank"/>

import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

test('new record opens a draft row or its form, and pagination waits for a second page', async (context) => {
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
        import '/_102040_/l2/molecules/groupviewtable/ml-record-form-table.ts';
        const head = '<TableHeader><TableRow><TableHead key="name">Nome</TableHead></TableRow></TableHeader>';
        const footer = '<TableFooter><RowAction action="new">Novo</RowAction></TableFooter>';
        const rowActions = '<RowActions><RowAction action="save">Salvar</RowAction><RowAction action="cancel">Cancelar</RowAction></RowActions>';
        window.mount = (html) => {
          const host = document.createElement('div');
          document.body.replaceChildren(host);
          const el = document.createElement('groupviewtable--ml-record-form-table');
          el.innerHTML = html;
          window.events = [];
          for (const name of ['newRecord', 'save', 'cancel']) {
            el.addEventListener(name, (event) => window.events.push({ name, detail: event.detail }));
          }
          host.append(el);
          return true;
        };
        window.emptyRow = head + '<TableBody></TableBody><Empty>VAZIO</Empty>' + footer
          + '<NewRecordRow key="novo"><TableCell>Rascunho</TableCell>' + rowActions + '</NewRecordRow>';
        window.emptyForm = head + '<TableBody></TableBody><Empty>VAZIO</Empty>' + footer
          + '<NewRecordRow key="novo"><Detail label="Novo aluno">Ficha nova</Detail>' + rowActions + '</NewRecordRow>';
        window.fullForm = head + '<TableBody><TableRow key="a"><TableCell>Alpha</TableCell><Detail label="Alpha nome">Ficha alpha</Detail><RowActions><RowAction action="open">Abrir</RowAction><RowAction action="edit">Editar</RowAction><RowAction action="save">Salvar</RowAction><RowAction action="cancel">Cancelar</RowAction></RowActions></TableRow></TableBody>'
          + footer + '<NewRecordRow key="novo"><Detail label="Novo aluno">Ficha nova</Detail>' + rowActions + '</NewRecordRow>';
        window.noLabel = head + '<TableBody><TableRow key="a"><TableCell>Alpha</TableCell><Detail>Sem titulo</Detail><RowActions><RowAction action="open">Abrir</RowAction></RowActions></TableRow></TableBody>';
        window.onePage = head + '<TableBody><TableRow key="a"><TableCell>Alpha</TableCell></TableRow></TableBody>' + footer;
        window.twoPages = head + '<TableBody><TableRow key="a"><TableCell>Alpha</TableCell></TableRow><TableRow key="b"><TableCell>Beta</TableCell></TableRow></TableBody>' + footer;
        window.clickText = (text) => {
          const node = Array.from(document.querySelectorAll('[data-ml-action], .ml-back-button')).find((el) => (el.textContent || '').includes(text));
          node?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
          return !!node;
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
    const view = () => page.evaluate(() => {
      const host = document.querySelector('groupviewtable--ml-record-form-table') as HTMLElement;
      const title = host.querySelector('.ml-detail-title');
      return {
        text: host.innerText,
        table: host.querySelector('table') !== null,
        draft: host.querySelector('tr.ml-draft-row') !== null,
        form: host.querySelector('section.ml-record-detail') !== null,
        editing: host.querySelector('section.ml-detail-editing') !== null,
        title: title?.textContent || '',
        titleCount: host.querySelectorAll('.ml-detail-title').length,
        pages: host.querySelectorAll('nav[role="navigation"]').length,
        events: (window as any).events,
      };
    });

    await show('emptyRow');
    let state = await view();
    assert.equal(state.table, false);
    assert.equal(state.text.includes('VAZIO'), true);
    await click('Novo');
    state = await view();
    assert.equal(state.table, true);
    assert.equal(state.draft, true);
    assert.equal(state.form, false);
    assert.equal(state.text.includes('Rascunho'), true);
    assert.equal(state.text.includes('VAZIO'), false);
    assert.equal(state.events.some((event: { name: string }) => event.name === 'newRecord'), true);

    await show('emptyForm');
    await click('Novo');
    state = await view();
    assert.equal(state.form, true);
    assert.equal(state.editing, true);
    assert.equal(state.table, false);
    assert.equal(state.title, 'Novo aluno');
    assert.equal(state.text.includes('Ficha nova'), true);
    assert.equal(state.text.includes('Salvar'), true);
    await click('Salvar');
    state = await view();
    assert.equal(state.form, false);
    assert.equal(state.events.some((event: { name: string; detail: { isNew?: boolean } }) => event.name === 'save' && event.detail.isNew === true), true);

    await show('emptyForm');
    await click('Novo');
    await click('Cancelar');
    state = await view();
    assert.equal(state.form, false);
    assert.equal(state.events.some((event: { name: string; detail: { isNew?: boolean } }) => event.name === 'cancel' && event.detail.isNew === true), true);

    await show('emptyForm');
    await click('Novo');
    await click('Back to records');
    state = await view();
    assert.equal(state.form, false);
    assert.equal(state.table, false);
    assert.equal(state.events.filter((event: { name: string }) => event.name === 'cancel').length, 1);
    assert.equal(state.events.some((event: { name: string; detail: { isNew?: boolean; key?: string } }) => event.name === 'cancel' && event.detail.isNew === true && event.detail.key === 'novo'), true);

    await show('fullForm');
    await click('Abrir');
    state = await view();
    assert.equal(state.form, true);
    assert.equal(state.title, 'Alpha nome');
    assert.equal(state.text.includes('Ficha alpha'), true);
    await click('Editar');
    state = await view();
    assert.equal(state.title, 'Alpha nome');
    assert.equal(state.editing, true);

    await show('fullForm');
    state = await view();
    assert.equal(state.text.includes('Alpha'), true);
    await click('Novo');
    state = await view();
    assert.equal(state.form, true);
    assert.equal(state.editing, true);
    assert.equal(state.table, false);
    assert.equal(state.title, 'Novo aluno');
    assert.equal(state.text.includes('Alpha'), false);

    await show('noLabel');
    await click('Abrir');
    state = await view();
    assert.equal(state.form, true);
    assert.equal(state.titleCount, 0);
    assert.equal(state.text.includes('Sem titulo'), true);

    await show('onePage');
    state = await view();
    assert.equal(state.pages, 0);
    await show('twoPages');
    await page.evaluate(() => {
      const el = document.querySelector('groupviewtable--ml-record-form-table') as HTMLElement & { pageSize: number };
      el.setAttribute('page-size', '1');
    });
    await page.waitForTimeout(50);
    state = await view();
    assert.equal(state.pages, 1);
    assert.equal(state.text.includes('Page 1 of 2'), true);

    await page.close();
  } finally {
    await browser.close();
  }
});

test('save-status keeps the row, the form and the draft open until loading then success', async (context) => {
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
        import '/_102040_/l2/molecules/groupviewtable/ml-record-form-table.ts';
        const head = '<TableHeader><TableRow><TableHead key="name">Nome</TableHead></TableRow></TableHeader>';
        const actions = '<RowActions><RowAction action="edit" when="view">Editar</RowAction><RowAction action="save">Salvar</RowAction><RowAction action="cancel">Cancelar</RowAction></RowActions>';
        const formActions = '<RowActions><RowAction action="open">Abrir</RowAction><RowAction action="edit">Editar</RowAction><RowAction action="save">Salvar</RowAction><RowAction action="cancel">Cancelar</RowAction></RowActions>';
        const footer = '<TableFooter><RowAction action="new">Novo</RowAction></TableFooter>';
        window.mount = (html) => {
          const host = document.createElement('div');
          document.body.replaceChildren(host);
          const el = document.createElement('groupviewtable--ml-record-form-table');
          el.innerHTML = html;
          window.events = [];
          for (const name of ['newRecord', 'edit', 'save', 'cancel']) {
            el.addEventListener(name, (event) => window.events.push({ name, detail: event.detail }));
          }
          host.append(el);
          return true;
        };
        const cell = '<TableCell><input class="nome" value="Alpha"></TableCell>';
        window.plain = head + '<TableBody><TableRow key="a">' + cell + actions + '</TableRow></TableBody>' + footer
          + '<NewRecordRow key="novo">' + cell + actions + '</NewRecordRow>';
        window.tracked = head + '<TableBody><TableRow key="a" save-status="success">' + cell + actions + '</TableRow></TableBody>' + footer
          + '<NewRecordRow key="novo" save-status="idle">' + cell + actions + '</NewRecordRow>';
        window.form = head + '<TableBody><TableRow key="a" save-status="idle">' + cell + '<Detail label="Alpha nome"><input class="nome" value="Alpha"></Detail>' + formActions + '</TableRow></TableBody>' + footer
          + '<NewRecordRow key="novo" save-status="idle"><Detail label="Novo aluno"><input class="nome" value=""></Detail>' + actions + '</NewRecordRow>';
        window.clickText = (text) => {
          const node = Array.from(document.querySelectorAll('[data-ml-action], .ml-back-button')).find((el) => (el.textContent || '').includes(text) && !el.classList.contains('ml-action-hidden'));
          node?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
          return !!node;
        };
        window.setStatus = (key, value) => {
          const row = document.querySelector('[key="' + key + '"]');
          row?.setAttribute('save-status', value);
          return row?.getAttribute('save-status') || '';
        };
        window.fillNome = (value) => {
          const input = document.querySelector('section.ml-detail-editing input.nome, tr.ml-row-editing input.nome, tr.ml-draft-row input.nome');
          if (input) input.value = value;
          return input ? input.value : '';
        };
        window.view = () => {
          const host = document.querySelector('groupviewtable--ml-record-form-table');
          const editing = host.querySelector('tr.ml-row-editing, section.ml-detail-editing, tr.ml-draft-row');
          const typed = host.querySelector('section.ml-record-detail input.nome, tr.ml-draft-row input.nome, tr.ml-row-editing input.nome');
          return {
            open: !!editing,
            form: !!host.querySelector('section.ml-record-detail'),
            draft: !!host.querySelector('tr.ml-draft-row'),
            busy: host.querySelector('[aria-busy="true"]') !== null,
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
    await click('Salvar');
    let state = await see();
    assert.equal(state.open, false);
    await show('plain');
    await click('Novo');
    await click('Salvar');
    state = await see();
    assert.equal(state.draft, false);
    assert.equal(state.events.some((event: { name: string; detail: { isNew?: boolean } }) => event.name === 'save' && event.detail.isNew === true), true);

    await show('tracked');
    await click('Editar');
    await page.evaluate(() => (window as any).fillNome('Musculacao'));
    await click('Salvar');
    state = await see();
    assert.equal(state.open, true);
    assert.equal(state.value, 'Musculacao');
    await status('a', 'loading');
    state = await see();
    assert.equal(state.busy, true);
    const savesAtLoading = state.saves;
    await page.evaluate(() => (window as any).clickText('Salvar'));
    await page.waitForTimeout(50);
    state = await see();
    assert.equal(state.saves, savesAtLoading);
    assert.equal(state.value, 'Musculacao');
    await status('a', 'success');
    state = await see();
    assert.equal(state.open, false);

    await show('tracked');
    await click('Editar');
    await page.evaluate(() => (window as any).fillNome('Pilates'));
    await click('Salvar');
    await status('a', 'loading');
    await status('a', 'error');
    state = await see();
    assert.equal(state.open, true);
    assert.equal(state.value, 'Pilates');

    await show('tracked');
    await click('Editar');
    await page.evaluate(() => (window as any).fillNome('Yoga'));
    await click('Salvar');
    await status('a', 'error');
    state = await see();
    assert.equal(state.open, true);
    assert.equal(state.value, 'Yoga');
    await click('Salvar');
    await status('a', 'loading');
    await status('a', 'success');
    state = await see();
    assert.equal(state.open, false);

    await show('tracked');
    await click('Novo');
    await page.evaluate(() => (window as any).fillNome('Ana'));
    await click('Salvar');
    state = await see();
    assert.equal(state.draft, true);
    assert.equal(state.value, 'Ana');
    await status('novo', 'loading');
    await status('novo', 'error');
    state = await see();
    assert.equal(state.draft, true);
    assert.equal(state.value, 'Ana');
    await click('Cancelar');
    state = await see();
    assert.equal(state.draft, false);

    await show('form');
    await click('Novo');
    await page.evaluate(() => (window as any).fillNome('Bia'));
    await click('Salvar');
    state = await see();
    assert.equal(state.form, true);
    assert.equal(state.value, 'Bia');
    await status('novo', 'error');
    state = await see();
    assert.equal(state.form, true);
    assert.equal(state.value, 'Bia');
    await click('Salvar');
    await status('novo', 'loading');
    await status('novo', 'success');
    state = await see();
    assert.equal(state.form, false);

    await show('form');
    await click('Abrir');
    await click('Editar');
    await page.evaluate(() => (window as any).fillNome('Carla'));
    await click('Salvar');
    state = await see();
    assert.equal(state.form, true);
    assert.equal(state.open, true);
    assert.equal(state.value, 'Carla');
    await status('a', 'loading');
    await status('a', 'success');
    state = await see();
    assert.equal(state.open, false);

    await page.close();
  } finally {
    await browser.close();
  }
});
