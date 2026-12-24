/// <mls fileReference="_102040_/l2/molecules/groupviewtable/ml-record-form-table.ts" enhancement="_102020_/l2/enhancementAura"/>
import { html, nothing, TemplateResult } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { propertyDataSource } from '/_102029_/l2/collabDecorators.js';
import { MoleculeAuraElement } from '/_102033_/l2/moleculeBase.js';
import { cellSortKey, compareSortKeys } from '/_102033_/l2/shared/molecules/tableSort.js';
import { cn } from '/_102033_/l2/shared/molecules/cn.js';

/// **collab_i18n_start**
const message_en = {
  loading: 'Loading…',
  empty: 'No records found',
  selectAll: 'Select all rows',
  selectRow: 'Select row',
  pagination: 'Table pagination',
  previous: 'Previous',
  next: 'Next',
  page: 'Page',
  of: 'of',
  actions: 'Actions',
  recordTable: 'Record table',
  recordDetails: 'Record details',
  back: 'Back to records',
};

type MessageType = typeof message_en;

const messages: Record<string, MessageType> = {
  en: message_en,
  pt: {
    loading: 'Carregando…',
    empty: 'Nenhum registro encontrado',
    selectAll: 'Selecionar todas as linhas',
    selectRow: 'Selecionar linha',
    pagination: 'Paginação da tabela',
    previous: 'Anterior',
    next: 'Próximo',
    page: 'Página',
    of: 'de',
    actions: 'Ações',
    recordTable: 'Tabela de registros',
    recordDetails: 'Detalhes do registro',
    back: 'Voltar aos registros',
  },
};
/// **collab_i18n_end**

// =============================================================================
// RECORD FORM TABLE MOLECULE
// =============================================================================
// Skill Group: groupViewTable
// This molecule owns presentation and interaction mode, never record values.

@customElement('groupviewtable--ml-record-form-table')
export class GroupViewTableMlRecordFormTableMolecule extends MoleculeAuraElement {
  // ===========================================================================
  // SLOT TAGS
  // ==========================================================================
  slotTags = ['TableCaption', 'TableHeader', 'TableBody', 'TableRow', 'TableHead', 'TableCell', 'TableFooter', 'Empty', 'Loading', 'Detail', 'RowActions', 'RowAction', 'NewRecordRow'];
  protected usesLiveSlots = true;

  // ===========================================================================
  // PROPERTIES
  // ===========================================================================
  @propertyDataSource({ type: Boolean }) selectable = false;
  @propertyDataSource({ type: Boolean }) isEditing = false;
  @propertyDataSource({ type: String, attribute: 'editing-rows' }) editingRows?: string;
  @propertyDataSource({ type: Number }) page = 1;
  @propertyDataSource({ type: Number, attribute: 'page-size' }) pageSize = 0;
  @propertyDataSource({ type: Number, attribute: 'total-items' }) totalItems = 0;
  @propertyDataSource({ type: String }) value = '';
  @propertyDataSource({ type: String }) error = '';
  @propertyDataSource({ type: Boolean }) disabled = false;
  @propertyDataSource({ type: Boolean }) loading = false;
  @propertyDataSource({ type: Boolean, attribute: 'fit-height' }) fitHeight = false;

  @state() private sortKey: string | null = null;
  @state() private sortDirection = 'asc';
  @state() private openKey: string | null = null;
  private msg: MessageType = messages.en;
  @state() private privateEditingKey: string | null = null;
  @state() private draftOpen = false;
  /** Armed by `save` when the row carries `save-status`. Closes only after `loading` then `success`. */
  private saveGates = new Map<string, { sawLoading: boolean; seen: string; hold: boolean }>();

  // ===========================================================================
  // STRUCTURE READERS
  // ===========================================================================
  private directRows(tag: string): Element[] {
    const slot = this.getLiveSlot(tag);
    return slot ? Array.from(slot.querySelectorAll(':scope > TableRow')) : [];
  }

  private bodyRows(): Element[] { return this.directRows('TableBody'); }
  private rowKey(row: Element, index: number): string { return row.getAttribute('key') || String(index); }
  private rowCells(row: Element): Element[] { return Array.from(row.querySelectorAll(':scope > TableCell')); }
  private rowDetail(row: Element): Element | null { return row.querySelector(':scope > Detail'); }
  private rowActions(row: Element): Element[] {
    const group = row.querySelector(':scope > RowActions');
    return group ? Array.from(group.querySelectorAll(':scope > RowAction')) : [];
  }
  private actionName(action: Element): string { return action.getAttribute('action') || ''; }
  private actionWhen(action: Element): string { return action.getAttribute('when') || ''; }
  private hasRowActions(): boolean {
    return this.bodyRows().some(r => this.rowActions(r).length > 0) || !!this.newRow()?.querySelector(':scope > RowActions');
  }
  private newRow(): Element | null { return this.getLiveSlot('NewRecordRow'); }
  private ownsEditingMode(): boolean {
    return this.hasAttribute('is-editing') || this.hasAttribute('editing-rows') || !!this.privateEditingKey || this.hasRowActions() || this.draftOpen;
  }
  private newKey(): string { return this.newRow()?.getAttribute('key') || 'new'; }
  private draftAsRow(): Element | null {
    if (!this.draftOpen) return null;
    const row = this.newRow();
    if (!row || row.querySelector(':scope > Detail')) return null;
    return row;
  }
  private isRowEditing(key: string): boolean {
    if (this.draftOpen && key === this.newKey()) return true;
    if (this.hasAttribute('editing-rows')) return String(this.editingRows ?? '').split(',').map(v => v.trim()).includes(key);
    if (this.isEditing) return true;
    return this.privateEditingKey === key;
  }
  private selected(): Set<number> {
    return new Set(String(this.value ?? '').split(',').filter(v => /^\d+$/.test(v)).map(Number));
  }
  private externalMode(): boolean { return Number(this.totalItems) > this.bodyRows().length; }

  // ===========================================================================
  // EVENTS AND MODE TRANSITIONS
  // ===========================================================================
  private emit(name: string, detail: Record<string, unknown> = {}): void {
    this.dispatchEvent(new CustomEvent(name, { bubbles: true, composed: true, detail }));
  }
  private rowIdentity(row: Element, index: number): string { return this.rowKey(row, index); }
  private handleSort(head: Element): void {
    if (this.disabled || !head.hasAttribute('sortable')) return;
    const key = head.getAttribute('key') || '';
    this.sortDirection = this.sortKey === key && this.sortDirection === 'asc' ? 'desc' : 'asc';
    this.sortKey = key;
    this.emit('sort', { key, direction: this.sortDirection });
  }
  private handlePage(next: number): void {
    if (this.disabled) return;
    const total = this.totalPages();
    if (next < 1 || next > total || next === Number(this.page)) return;
    this.emit('pageChange', { page: next });
  }
  private handleSelection(index: number, checked: boolean): void {
    if (this.disabled || !this.selectable) return;
    const set = this.selected();
    checked ? set.add(index) : set.delete(index);
    const value = Array.from(set).sort((a, b) => a - b).join(',');
    this.value = value;
    this.emit('change', { value });
  }
  private handleSelectAll(checked: boolean): void {
    if (this.disabled || !this.selectable) return;
    const rows = this.bodyRows();
    const set = this.selected();
    rows.forEach((_, i) => checked ? set.add(i) : set.delete(i));
    const value = Array.from(set).sort((a, b) => a - b).join(',');
    this.value = value;
    this.emit('change', { value });
  }
  private handleRowClick(e: Event, index: number): void {
    if (this.disabled) return;
    const target = e.target as Element;
    if (target.closest('[data-ml-selection], [data-ml-action]')) return;
    this.emit('rowClick', { index });
  }
  private handleRowKey(e: KeyboardEvent, index: number): void {
    const target = e.target as Element | null;
    if (target?.closest('input, select, textarea, button, [data-ml-action]')) return;
    if (e.key === 'Enter') this.handleRowClick(e, index);
    if (e.key === ' ' && this.selectable) { e.preventDefault(); this.handleSelection(index, !this.selected().has(index)); }
  }
  private handleAction(e: Event, action: Element, key: string, isNew = false): void {
    e.stopPropagation();
    if (this.disabled || this.rowIsSaving(this.statusElement(key, isNew))) return;
    const name = this.actionName(action);
    const editing = isNew || this.isRowEditing(key);
    if (name === 'new') {
      if (this.draftOpen) return;
      const row = this.newRow();
      this.draftOpen = !!row;
      if (row?.querySelector(':scope > Detail')) this.openKey = this.newKey();
      this.emit('newRecord');
    } else if (name === 'open' && !editing) {
    this.emit('rowAction', { key, action: name });
    if (this.bodyRows().some((r, i) => this.rowIdentity(r, i) === key && this.rowDetail(r))) {
    this.privateEditingKey = null;
    this.openKey = key;
    this.propagateEditing();
    }
    } else if (name === 'edit' && !editing) {
      this.emit('edit', { key });
      if (!this.hasAttribute('editing-rows')) this.privateEditingKey = key;
    } else if ((name === 'save' || name === 'cancel') && editing) {
      const detail = isNew ? { key, isNew: true } : { key };
      if (name === 'save') this.emit('save', detail); else this.emit('cancel', detail);
      const gate = this.gateKey(key, isNew);
      const source = this.statusElement(key, isNew);
      if (name === 'cancel') {
        this.saveGates.delete(gate);
        this.closeAfterSave(isNew);
      } else if (source?.hasAttribute('save-status')) {
        this.saveGates.set(gate, { sawLoading: false, seen: this.saveStatus(source) ?? '', hold: false });
      } else {
        this.closeAfterSave(isNew);
      }
    } else if (name === 'delete' && !editing) {
      this.emit('delete', { key });
    } else if (!['edit', 'save', 'cancel', 'delete', 'new', 'open'].includes(name)) {
      this.emit('rowAction', { key, action: name });
    }
  }
  private handleBack(): void {
    if (this.disabled) return;
    if (this.draftOpen && this.openKey === this.newKey()) {
      if (this.rowIsSaving(this.newRow())) return;
      this.emit('cancel', { key: this.newKey(), isNew: true });
      this.saveGates.delete(this.gateKey(this.newKey(), true));
      this.draftOpen = false;
    }
    this.openKey = null;
  }

  // ===========================================================================
  // PAGINATION AND ORDERING
  // ===========================================================================
  private totalPages(): number {
    const count = this.externalMode() ? Number(this.totalItems) : this.bodyRows().length;
    return Math.max(1, this.pageSize > 0 ? Math.ceil(count / this.pageSize) : 1);
  }
  private displayRows(): Array<{ row: Element; index: number }> {
    const rows = this.bodyRows().map((row, index) => ({ row, index }));
    if (!this.externalMode() && this.sortKey) {
      const heads = this.headerCells();
      const col = heads.findIndex(h => h.getAttribute('key') === this.sortKey);
      if (col >= 0) rows.sort((a, b) => compareSortKeys(cellSortKey(this.rowCells(a.row)[col], this.getLiveText(this.rowCells(a.row)[col])), cellSortKey(this.rowCells(b.row)[col], this.getLiveText(this.rowCells(b.row)[col]))) * (this.sortDirection === 'asc' ? 1 : -1));
    }
    return !this.externalMode() && this.pageSize > 0 ? rows.slice((Math.max(1, Number(this.page)) - 1) * this.pageSize, Number(this.page) * this.pageSize) : rows;
  }
  private headerCells(): Element[] {
    const header = this.getLiveSlot('TableHeader');
    return header ? Array.from(header.querySelectorAll(':scope > TableRow > TableHead')) : [];
  }

  // ===========================================================================
  // RENDER HELPERS
  // ===========================================================================
  private renderAction(action: Element, key: string, isNew: boolean, index: number): TemplateResult {
    const name = this.actionName(action);
    const editing = isNew || this.isRowEditing(key);
    const explicit = this.actionWhen(action);
    const inDetail = this.openKey === key;
    const available = explicit === 'always' || (explicit === 'edit' ? editing : explicit === 'view' ? !editing : name === 'edit' ? inDetail && !editing : name === 'delete' || name === 'open' ? !inDetail && !editing : name === 'save' || name === 'cancel' ? editing : true);
    const saving = this.rowIsSaving(this.statusElement(key, isNew));
    const actionClasses = ['ml-row-action', available ? '' : 'ml-action-hidden', this.disabled || saving ? 'ml-disabled' : '', action.getAttribute('data-class') || ''].filter(Boolean).join(' ');
    return html`<span data-ml-action data-action-index="${index}" aria-hidden="${available ? 'false' : 'true'}" aria-disabled="${saving ? 'true' : 'false'}" style="${saving ? 'pointer-events: none' : ''}" class="${actionClasses}" @click=${(e: Event) => this.handleAction(e, action, key, isNew)}>${this.renderLiveSlotFrom(action)}</span>`;
  }
  private renderCells(row: Element): TemplateResult[] {
    const heads = this.headerCells();
    return this.rowCells(row).map((cell, index) => {
      const label = (heads[index] ? this.getLiveText(heads[index]) : '').trim();
      return html`<td role="cell" data-label=${label || nothing} class="${cn('p-3 ml-table-cell', cell.getAttribute('data-class') || '')}">${label ? html`<span class="ml-card-label ml-label text-xs font-medium" aria-hidden="true">${label}</span>` : nothing}<div class="ml-cell-value">${this.renderLiveSlotFrom(cell)}</div></td>`;
    });
  }
  private renderTableRow(row: Element, index: number, isNew = false): TemplateResult {
    const key = isNew ? (row.getAttribute('key') || 'new') : this.rowIdentity(row, index);
    const actions = this.rowActions(row);
    const editing = isNew || this.isRowEditing(key);
    const saving = this.rowIsSaving(row);
    return html`<tr data-row-index="${index}" data-row-key="${key}" role="row" tabindex="0" aria-busy="${saving ? 'true' : 'false'}" class="${['ml-table-row', editing ? 'ml-row-editing' : '', isNew ? 'ml-draft-row' : '', this.selected().has(index) ? 'ml-row-selected' : '', row.getAttribute('data-class') || ''].filter(Boolean).join(' ')}" @click=${(e: Event) => this.handleRowClick(e, index)} @keydown=${(e: KeyboardEvent) => this.handleRowKey(e, index)}>${this.selectable && !isNew ? html`<td role="cell" data-ml-selection class="p-3 ml-select-cell"><input type="checkbox" aria-label="${this.msg.selectRow} ${index + 1}" .checked=${this.selected().has(index)} ?disabled=${this.disabled} @change=${(e: Event) => { e.stopPropagation(); this.handleSelection(index, (e.target as HTMLInputElement).checked); }} @input=${(e: Event) => e.stopPropagation()} /></td>` : nothing}${this.renderCells(row)}${actions.length ? html`<td role="cell" class="p-3 ml-actions-column"><div class="inline-flex flex-wrap items-center gap-2">${actions.map((a, i) => this.renderAction(a, key, isNew, i))}</div></td>` : nothing}</tr>`;
  }
  private renderPagination(): TemplateResult | typeof nothing {
    if (this.totalPages() <= 1) return nothing;
    return html`<nav role="navigation" aria-label="${this.msg.pagination}" class="inline-flex items-center gap-2"><button class="ml-pagination-button" ?disabled=${this.disabled || Number(this.page) <= 1} @click=${() => this.handlePage(Number(this.page) - 1)}>${this.msg.previous}</button><span class="ml-text-muted" aria-live="polite">${this.msg.page} ${Number(this.page)} ${this.msg.of} ${this.totalPages()}</span><button class="ml-pagination-button" ?disabled=${this.disabled || Number(this.page) >= this.totalPages()} @click=${() => this.handlePage(Number(this.page) + 1)}>${this.msg.next}</button></nav>`;
  }
  private renderList(): TemplateResult {
    const rows = this.displayRows();
    const heads = this.headerCells();
    const selected = this.selected();
    const all = rows.length > 0 && rows.every(r => selected.has(r.index));
    const footer = this.getLiveSlot('TableFooter');
    const newAction = footer ? Array.from(footer.querySelectorAll(':scope > RowAction')).find(a => this.actionName(a) === 'new') : undefined;
    return html`<div class="${cn('flex w-full flex-col gap-3', this.fitHeight ? 'h-full' : '', this.disabled ? 'ml-disabled' : '', this.cssClass)}" aria-busy=${this.loading || this.anySaving() ? 'true' : 'false'}>${this.hasSlot('TableCaption') ? html`<div class="${cn('text-lg font-semibold ml-label', this.getSlotClass('TableCaption'))}">${this.renderLiveSlot('TableCaption')}</div>` : nothing}${this.error ? html`<div role="alert" class="ml-error-text">${this.error}</div>` : nothing}${this.loading ? html`<div class="${cn('p-4 ml-skeleton', this.getSlotClass('Loading'))}" role="status">${this.hasSlot('Loading') ? this.renderLiveSlot('Loading') : this.msg.loading}</div>` : rows.length === 0 && !this.draftAsRow() ? html`<div class="${cn('p-4 ml-text-muted', this.getSlotClass('Empty'))}" role="status">${this.hasSlot('Empty') ? this.renderLiveSlot('Empty') : this.msg.empty}</div>` : html`<div class="ml-table-scroll w-full ${this.fitHeight ? 'h-full' : ''}"><table role="table" class="w-full ml-surface-bg ml-border"><caption class="sr-only">${this.msg.recordTable}</caption><thead role="rowgroup" class="${this.getSlotClass('TableHeader')}"><tr role="row" class="${this.getLiveSlot('TableHeader')?.querySelector(':scope > TableRow')?.getAttribute('data-class') || ''}">${this.selectable ? html`<th role="columnheader" class="p-3"><input type="checkbox" aria-label="${this.msg.selectAll}" .checked=${all} ?disabled=${this.disabled} @change=${(e: Event) => { e.stopPropagation(); this.handleSelectAll((e.target as HTMLInputElement).checked); }} @input=${(e: Event) => e.stopPropagation()} /></th>` : nothing}${heads.map((h, i) => { const active = this.sortKey === h.getAttribute('key'); return html`<th role="columnheader" tabindex="${h.hasAttribute('sortable') && !this.disabled ? 0 : -1}" aria-sort=${h.hasAttribute('sortable') ? active ? this.sortDirection === 'asc' ? 'ascending' : 'descending' : 'none' : nothing} class="${cn('p-3 text-left ml-table-head', h.getAttribute('data-class') || '')}" @click=${() => this.handleSort(h)} @keydown=${(e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.handleSort(h); } }}>${this.renderLiveSlotFrom(h)}${active ? html`<span aria-hidden="true" class="ml-sort-indicator">${this.sortDirection === 'asc' ? '↑' : '↓'}</span>` : nothing}</th>`; })}${this.hasRowActions() ? html`<th role="columnheader" class="p-3 text-left ml-table-head ml-actions-column">${this.msg.actions}</th>` : nothing}</tr></thead><tbody role="rowgroup" class="${this.getSlotClass('TableBody')}">${rows.map(r => this.renderTableRow(r.row, r.index))}${this.draftAsRow() ? this.renderTableRow(this.draftAsRow()!, -1, true) : nothing}</tbody></table></div>`}${footer ? html`<div class="${cn('flex items-center justify-between gap-3 p-2 ml-table-footer', this.getSlotClass('TableFooter'))}"><div>${newAction ? this.renderAction(newAction, 'new', false, 0) : nothing}</div>${this.renderPagination()}</div>` : nothing}</div>`;
  }
  private renderForm(row: Element, detail: Element, key: string, isNew: boolean): TemplateResult {
    const actions = this.rowActions(row);
    const label = detail.getAttribute('label') || '';
    const editing = isNew || this.isRowEditing(key);
    const saving = this.rowIsSaving(row);
    return html`<section data-row-key="${key}" aria-busy="${saving ? 'true' : 'false'}" class="${cn('w-full p-4 ml-record-detail', editing ? 'ml-detail-editing' : 'ml-detail-viewing', this.cssClass)}" aria-label=${label || this.msg.recordDetails}><div class="ml-detail-top"><button class="inline-flex items-center gap-2 px-3 py-2 transition ml-back-button" @click=${this.handleBack} ?disabled=${this.disabled || saving}>${this.msg.back}</button>${label ? html`<h2 class="ml-detail-title">${label}</h2>` : nothing}</div><div class="${cn('w-full ml-detail-content', detail.getAttribute('data-class') || '')}">${this.renderLiveSlotFrom(detail)}</div><div class="ml-detail-actions inline-flex flex-wrap items-center gap-2">${actions.map((a, i) => this.renderAction(a, key, isNew, i))}</div></section>`;
  }
  private renderDetail(): TemplateResult {
    const draft = this.newRow();
    if (this.draftOpen && draft && this.openKey === this.newKey()) {
      const detail = draft.querySelector(':scope > Detail');
      if (detail) return this.renderForm(draft, detail, this.newKey(), true);
    }
    const rows = this.bodyRows();
    const index = rows.findIndex((r, i) => this.rowIdentity(r, i) === this.openKey);
    const row = index >= 0 ? rows[index] : null;
    const detail = row ? this.rowDetail(row) : null;
    if (!row || !detail) return this.renderList();
    return this.renderForm(row, detail, this.rowIdentity(row, index), false);
  }

  // ===========================================================================
  // PROPAGATION AND RENDER
  // ===========================================================================
  /**
   * Escreve `is-editing` só quando o valor MUDA.
   *
   * O guard não é otimização — é o que impede um laço infinito. O MutationObserver da base observa
   * `attributes: true` em toda a subárvore e agenda re-render quando o alvo está DENTRO de uma slot
   * tag (moleculeBase, `_isInsideSlotTag`). Um `setAttribute` gera registro de mutação mesmo
   * escrevendo o mesmo valor, então marcar em todo ciclo alimenta o observer que causa o ciclo
   * seguinte. Só aparece quando há componente dentro de slot tag NÃO projetada — o `<Detail>` das
   * linhas fechadas é exatamente esse caso; as células, por serem projetadas, saem da slot tag.
   */
  private marcar(el: Element, editing: boolean): void {
    const valor = String(editing);
    if (el.getAttribute('is-editing') === valor) return;
    el.setAttribute('is-editing', valor);
    // O `requestUpdate` NÃO é redundante — sem ele o consumidor não redesenha ao trocar de modo.
    // O conversor Boolean do Lit é `v => v !== null`, então "false" e "true" chegam ao setter como
    // o MESMO `true`: `requestUpdate(prop, oldValue)` vê true→true e cancela o render. Quem sabe
    // distinguir as duas strings é o getter do propertyDataSource, e ele só é consultado se houver
    // render. Medido em 01/09: com is-editing="true" nos 5 campos da ficha, todos seguiam em leitura.
    (el as unknown as { requestUpdate?: () => void }).requestUpdate?.();
  }
  private propagateEditing(): void {
  this.querySelectorAll<HTMLElement>('TableCell, Detail, [data-row-key]').forEach(el => {
  const renderedRow = el.closest('[data-row-key]');
  const sourceRow = el.closest('TableRow');
  const sourceNew = el.closest('NewRecordRow');
  const sourceIndex = sourceRow ? this.bodyRows().indexOf(sourceRow) : -1;
  const key = renderedRow?.getAttribute('data-row-key') || (sourceRow && sourceIndex >= 0 ? this.rowIdentity(sourceRow, sourceIndex) : '') || (sourceNew ? (sourceNew.getAttribute('key') || 'new') : '');
  if (!key) return;
  const editing = key === (this.newRow()?.getAttribute('key') || '') && this.draftOpen || this.isRowEditing(key);
  // `setAttribute(..., 'false')`, NUNCA `toggleAttribute`: nesta plataforma atributo AUSENTE não
  // significa falso. O getter do propertyDataSource devolve `_isEditing` quando o atributo não está
  // lá, e o inicializador de campo do consumidor já gravou o padrão dele — no ml-enter-text esse
  // padrão é `true`. Remover o atributo entrega o campo ao padrão dele, que é edição.
  if (el.tagName.includes('-')) this.marcar(el, editing);
  el.querySelectorAll<HTMLElement>('*').forEach(child => { if (child.tagName.includes('-')) this.marcar(child, editing); });
  });
  }
  private gateKey(key: string, isNew: boolean): string { return isNew ? `new:${key}` : `row:${key}`; }
  private statusElement(key: string, isNew: boolean): Element | null {
    if (isNew) return this.newRow();
    return this.bodyRows().find((row, index) => this.rowIdentity(row, index) === key) ?? null;
  }
  private saveStatus(el: Element | null): string | null {
    if (!el || !el.hasAttribute('save-status')) return null;
    return (el.getAttribute('save-status') || '').trim();
  }
  private rowIsSaving(el: Element | null): boolean { return this.saveStatus(el) === 'loading'; }
  private anySaving(): boolean {
    if (this.rowIsSaving(this.newRow())) return true;
    return this.bodyRows().some((row) => this.rowIsSaving(row));
  }
  private closeAfterSave(isNew: boolean): void {
    if (isNew) { this.draftOpen = false; this.openKey = null; }
    else if (!this.hasAttribute('editing-rows')) this.privateEditingKey = null;
  }
  private followSaveStatus(): void {
    for (const [gate, state] of Array.from(this.saveGates.entries())) {
      const isNew = gate.startsWith('new:');
      const el = this.statusElement(gate.slice(4), isNew);
      const status = this.saveStatus(el);
      if (status === null) { this.saveGates.delete(gate); continue; }
      if (status === state.seen) continue;
      state.seen = status;
      if (!['idle', 'loading', 'success', 'error'].includes(status)) {
        console.warn(`ml-record-form-table save-status inválido: ${status}`);
        continue;
      }
      if (state.hold) continue;
      if (status === 'loading') state.sawLoading = true;
      else if (status === 'error') { state.sawLoading = false; state.hold = true; }
      else if (status === 'success' && state.sawLoading) {
        this.saveGates.delete(gate);
        this.closeAfterSave(isNew);
      }
    }
  }
  updated(): void { this.propagateEditing(); this.followSaveStatus(); }

  render(): TemplateResult {
    this.msg = messages[this.getMessageKey(messages)];
    return this.openKey ? this.renderDetail() : this.renderList();
  }
}