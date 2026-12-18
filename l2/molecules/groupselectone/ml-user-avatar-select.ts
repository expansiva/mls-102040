/// <mls fileReference="_102040_/l2/molecules/groupselectone/ml-user-avatar-select.ts" enhancement="_102020_/l2/enhancementAura"/>
// =============================================================================
// USER AVATAR SELECT MOLECULE
// =============================================================================
// Skill Group: groupSelectOne
// This molecule does NOT contain business logic.
import { html, nothing, render as litRender, TemplateResult } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { propertyDataSource } from '/_102029_/l2/collabDecorators.js';
import { MoleculeAuraElement } from '/_102033_/l2/moleculeBase.js';
import { cn } from '/_102033_/l2/shared/molecules/cn.js';

/// **collab_i18n_start**
const message_en = {
  placeholder: 'Select a person',
  noResults: 'No one found',
  loading: 'Loading...',
  searchPlaceholder: 'Search...',
  noSelection: '—',
};
type MessageType = typeof message_en;
const messages: Record<string, MessageType> = {
  en: message_en,
  pt: {
    placeholder: 'Selecione uma pessoa',
    noResults: 'Ninguém encontrado',
    loading: 'Carregando...',
    searchPlaceholder: 'Buscar...',
    noSelection: '—',
  },
};
/// **collab_i18n_end**

interface PersonItem {
  value: string;
  // Name markup: the Item content without its <img> and <small>.
  label: string;
  // Secondary line from the Item's <small> (role, team, e-mail).
  detail: string;
  photo: string;
  photoAlt: string;
  // Plain name, for initials.
  name: string;
  // Plain name and detail, for search.
  text: string;
  disabled: boolean;
  cls: string;
  group: string;
  groupCls: string;
}

@customElement('groupselectone--ml-user-avatar-select')
export class MlUserAvatarSelectMolecule extends MoleculeAuraElement {
  static idCounter = 0;
  private uid = `user-avatar-select-${MlUserAvatarSelectMolecule.idCounter++}`;
  private msg: MessageType = messages.en;

  // ===========================================================================
  // SLOT TAGS
  // ===========================================================================
  slotTags = ['Label', 'Helper', 'Trigger', 'Item', 'Group', 'Empty'];

  // ===========================================================================
  // PROPERTIES — From Contract
  // ===========================================================================
  @propertyDataSource({ type: String })
  value: string | null = null;

  @propertyDataSource({ type: String })
  error: string = '';

  @propertyDataSource({ type: String })
  name: string = '';

  @propertyDataSource({ type: String })
  placeholder: string = '';

  @propertyDataSource({ type: Boolean })
  searchable: boolean = false;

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
  private isOpen: boolean = false;

  @state()
  private searchQuery: string = '';

  // Index into the selectable (filtered, enabled) items.
  @state()
  private activeIndex: number = -1;

  protected portalContainer: HTMLDivElement | null = null;
  protected portalWidgetName = 'groupselectone--ml-user-avatar-select';
  private boundUpdatePosition: () => void = this.updatePanelPosition.bind(this);
  private boundOutsideClick: (e: MouseEvent) => void = this.handleOutsideClick.bind(this);

  // ===========================================================================
  // LIFECYCLE
  // ===========================================================================
  connectedCallback() {
    super.connectedCallback();
    document.addEventListener('mousedown', this.boundOutsideClick);
  }

  disconnectedCallback() {
    document.removeEventListener('mousedown', this.boundOutsideClick);
    this.destroyPortal();
    super.disconnectedCallback();
  }

  updated(changedProps: Map<string, unknown>) {
    super.updated(changedProps);
    if (changedProps.has('isEditing') && !this.isEditing && this.isOpen) this.closePanel(false);
    if (this.isOpen && this.portalContainer) {
      this.renderPortalContent();
      this.updatePanelPosition();
    }
  }

  // ===========================================================================
  // STATE CHANGE HANDLER
  // ===========================================================================
  handleIcaStateChange(key: string, value: any) {
    if (this.getAttribute('is-editing') === `{{${key}}}` && value === false && this.isOpen) {
      this.closePanel(false);
    }
    this.requestUpdate();
  }

  // ===========================================================================
  // ITEMS
  // ===========================================================================
  private readItem(el: Element, group: string, groupCls: string): PersonItem | null {
    const value = el.getAttribute('value');
    if (value === null) return null;
    const clone = el.cloneNode(true) as Element;
    const img = clone.querySelector('img');
    const small = clone.querySelector('small');
    img?.remove();
    small?.remove();
    const name = (clone.textContent || '').trim();
    return {
      value,
      label: clone.innerHTML.trim(),
      detail: small ? small.innerHTML.trim() : '',
      photo: img?.getAttribute('src') || '',
      photoAlt: img?.getAttribute('alt') || '',
      name,
      text: `${name} ${(small?.textContent || '').trim()}`.trim(),
      disabled: el.hasAttribute('disabled'),
      cls: el.getAttribute('data-class') || '',
      group,
      groupCls,
    };
  }

  // Standalone items first, then grouped items in document order.
  private getAllItems(): PersonItem[] {
    const items: PersonItem[] = [];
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

  private getFilteredItems(): PersonItem[] {
    const all = this.getAllItems();
    const query = this.searchQuery.trim().toLowerCase();
    if (!this.searchable || !query) return all;
    return all.filter(item => item.text.toLowerCase().includes(query));
  }

  private getSelectableItems(): PersonItem[] {
    return this.getFilteredItems().filter(item => !item.disabled);
  }

  private findItem(value: string | null): PersonItem | undefined {
    if (value === null || value === undefined) return undefined;
    return this.getAllItems().find(item => item.value === value);
  }

  // ===========================================================================
  // EVENT HANDLERS
  // ===========================================================================
  private canInteract(): boolean {
    return this.isEditing && !this.disabled && !this.readonly && !this.loading;
  }

  private handleTriggerClick() {
    if (this.isOpen) this.closePanel(true);
    else this.openPanel();
  }

  private openPanel() {
    if (!this.canInteract()) return;
    this.searchQuery = '';
    const selectable = this.getSelectableItems();
    this.activeIndex = Math.max(0, selectable.findIndex(item => item.value === this.value));
    this.isOpen = true;
    this.createPortal();
    if (this.searchable) {
      this.updateComplete.then(() => this.portalContainer?.querySelector<HTMLInputElement>('input')?.focus());
    }
  }

  private closePanel(returnFocus: boolean) {
    this.isOpen = false;
    this.searchQuery = '';
    this.activeIndex = -1;
    this.destroyPortal();
    if (returnFocus) this.querySelector<HTMLButtonElement>('button[role="combobox"]')?.focus();
  }

  private handleSelect(item: PersonItem) {
    if (!this.canInteract() || item.disabled) return;
    const changed = this.value !== item.value;
    this.value = item.value;
    this.closePanel(true);
    if (!changed) return;
    this.dispatchEvent(new CustomEvent('change', {
      bubbles: true,
      composed: true,
      detail: { value: this.value },
    }));
  }

  private handleOutsideClick(e: MouseEvent) {
    if (!this.isOpen) return;
    const path = e.composedPath();
    if (!path.includes(this) && (!this.portalContainer || !path.includes(this.portalContainer))) {
      this.closePanel(false);
    }
  }

  // Shared by the trigger and the search field, so the list is driven from either.
  private handleKeyDown(e: KeyboardEvent) {
    const selectable = this.getSelectableItems();
    if (!this.isOpen) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault();
        this.openPanel();
      }
      return;
    }
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (selectable.length) this.activeIndex = (this.activeIndex + 1) % selectable.length;
        break;
      case 'ArrowUp':
        e.preventDefault();
        if (selectable.length) this.activeIndex = (this.activeIndex - 1 + selectable.length) % selectable.length;
        break;
      case 'Home':
        e.preventDefault();
        this.activeIndex = 0;
        break;
      case 'End':
        e.preventDefault();
        this.activeIndex = selectable.length - 1;
        break;
      case 'Enter':
        e.preventDefault();
        if (selectable[this.activeIndex]) this.handleSelect(selectable[this.activeIndex]);
        break;
      case ' ':
        if (this.searchable) return;
        e.preventDefault();
        if (selectable[this.activeIndex]) this.handleSelect(selectable[this.activeIndex]);
        break;
      case 'Escape':
        e.preventDefault();
        this.closePanel(true);
        break;
      case 'Tab':
        this.closePanel(false);
        break;
    }
  }

  private handleSearchInput(e: Event) {
    e.stopPropagation();
    this.searchQuery = (e.target as HTMLInputElement).value;
    this.activeIndex = 0;
  }

  // ===========================================================================
  // PORTAL
  // ===========================================================================
  private createPortal() {
    if (this.portalContainer) return;
    this.portalContainer = document.createElement('div');
    if (this.portalWidgetName) this.portalContainer.setAttribute('data-widget', this.portalWidgetName);
    document.body.appendChild(this.portalContainer);
    this.renderPortalContent();
    this.updatePanelPosition();
    window.addEventListener('scroll', this.boundUpdatePosition, true);
    window.addEventListener('resize', this.boundUpdatePosition);
  }

  private destroyPortal() {
    if (!this.portalContainer) return;
    window.removeEventListener('scroll', this.boundUpdatePosition, true);
    window.removeEventListener('resize', this.boundUpdatePosition);
    this.portalContainer.remove();
    this.portalContainer = null;
  }

  private updatePanelPosition() {
    if (!this.portalContainer) return;
    const trigger = this.querySelector('button[role="combobox"]') as HTMLElement | null;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const panel = this.portalContainer.firstElementChild as HTMLElement | null;
    const height = panel?.getBoundingClientRect().height ?? 0;
    const viewportHeight = document.documentElement.clientHeight;
    const openAbove = rect.bottom + 4 + height > viewportHeight && rect.top - 4 - height >= 0;
    Object.assign(this.portalContainer.style, {
      position: 'fixed',
      zIndex: '9999',
      top: `${openAbove ? rect.top - 4 - height : rect.bottom + 4}px`,
      left: `${rect.left}px`,
      width: `${rect.width}px`,
    } satisfies Partial<CSSStyleDeclaration>);
  }

  private renderPortalContent() {
    if (!this.portalContainer) return;
    litRender(this.getPortalTemplate(), this.portalContainer, { host: this });
  }

  protected getPortalTemplate(): TemplateResult {
    const filtered = this.getFilteredItems();
    const selectable = this.getSelectableItems();
    const active = selectable[this.activeIndex];
    let lastGroup = '';
    return html`
      <div class="ml-avatar-panel max-h-72 overflow-auto rounded-lg border py-1">
        ${this.searchable ? html`
          <div class="ml-avatar-search-container sticky top-0 border-b px-2 pb-2 pt-1">
            <input
              type="text"
              class="ml-avatar-search w-full rounded-md border px-2 py-1 text-sm outline-none"
              placeholder=${this.msg.searchPlaceholder}
              aria-controls=${`${this.uid}-list`}
              aria-activedescendant=${active ? `${this.uid}-opt-${active.value}` : nothing}
              .value=${this.searchQuery}
              @input=${this.handleSearchInput}
              @keydown=${this.handleKeyDown}
              @change=${(e: Event) => e.stopPropagation()}
            />
          </div>
        ` : html``}
        ${filtered.length === 0
          ? html`<div class="${cn('ml-avatar-empty px-3 py-4 text-center text-sm', this.getSlotClass('Empty'))}">${unsafeHTML(this.hasSlot('Empty') ? this.getSlotContent('Empty') : this.msg.noResults)}</div>`
          : html`
            <div id=${`${this.uid}-list`} role="listbox" aria-labelledby=${this.hasSlot('Label') ? `${this.uid}-label` : nothing}>
              ${filtered.map(item => {
                const header = item.group && item.group !== lastGroup
                  ? html`<div class="${cn('ml-avatar-group-label px-3 pb-1 pt-2 text-xs font-semibold uppercase tracking-wider', item.groupCls)}" role="presentation">${item.group}</div>`
                  : html``;
                lastGroup = item.group;
                const isSelected = item.value === this.value;
                const isActive = !!active && active.value === item.value;
                return html`
                  ${header}
                  <div
                    id=${`${this.uid}-opt-${item.value}`}
                    role="option"
                    aria-selected=${isSelected ? 'true' : 'false'}
                    aria-disabled=${item.disabled ? 'true' : 'false'}
                    class="${cn(
                      'ml-avatar-option flex cursor-pointer items-center justify-between gap-2 px-3 py-1.5',
                      isActive ? 'ml-avatar-option-active' : '',
                      item.disabled ? 'ml-avatar-option-disabled' : '',
                      item.cls,
                    )}"
                    @mousedown=${(e: Event) => e.preventDefault()}
                    @mouseenter=${() => { if (!item.disabled) this.activeIndex = selectable.indexOf(item); }}
                    @click=${() => this.handleSelect(item)}
                  >
                    ${this.renderPerson(item, true)}
                    ${isSelected ? html`<span class="ml-avatar-check" aria-hidden="true">✓</span>` : html``}
                  </div>
                `;
              })}
            </div>
          `}
      </div>
    `;
  }

  // ===========================================================================
  // RENDER PARTS
  // ===========================================================================
  // Initials from the first and last words of the name.
  private initials(name: string): string {
    const words = name.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w));
    if (words.length === 0) return '?';
    const first = Array.from(words[0])[0] || '';
    const last = words.length > 1 ? (Array.from(words[words.length - 1])[0] || '') : '';
    return (first + last).toLocaleUpperCase();
  }

  // A stable tone per person, so the same initials keep the same color everywhere.
  private tone(value: string): number {
    let hash = 0;
    for (const ch of value) hash = (hash * 31 + (ch.codePointAt(0) || 0)) >>> 0;
    return hash % 6;
  }

  private renderAvatar(item: PersonItem, size: 'sm' | 'md'): TemplateResult {
    const box = size === 'md' ? 'h-8 w-8 text-xs' : 'h-6 w-6 text-[10px]';
    if (item.photo) {
      return html`<img class="${cn('ml-avatar-photo shrink-0 rounded-full object-cover', box)}" src=${item.photo} alt=${item.photoAlt} loading="lazy" />`;
    }
    // The empty value is nobody (or everybody, in a filter): a neutral figure, not initials.
    if (item.value === '') {
      return html`<span class="${cn('ml-avatar-initials ml-avatar-none flex shrink-0 items-center justify-center rounded-full', box)}" aria-hidden="true"><svg class="ml-avatar-none-icon" viewBox="0 0 20 20" fill="currentColor"><path d="M10 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 8a7 7 0 0 1 14 0H3z"></path></svg></span>`;
    }
    return html`<span class="${cn('ml-avatar-initials flex shrink-0 items-center justify-center rounded-full font-semibold', `ml-avatar-tone-${this.tone(item.value)}`, box)}" aria-hidden="true">${this.initials(item.name)}</span>`;
  }

  // The list shows the secondary line; the trigger and view mode keep a single line.
  private renderPerson(item: PersonItem, withDetail: boolean): TemplateResult {
    const detail = withDetail && item.detail;
    return html`
      <span class="flex min-w-0 items-center gap-2">
        ${this.renderAvatar(item, detail ? 'md' : 'sm')}
        <span class="flex min-w-0 flex-col">
          <span class="ml-avatar-name truncate text-sm">${unsafeHTML(item.label)}</span>
          ${detail ? html`<span class="ml-avatar-detail truncate text-xs">${unsafeHTML(item.detail)}</span>` : html``}
        </span>
      </span>
    `;
  }

  private renderLabel(): TemplateResult {
    if (!this.hasSlot('Label')) return html``;
    return html`
      <label id=${`${this.uid}-label`} class="${cn('ml-label mb-1 block text-sm', this.getSlotClass('Label'))}">
        ${unsafeHTML(this.getSlotContent('Label'))}
        ${this.required && this.isEditing ? html`<span class="ml-error-text" aria-hidden="true"> *</span>` : html``}
      </label>
    `;
  }

  private renderTriggerContent(selected: PersonItem | undefined): TemplateResult {
    if (this.loading) {
      return html`<span class="ml-text-muted flex items-center gap-2 text-sm"><span class="ml-spinner inline-block h-4 w-4 animate-spin rounded-full border-2" aria-hidden="true"></span>${this.msg.loading}</span>`;
    }
    if (selected) return this.renderPerson(selected, false);
    if (this.hasSlot('Trigger')) {
      return html`<span class="${cn('ml-text-muted truncate text-sm', this.getSlotClass('Trigger'))}">${unsafeHTML(this.getSlotContent('Trigger'))}</span>`;
    }
    return html`<span class="ml-text-muted truncate text-sm">${this.placeholder || this.msg.placeholder}</span>`;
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

  // ===========================================================================
  // RENDER
  // ===========================================================================
  render() {
    const lang = this.getMessageKey(messages);
    this.msg = messages[lang];
    const selected = this.findItem(this.value);

    if (!this.isEditing) {
      return html`
        <div class="${cn('w-full', this.cssClass)}">
          ${this.renderLabel()}
          ${selected ? this.renderPerson(selected, false) : html`<span class="ml-text text-sm">${this.msg.noSelection}</span>`}
        </div>
      `;
    }

    const hasError = !!this.error;
    const describedBy = hasError ? `${this.uid}-error` : (this.hasSlot('Helper') ? `${this.uid}-helper` : '');
    const active = this.isOpen ? this.getSelectableItems()[this.activeIndex] : undefined;
    return html`
      <div class="${cn('relative w-full', this.cssClass)}">
        ${this.renderLabel()}
        <input type="hidden" name=${this.name} .value=${this.value ?? ''} />
        <button
          type="button"
          role="combobox"
          class="${cn(
            'ml-avatar-trigger flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition',
            hasError ? 'ml-avatar-trigger-error' : '',
            this.isOpen && !hasError ? 'ml-avatar-trigger-open' : '',
            this.disabled || this.loading ? 'ml-disabled' : '',
          )}"
          aria-haspopup="listbox"
          aria-expanded=${this.isOpen ? 'true' : 'false'}
          aria-controls=${this.isOpen ? `${this.uid}-list` : nothing}
          aria-activedescendant=${active && !this.searchable ? `${this.uid}-opt-${active.value}` : nothing}
          aria-labelledby=${this.hasSlot('Label') ? `${this.uid}-label` : nothing}
          aria-describedby=${describedBy || nothing}
          aria-invalid=${hasError ? 'true' : 'false'}
          aria-required=${this.required ? 'true' : 'false'}
          aria-readonly=${this.readonly ? 'true' : 'false'}
          ?disabled=${this.disabled || this.loading}
          @click=${this.handleTriggerClick}
          @keydown=${this.handleKeyDown}
          @focus=${() => this.dispatchEvent(new CustomEvent('focus', { bubbles: true, composed: true }))}
          @blur=${() => this.dispatchEvent(new CustomEvent('blur', { bubbles: true, composed: true }))}
        >
          ${this.renderTriggerContent(selected)}
          <svg class="${cn('ml-text-muted h-4 w-4 shrink-0 transition-transform', this.isOpen ? 'rotate-180' : '')}" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clip-rule="evenodd"></path></svg>
        </button>
        ${this.loading ? html`<span class="sr-only" aria-live="polite">${this.msg.loading}</span>` : html``}
        ${this.renderHelperOrError()}
      </div>
    `;
  }
}
