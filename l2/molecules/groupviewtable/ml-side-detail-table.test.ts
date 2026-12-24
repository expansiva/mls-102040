/// <mls fileReference="_102040_/l2/molecules/groupviewtable/ml-side-detail-table.test.ts" enhancement="_blank"/>

import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const ENGLISH = [
  'Previous', 'Next', 'Page ', ' of ', 'Actions', 'Back to records', 'Record table',
  'Record details', 'Select all', 'Select row', 'Loading', 'Close', 'No records',
  'No detail available', 'Group table', 'Record detail',
];

test('record and side tables speak pt-br and keep the English copy', async (context) => {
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
        import '/_102040_/l2/molecules/groupviewtable/ml-side-detail-table.ts';
        import '/_102040_/l2/molecules/groupviewtable/ml-record-form-table.ts';
        const sideHtml = \`
          <TableHeader><TableRow><TableHead key="name">Nome</TableHead></TableRow></TableHeader>
          <TableBody>
            <TableRow key="a"><TableCell>Alpha</TableCell></TableRow>
            <TableRow key="b"><TableCell>Beta</TableCell></TableRow>
          </TableBody>\`;
        const formHtml = \`
          <TableHeader><TableRow><TableHead key="name">Nome</TableHead></TableRow></TableHeader>
          <TableBody>
            <TableRow key="a"><TableCell>Alpha</TableCell>
              <RowActions><RowAction action="open">Abrir</RowAction></RowActions>
            </TableRow>
          </TableBody>
          <TableFooter><RowAction action="new">Novo</RowAction></TableFooter>\`;
        const formDetail = \`
          <TableHeader><TableRow><TableHead key="name">Nome</TableHead></TableRow></TableHeader>
          <TableBody>
            <TableRow key="a"><TableCell>Alpha</TableCell><Detail>Ficha</Detail>
              <RowActions><RowAction action="open">Abrir</RowAction></RowActions>
            </TableRow>
          </TableBody>
          <TableFooter><RowAction action="new">Novo</RowAction></TableFooter>\`;
        window.mount = (lang) => {
          document.documentElement.lang = lang;
          const host = document.createElement('div');
          document.body.replaceChildren(host);
          const side = document.createElement('groupviewtable--ml-side-detail-table');
          side.setAttribute('selectable', '');
          side.setAttribute('page-size', '1');
          side.innerHTML = sideHtml;
          const empty = document.createElement('groupviewtable--ml-side-detail-table');
          empty.innerHTML = '<TableHeader><TableRow><TableHead key="name">Nome</TableHead></TableRow></TableHeader><TableBody></TableBody>';
          const loading = document.createElement('groupviewtable--ml-side-detail-table');
          loading.setAttribute('loading', '');
          loading.innerHTML = sideHtml;
          const form = document.createElement('groupviewtable--ml-record-form-table');
          form.setAttribute('selectable', '');
          form.innerHTML = formHtml;
          const formEmpty = document.createElement('groupviewtable--ml-record-form-table');
          formEmpty.innerHTML = '<TableHeader><TableRow><TableHead key="name">Nome</TableHead></TableRow></TableHeader><TableBody></TableBody>';
          const formLoading = document.createElement('groupviewtable--ml-record-form-table');
          formLoading.setAttribute('loading', '');
          formLoading.innerHTML = formHtml;
          const formOpen = document.createElement('groupviewtable--ml-record-form-table');
          formOpen.setAttribute('data-open', '');
          formOpen.innerHTML = formDetail;
          host.append(side, empty, loading, form, formEmpty, formLoading, formOpen);
        };
        window.openPanels = () => {
          const formOpen = document.querySelector('groupviewtable--ml-record-form-table[data-open]');
          formOpen?.querySelector('[data-ml-action]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
          const side = document.querySelector('groupviewtable--ml-side-detail-table');
          side?.querySelector('tr[data-source-index="0"]')?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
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
    const read = async (lang: string) => {
      await page.evaluate((value) => (window as any).mount(value), lang);
      await page.waitForTimeout(50);
      await page.evaluate(() => (window as any).openPanels());
      await page.waitForTimeout(50);
      return page.evaluate(() => {
        const nodes = Array.from(document.querySelectorAll('groupviewtable--ml-side-detail-table, groupviewtable--ml-record-form-table'));
        const labels = nodes.flatMap((node) => Array.from(node.querySelectorAll('[aria-label]')).map((el) => el.getAttribute('aria-label') || ''));
        const text = nodes.map((node) => (node as HTMLElement).innerText).join('\n');
        return { text, labels };
      });
    };
    const pt = await read('pt-br');
    const joinedPt = `${pt.text}\n${pt.labels.join('\n')}`;
    const leaked = ENGLISH.filter((phrase) => joinedPt.includes(phrase));
    assert.deepEqual(leaked, []);
    assert.equal(joinedPt.includes('Anterior'), true);
    assert.equal(joinedPt.includes('Próximo'), true);
    assert.equal(joinedPt.includes('Página 1 de '), true);
    assert.equal(joinedPt.includes('Ações'), true);
    assert.equal(joinedPt.includes('Tabela de registros'), true);
    assert.equal(joinedPt.includes('Selecionar todas as linhas'), true);
    assert.equal(joinedPt.includes('Selecionar linha 1'), true);
    assert.equal(joinedPt.includes('Carregando'), true);
    assert.equal(joinedPt.includes('Nenhum registro encontrado'), true);
    assert.equal(joinedPt.includes('Fechar'), true);
    assert.equal(joinedPt.includes('Nenhum detalhe disponível.'), true);
    assert.equal(joinedPt.includes('Tabela do grupo'), true);
    assert.equal(joinedPt.includes('Voltar aos registros'), true);
    assert.equal(joinedPt.includes('Detalhes do registro'), true);

    const en = await read('en');
    const joinedEn = `${en.text}\n${en.labels.join('\n')}`;
    for (const phrase of ['Previous', 'Next', 'Page 1 of ', 'Actions', 'Record table', 'Select all rows', 'Select row 1', 'Loading', 'No records found', 'Close', 'No detail available.', 'Group table', 'Back to records', 'Record details']) {
      assert.equal(joinedEn.includes(phrase), true, phrase);
    }
    await page.close();
  } finally {
    await browser.close();
  }
});
