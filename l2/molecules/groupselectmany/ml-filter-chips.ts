/// <mls fileReference="_102040_/l2/molecules/groupselectmany/ml-filter-chips.ts" enhancement="_102020_/l2/enhancementAura"/>
// =============================================================================
// FILTER CHIPS MOLECULE
// =============================================================================
// Skill Group: groupSelectMany
// This molecule does NOT contain business logic.
import { html, nothing, TemplateResult } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { propertyDataSource } from '/_102029_/l2/collabDecorators.js';
import { MoleculeAuraElement } from '/_102033_/l2/moleculeBase.js';
import { cn } from '/_102033_/l2/shared/molecules/cn.js';

/// **collab_i18n_start**
const message_en = {
  clear: 'Clear',
  clearLabel: 'Clear all filters',
  empty: 'No filters available',
  noResults: 'No filter found',
  loading: 'Loading...',
  search: 'Search filters...',
  viewEmpty: '—',
};
type MessageType = typeof message_en;
const messages: Record<string, MessageType> = {
  en: message_en,
  pt: {
    clear: 'Limpar',
    clearLabel: 'Limpar todos os filtros',
    empty: 'Nenhum filtro disponível',
    noResults: 'Nenhum filtro encontrado',
    loading: 'Carregando...',
    search: 'Buscar filtros...',
    viewEmpty: '—',
  },
};
/// **collab_i18n_end**

interface ChipItem {
  value: string;
  label: string;
  text: string;
  disabled: boolean;
  cls: string;
  group: string;
  groupCls: string;
}

@customElement('groupselectmany--ml-filter-chips')
export class MlFilterChipsMolecule extends MoleculeAuraElement {
  static idCounter = 0;
  private uid = `filter-chips-${MlFilterChipsMolecule.idCounter++}`;
  private msg: MessageType = messages.en;

  // ===========================================================================
  // SLOT TAGS
  // ===========================================================================
  slotTags = ['Label', 'Helper', 'Trigger', 'Item', 'Group', 'Empty'];

  // ===========================================================================
  // PROPERTIES — From Contract
  // ===========================================================================
  @propertyDataSource({ type: String })
  value: string = '';

  @propertyDataSource({ type: String })
  error: string = '';

  @propertyDataSource({ type: String })
  name: string = '';

  @propertyDataSource({ type: String })
  placeholder: string = '';

  @propertyDataSource({ type: Boolean })
  searchable: boolean = false;

  @propertyDataSource({ type: Number, attribute: 'min-selection' })
  minSelection: number = 0;

  @propertyDataSource({ type: Number, attribute: 'max-selection' })
  maxSelection: number = 0;

  @propertyDataSource({ type: Boolean, attribute: 'is-editing' })
  isEditing: boolean = true;

  @propertyDataSource({ type: Boolean })
  disabled: boolean = false;

  @propertyDataSource({ type: Boolean })
  readonly: boolean = false;

  @propertyDataSource({ type: Boolean })
  required: boolean = false;

  @propertyDataSource({ type: Boolean })
  loading: boolean = false;

  // ===========================================================================
  // INTERNAL STATE
  // ===========================================================================
  @state()
  private searchQuery: string = '';

  // Value of the chip that holds the roving tab stop.
  @state()
  private focusValue: string | null = null;

  // ===========================================================================
  // STATE CHANGE HANDLER
  // ===========================================================================
  handleIcaStateChange(_key: string, _value: any) {
    this.requestUpdate();
  }

  // ===========================================================================
  // ITEMS
  // ===========================================================================
  private readItem(el: Element, group: string, groupCls: string): ChipItem | null {
    const value = el.getAttribute('value');
    if (value === null) return null;
    const label = el.innerHTML.trim();
    return {
      value,
      label,
      text: (el.textContent || '').trim(),
      disabled: el.hasAttribute('disabled'),
      cls: el.getAttribute('data-class') || '',
      group,
      groupCls,
    };
  }

  // Standalone items first, then grouped items in document order.
  private getAllItems(): ChipItem[] {
    const items: ChipItem[] = [];
    for (const el of this.getSlots('Item').filter(el => !el.closest('Group'))) {
      const item = this.readItem(el, '', '');
      if (item) items.push(item);
    }
    for (const groupEl of this.getSlots('Group')) {
      const label = groupEl.getAttribute('label') || '';
      const cls = groupEl.getAttribute('data-class') || '';
      for (const el of Array.from(groupEl.querySelectorAll('Item'))) {
        const item = this.readItem(el, label, cls);
        if (item) items.push(item);
      }
    }
    return items;
  }

  private getVisibleItems(all: ChipItem[]): ChipItem[] {
    const query = this.searchQuery.trim().toLowerCase();
    if (!this.searchable || !query) return all;
    return all.filter(item => item.text.toLowerCase().includes(query));
  }

  private getSelected(): string[] {
    return (this.value || '').split(',').map(v => v.trim()).filter(Boolean);
  }

  // ===========================================================================
  // EVENT HANDLERS
  // ===========================================================================
  private canInteract(): boolean {
    return this.isEditing && !this.disabled && !this.readonly && !this.loading;
  }

  // A limit of one makes the chips a single choice: a new chip replaces the current one.
  private isSingleChoice(): boolean {
    return this.maxSelection === 1;
  }

  private isBlocked(item: ChipItem, selected: Set<string>): boolean {
    if (item.disabled) return true;
    if (this.isSingleChoice()) return false;
    return !selected.has(item.value) && this.maxSelection > 0 && selected.size >= this.maxSelection;
  }

  // The value keeps the items' order, whatever order they were clicked in.
  private commit(next: Set<string>) {
    const ordered = this.getAllItems().map(i => i.value).filter(v => next.has(v));
    const value = ordered.join(',');
    if (value === this.value) return;
    this.value = value;
    this.dispatchEvent(new CustomEvent('change', {
      bubbles: true,
      composed: true,
      detail: { value: this.value },
    }));
  }

  private toggle(item: ChipItem) {
    if (!this.canInteract()) return;
    const selected = new Set(this.getSelected());
    if (this.isBlocked(item, selected)) return;
    if (selected.has(item.value)) selected.delete(item.value);
    else {
      if (this.isSingleChoice()) {
        // A disabled chip keeps its state, so it is never the one replaced.
        const locked = new Set(this.getAllItems().filter(i => i.disabled).map(i => i.value));
        for (const v of [...selected]) if (!locked.has(v)) selected.delete(v);
      }
      selected.add(item.value);
    }
    this.focusValue = item.value;
    this.commit(selected);
  }

  private clearAll() {
    if (!this.canInteract()) return;
    // Disabled chips keep their state: the page decided they cannot be changed.
    const locked = new Set(this.getAllItems().filter(i => i.disabled).map(i => i.value));
    const kept = new Set(this.getSelected().filter(v => locked.has(v)));
    this.commit(kept);
    // The clear button disappears with the selection, so focus moves to the chip set.
    this.updateComplete.then(() => this.querySelector<HTMLElement>('[role="option"][tabindex="0"]')?.focus());
  }

  private handleChipKeyDown(e: KeyboardEvent, visible: ChipItem[], index: number) {
    let next = -1;
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        next = (index + 1) % visible.length;
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        next = (index - 1 + visible.length) % visible.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = visible.length - 1;
        break;
      case ' ':
      case 'Enter':
        e.preventDefault();
        this.toggle(visible[index]);
        return;
      default:
        return;
    }
    e.preventDefault();
    this.focusValue = visible[next].value;
    this.updateComplete.then(() => {
      this.querySelector<HTMLElement>(`#${CSS.escape(this.optionId(visible[next].value))}`)?.focus();
    });
  }

  private handleFocusIn(e: FocusEvent) {
    const from = e.relatedTarget as Node | null;
    if (from && this.contains(from)) return;
    this.dispatchEvent(new CustomEvent('focus', { bubbles: true, composed: true }));
  }

  private handleFocusOut(e: FocusEvent) {
    const to = e.relatedTarget as Node | null;
    if (to && this.contains(to)) return;
    this.dispatchEvent(new CustomEvent('blur', { bubbles: true, composed: true }));
  }

  private handleSearchInput(e: Event) {
    e.stopPropagation();
    this.searchQuery = (e.target as HTMLInputElement).value;
  }

  private optionId(value: string): string {
    return `${this.uid}-opt-${value.replace(/[^\w-]/g, '_')}`;
  }

  // ===========================================================================
  // RENDER PARTS
  // ===========================================================================
  private renderLabel(): TemplateResult {
    if (!this.hasSlot('Label')) return html``;
    return html`
      <span id=${`${this.uid}-label`} class="${cn('ml-label text-sm', this.getSlotClass('Label'))}">
        ${unsafeHTML(this.getSlotContent('Label'))}
        ${this.required && this.isEditing ? html`<span class="ml-error-text" aria-hidden="true"> *</span>` : html``}
      </span>
    `;
  }

  private renderChip(item: ChipItem, selected: Set<string>, visible: ChipItem[], index: number, tabStop: string | null): TemplateResult {
    const isSelected = selected.has(item.value);
    const blocked = this.isBlocked(item, selected);
    const interactive = this.canInteract();
    return html`
      <div
        id=${this.optionId(item.value)}
        role="option"
        aria-selected=${isSelected ? 'true' : 'false'}
        aria-disabled=${blocked || !interactive ? 'true' : 'false'}
        tabindex=${item.value === tabStop && !this.disabled && !this.loading ? '0' : '-1'}
        class="${cn(
          'ml-chip inline-flex select-none items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition',
          isSelected ? 'ml-chip-selected' : '',
          blocked ? 'ml-chip-blocked' : (interactive ? 'cursor-pointer' : ''),
          item.cls,
        )}"
        @click=${() => this.toggle(item)}
        @keydown=${(e: KeyboardEvent) => this.handleChipKeyDown(e, visible, index)}
        @focus=${() => { this.focusValue = item.value; }}
      >
        ${isSelected
          ? html`<svg class="ml-chip-check h-3.5 w-3.5 shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z" clip-rule="evenodd"></path></svg>`
          : html``}
        <span class="truncate">${unsafeHTML(item.label)}</span>
      </div>
    `;
  }

  private renderChips(all: ChipItem[], selected: Set<string>): TemplateResult {
    const visible = this.getVisibleItems(all);
    if (all.length === 0) {
      return html`<div class="${cn('ml-chip-empty py-1 text-sm', this.getSlotClass('Empty'))}">${unsafeHTML(this.hasSlot('Empty') ? this.getSlotContent('Empty') : this.msg.empty)}</div>`;
    }
    if (visible.length === 0) {
      return html`<div class="${cn('ml-chip-empty py-1 text-sm', this.getSlotClass('Empty'))}">${unsafeHTML(this.hasSlot('Empty') ? this.getSlotContent('Empty') : this.msg.noResults)}</div>`;
    }
    // One tab stop for the whole set: the last focused chip, else the first selected, else the first chip.
    const tabStop = visible.some(i => i.value === this.focusValue)
      ? this.focusValue
      : (visible.find(i => selected.has(i.value)) || visible[0]).value;
    const hasError = !!this.error;
    const describedBy = hasError ? `${this.uid}-error` : (this.hasSlot('Helper') ? `${this.uid}-helper` : '');
    let lastGroup = '';
    return html`
      <div
        role="listbox"
        aria-multiselectable="true"
        aria-orientation="horizontal"
        aria-labelledby=${this.hasSlot('Label') ? `${this.uid}-label` : nothing}
        aria-describedby=${describedBy || nothing}
        aria-invalid=${hasError ? 'true' : 'false'}
        aria-required=${this.required ? 'true' : 'false'}
        aria-readonly=${this.readonly ? 'true' : 'false'}
        aria-disabled=${this.disabled ? 'true' : 'false'}
        class="flex flex-wrap items-center gap-2"
      >
        ${visible.map((item, index) => {
          const heading = item.group && item.group !== lastGroup
            ? html`<span class="${cn('ml-chip-group basis-full pt-1 text-xs font-semibold uppercase tracking-wider', item.groupCls)}" role="presentation">${item.group}</span>`
            : html``;
          lastGroup = item.group;
          return html`${heading}${this.renderChip(item, selected, visible, index, tabStop)}`;
        })}
      </div>
    `;
  }

  private renderSkeleton(): TemplateResult {
    return html`
      <div class="flex flex-wrap gap-2" aria-hidden="true">
        ${[16, 20, 12, 18].map(w => html`<span class="ml-skeleton h-7 animate-pulse rounded-full" style=${`width:${w * 0.25}rem`}></span>`)}
      </div>
      <span class="sr-only" aria-live="polite">${this.msg.loading}</span>
    `;
  }

  private renderHelperOrError(): TemplateResult {
    if (this.error) {
      return html`<p id=${`${this.uid}-error`} class="ml-error-text mt-1 text-xs">${unsafeHTML(String(this.error))}</p>`;
    }
    if (this.hasSlot('Helper')) {
      return html`<p id=${`${this.uid}-helper`} class="${cn('ml-helper mt-1 text-xs', this.getSlotClass('Helper'))}">${unsafeHTML(this.getSlotContent('Helper'))}</p>`;
    }
    return html``;
  }

  private renderView(all: ChipItem[], selected: Set<string>): TemplateResult {
    const chosen = all.filter(i => selected.has(i.value));
    return html`
      <div class="${cn('w-full', this.cssClass)}">
        ${this.hasSlot('Label') ? html`<div class="mb-1">${this.renderLabel()}</div>` : html``}
        ${chosen.length === 0
          ? html`<span class="ml-text text-sm">${this.msg.viewEmpty}</span>`
          : html`<div class="flex flex-wrap gap-1.5">${chosen.map(i => html`<span class="${cn('ml-chip ml-chip-selected inline-flex items-center rounded-full border px-3 py-1 text-sm', i.cls)}">${unsafeHTML(i.label)}</span>`)}</div>`}
      </div>
    `;
  }

  // ===========================================================================
  // RENDER
  // ===========================================================================
  render() {
    const lang = this.getMessageKey(messages);
    this.msg = messages[lang];
    const all = this.getAllItems();
    const selected = new Set(this.getSelected());

    if (!this.isEditing) return this.renderView(all, selected);

    const clearable = this.canInteract() && all.some(i => selected.has(i.value) && !i.disabled);
    return html`
      <div
        class="${cn('w-full', this.disabled ? 'ml-disabled' : '', this.cssClass)}"
        @focusin=${this.handleFocusIn}
        @focusout=${this.handleFocusOut}
      >
        <input type="hidden" name=${this.name} .value=${this.value || ''} />
        ${this.hasSlot('Label') || clearable
          ? html`
            <div class="mb-1.5 flex items-center justify-between gap-2">
              ${this.renderLabel()}
              ${clearable
                ? html`<button type="button" class="ml-chip-clear ml-auto text-xs font-medium" aria-label=${this.msg.clearLabel} @click=${this.clearAll}>${this.msg.clear}</button>`
                : html``}
            </div>`
          : html``}
        ${this.searchable && !this.loading
          ? html`<input
              type="search"
              class="ml-chip-search mb-2 w-full rounded-md border px-2 py-1 text-sm outline-none"
              placeholder=${this.placeholder || this.msg.search}
              aria-label=${this.placeholder || this.msg.search}
              .value=${this.searchQuery}
              ?disabled=${this.disabled}
              @input=${this.handleSearchInput}
              @change=${(e: Event) => e.stopPropagation()}
            />`
          : html``}
        ${this.loading ? this.renderSkeleton() : this.renderChips(all, selected)}
        ${this.renderHelperOrError()}
      </div>
    `;
  }
}
