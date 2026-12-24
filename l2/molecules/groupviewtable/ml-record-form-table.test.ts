/// <mls fileReference="_102040_/l2/molecules/groupviewtable/ml-record-form-table.test.ts" enhancement="_blank"/>

import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import less from 'less';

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

test('a narrow list and form are cards, and a key born in a control stays there', async (context) => {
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
  const lessPath = path.join(path.dirname(fileURLToPath(import.meta.url)), 'ml-record-form-table.less');
  const css = (await less.render(readFileSync(lessPath, 'utf8'), { filename: lessPath })).css;
  const result = await build({
    stdin: {
      contents: `
        import '/_102040_/l2/molecules/groupviewtable/ml-record-form-table.ts';
        const head = '<TableHeader><TableRow><TableHead key="name">Nome</TableHead><TableHead key="price">Preco</TableHead></TableRow></TableHeader>';
        const footer = '<TableFooter><RowAction action="new">Novo</RowAction></TableFooter>';
        const lineActions = '<RowActions><RowAction action="edit">Editar</RowAction><RowAction action="save">Salvar</RowAction><RowAction action="cancel">Cancelar</RowAction><RowAction action="retire"><button type="button" class="act">Aposentar</button></RowAction></RowActions>';
        const draftActions = '<RowActions><RowAction action="save">Salvar</RowAction><RowAction action="cancel">Cancelar</RowAction></RowActions>';
        const row = '<TableRow key="a"><TableCell><input class="nome" value="Alpha"></TableCell><TableCell>Plano mensal da academia</TableCell>' + lineActions + '</TableRow>';
        const draft = '<NewRecordRow key="novo"><TableCell><input class="nome" value=""></TableCell><TableCell><input class="preco" value=""></TableCell>' + draftActions + '</NewRecordRow>';
        const form = '<TableBody><TableRow key="a"><TableCell>Alpha</TableCell><Detail label="Alpha nome"><input class="ficha" value="Carla"></Detail><RowActions><RowAction action="open">Abrir</RowAction><RowAction action="edit">Editar</RowAction><RowAction action="save"><button type="button" class="act">Salvar</button></RowAction><RowAction action="cancel">Cancelar</RowAction></RowActions></TableRow></TableBody>';
        window.mount = (html, selectable) => {
          const host = document.createElement('div');
          document.body.replaceChildren(host);
          const el = document.createElement('groupviewtable--ml-record-form-table');
          if (selectable) el.setAttribute('selectable', '');
          el.innerHTML = html;
          window.clicks = 0;
          el.addEventListener('click', (event) => {
            if (event.target.closest && event.target.closest('button.act')) window.clicks += 1;
          }, true);
          host.append(el);
          return true;
        };
        window.listHtml = head + '<TableBody>' + row + '</TableBody>' + footer + draft;
        window.formHtml = head + form + footer;
        window.clickText = (text) => {
          const node = Array.from(document.querySelectorAll('[data-ml-action], .ml-back-button')).find((el) => (el.textContent || '').includes(text) && !el.classList.contains('ml-action-hidden'));
          node?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
          return !!node;
        };
        window.measure = () => {
          const host = document.querySelector('groupviewtable--ml-record-form-table');
          const box = host.getBoundingClientRect();
          const visible = (el) => {
            const style = getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') return false;
            const rect = el.getBoundingClientRect();
            return rect.width > 0 || rect.height > 0;
          };
          const clipped = Array.from(host.querySelectorAll('td, input, .ml-row-action, .ml-card-label, .ml-back-button, .ml-detail-title')).filter((el) => {
            if (!visible(el)) return false;
            const rect = el.getBoundingClientRect();
            return rect.right > box.right + 1 || rect.left < box.left - 1;
          }).length;
          const rowLabels = Array.from(host.querySelectorAll('tr[data-row-key="a"] .ml-card-label, tr.ml-draft-row .ml-card-label')).filter(visible).map((el) => el.textContent);
          const cells = Array.from(host.querySelectorAll('tr[data-row-key="a"] td')).filter(visible);
          const lastCell = cells[cells.length - 1];
          const action = Array.from(host.querySelectorAll('tr[data-row-key="a"] .ml-row-action')).find(visible);
          const actionRect = action ? action.getBoundingClientRect() : null;
          const input = document.querySelector('tr[data-row-key="a"] input.nome, section[data-row-key="a"] input.ficha');
          const back = host.querySelector('.ml-back-button');
          const title = host.querySelector('.ml-detail-title');
          const formAction = Array.from(host.querySelectorAll('.ml-detail-actions .ml-row-action')).find(visible) || null;
          const content = host.querySelector('.ml-detail-content');
          return {
            clipped,
            scroll: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
            labels: rowLabels,
            actionH: actionRect ? actionRect.height : 0,
            actionsAtFoot: !!(action && lastCell && action.closest('td') === lastCell),
            thead: host.querySelector('thead') ? getComputedStyle(host.querySelector('thead')).display : '',
            table: host.querySelector('table') ? getComputedStyle(host.querySelector('table')).display : '',
            value: input ? input.value : '',
            same: input === window.kept,
            form: !!(back && title && content && formAction),
            backAbove: !!(back && content && back.getBoundingClientRect().bottom <= content.getBoundingClientRect().top + 1),
            titleAbove: !!(title && content && title.getBoundingClientRect().bottom <= content.getBoundingClientRect().top + 1),
            actionsBelow: !!(formAction && content && formAction.getBoundingClientRect().top >= content.getBoundingClientRect().bottom - 1),
            actionsBeside: !!(formAction && content && formAction.getBoundingClientRect().top < content.getBoundingClientRect().top),
            formActionH: formAction ? formAction.getBoundingClientRect().height : 0,
            selected: host.getAttribute('value') || '',
            clicks: window.clicks,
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
    await page.addStyleTag({ content: 'html,body{margin:0} groupviewtable--ml-record-form-table{display:block;max-width:100%}' });
    await page.addStyleTag({ content: css });
    await page.addScriptTag({ content: result.outputFiles[0].text });
    const fit = async (width: number) => {
      await page.setViewportSize({ width, height: 800 });
      await page.waitForTimeout(50);
      return page.evaluate(() => (window as any).measure());
    };

    await page.setViewportSize({ width: 900, height: 800 });
    await page.evaluate(() => (window as any).mount((window as any).listHtml, true));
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
    const tightEdit = await fit(360);
    assert.equal(tightEdit.scroll, false);
    assert.equal(tightEdit.clipped, 0);
    assert.equal(tightEdit.value, 'Musculacao');

    await page.evaluate(() => (window as any).clickText('Novo'));
    await page.waitForTimeout(50);
    const draft = await fit(390);
    assert.equal(draft.scroll, false);
    assert.equal(draft.clipped, 0);
    const draftLabels = await page.evaluate(() => Array.from(document.querySelectorAll('tr.ml-draft-row .ml-card-label')).map((el) => el.textContent));
    assert.deepEqual(draftLabels, ['Nome', 'Preco']);
    const draftTight = await fit(360);
    assert.equal(draftTight.scroll, false);
    assert.equal(draftTight.clipped, 0);

    const backWide = await fit(900);
    assert.equal(backWide.thead, 'table-header-group');
    assert.equal(backWide.table, 'table');
    assert.equal(backWide.value, 'Musculacao');

    await page.locator('tr[data-row-key="a"] button.act').focus();
    await page.keyboard.press('Space');
    await page.waitForTimeout(50);
    const afterButton = await page.evaluate(() => (window as any).measure());
    assert.equal(afterButton.selected, '');
    assert.equal(afterButton.clicks, 1);

    await page.locator('tr[data-row-key="a"] input.nome').focus();
    await page.keyboard.press('Space');
    await page.waitForTimeout(50);
    const afterField = await page.evaluate(() => {
      const input = document.querySelector('tr[data-row-key="a"] input.nome') as HTMLInputElement;
      const host = document.querySelector('groupviewtable--ml-record-form-table');
      return { value: input.value, selected: host?.getAttribute('value') || '' };
    });
    assert.equal(afterField.value, 'Musculacao ');
    assert.equal(afterField.selected, '');

    await page.evaluate(() => (window as any).mount((window as any).formHtml, false));
    await page.waitForTimeout(50);
    await page.evaluate(() => (window as any).clickText('Abrir'));
    await page.waitForTimeout(50);
    const formWide = await fit(900);
    assert.equal(formWide.form, true);
    assert.equal(formWide.actionsBeside, true);
    assert.equal(formWide.actionsBelow, false);

    await page.evaluate(() => {
      const input = document.querySelector('section[data-row-key="a"] input.ficha') as HTMLInputElement;
      input.value = 'Pilates';
      (window as any).kept = input;
    });
    for (const width of [390, 360]) {
      const form = await fit(width);
      assert.equal(form.scroll, false, `form scroll ${width}`);
      assert.equal(form.clipped, 0, `form clipped ${width}`);
      assert.equal(form.backAbove, true);
      assert.equal(form.titleAbove, true);
      assert.equal(form.actionsBelow, true);
      assert.ok(form.formActionH >= 44, `form action ${form.formActionH}`);
      assert.equal(form.same, true);
      assert.equal(form.value, 'Pilates');
    }
    const formBack = await fit(900);
    assert.equal(formBack.actionsBeside, true);
    assert.equal(formBack.value, 'Pilates');

    await page.close();
  } finally {
    await browser.close();
  }
});

test('a field label inside a cell is hidden once, and the form label stays', async (context) => {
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
  const lessPath = path.join(path.dirname(fileURLToPath(import.meta.url)), 'ml-record-form-table.less');
  const css = (await less.render(readFileSync(lessPath, 'utf8'), { filename: lessPath })).css;
  const result = await build({
    stdin: {
      contents: `
        import '/_102040_/l2/molecules/groupviewtable/ml-record-form-table.ts';
        const head = '<TableHeader><TableRow><TableHead key="name">Nome</TableHead></TableRow></TableHeader>';
        const row = '<TableRow key="a"><TableCell><label class="ml-label" for="nome-a">Nome</label><input id="nome-a" class="nome" value="Alpha"><div id="ativo-label" class="ml-label">Ativo</div><span class="ml-label">Plano</span></TableCell><Detail label="Alpha nome"><label class="ml-label" for="ficha-a">Ficha</label><input id="ficha-a" class="ficha" value="Carla"></Detail><RowActions><RowAction action="open">Abrir</RowAction></RowActions></TableRow>';
        window.mount = () => {
          const host = document.createElement('div');
          document.body.replaceChildren(host);
          const el = document.createElement('groupviewtable--ml-record-form-table');
          el.innerHTML = head + '<TableBody>' + row + '</TableBody>';
          host.append(el);
        };
        window.openForm = () => {
          const node = Array.from(document.querySelectorAll('[data-ml-action]')).find((el) => (el.textContent || '').includes('Abrir'));
          node?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        };
        window.measure = () => {
          const host = document.querySelector('groupviewtable--ml-record-form-table');
          const field = host.querySelector('td label.ml-label');
          const input = host.querySelector('input.nome');
          const formLabel = host.querySelector('.ml-detail-content label.ml-label');
          const shown = (el) => {
            if (!el) return false;
            const style = getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden') return false;
            const rect = el.getBoundingClientRect();
            return rect.width > 2 && rect.height > 2;
          };
          const names = Array.from(host.querySelectorAll('th, .ml-card-label')).filter(shown).map((el) => (el.textContent || '').trim()).filter((text) => text === 'Nome');
          const cell = input ? input.closest('td') : null;
          const fieldRect = field ? field.getBoundingClientRect() : { width: 0, height: 0 };
          return {
            others: Array.from(host.querySelectorAll('td div.ml-label[id], td span.ml-label:not(.ml-card-label)')).filter(shown).length,
            once: names.length,
            hidden: field ? !shown(field) : true,
            gap: input && cell ? Math.round(input.getBoundingClientRect().top - cell.getBoundingClientRect().top) : 0,
            box: Math.round(fieldRect.width * fieldRect.height),
            name: input && input.labels && input.labels[0] ? input.labels[0].textContent : '',
            formShown: shown(formLabel),
            formText: formLabel ? (formLabel.textContent || '').trim() : '',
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
    await page.evaluate(() => (window as any).openForm());
    await page.waitForTimeout(50);
    for (const width of [900, 390]) {
      await page.setViewportSize({ width, height: 800 });
      await page.waitForTimeout(50);
      const form = await page.evaluate(() => (window as any).measure());
      assert.equal(form.formShown, true, `form ${width}`);
      assert.equal(form.formText, 'Ficha', `form text ${width}`);
    }
    await page.close();
  } finally {
    await browser.close();
  }
});

test('every this.emit call names the event with a string literal', () => {
  const source = readFileSync(new URL('./ml-record-form-table.ts', import.meta.url), 'utf8');
  const calls = [...source.matchAll(/this\.emit\(/g)];
  assert.ok(calls.length > 0);
  for (const call of calls) {
    const rest = source.slice((call.index ?? 0) + 'this.emit('.length);
    assert.match(rest, /^['"][^'"]+['"]/, `emit at ${call.index} uses a variable name`);
  }
});
