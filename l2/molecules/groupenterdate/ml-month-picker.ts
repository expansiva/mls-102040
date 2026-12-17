/// <mls fileReference="_102040_/l2/molecules/groupenterdate/ml-month-picker.ts" enhancement="_102020_/l2/enhancementAura"/>
// =============================================================================
// MONTH PICKER MOLECULE
// =============================================================================
// Skill Group: enter + date
// This molecule does NOT contain business logic.
import { html, nothing, svg, render as litRender, TemplateResult } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { propertyDataSource } from '/_102029_/l2/collabDecorators.js';
import { MoleculeAuraElement } from '/_102033_/l2/moleculeBase.js';
import { cn } from '/_102033_/l2/shared/molecules/cn.js';

/// **collab_i18n_start**
const message_en = {
  placeholder: 'Select a month',
  clear: 'Clear',
  thisMonth: 'This month',
  previousYear: 'Previous year',
  nextYear: 'Next year',
  loading: 'Loading...',
  emptyView: '—',
};
type MessageType = typeof message_en;
const messages: Record<string, MessageType> = {
  en: message_en,
  pt: {
    placeholder: 'Selecione um mês',
    clear: 'Limpar',
    thisMonth: 'Este mês',
    previousYear: 'Ano anterior',
    nextYear: 'Próximo ano',
    loading: 'Carregando...',
    emptyView: '—',
  },
};
/// **collab_i18n_end**

@customElement('groupenterdate--ml-month-picker')
export class MlMonthPickerMolecule extends MoleculeAuraElement {
  static idCounter = 0;
  private uid = `month-picker-${MlMonthPickerMolecule.idCounter++}`;
  private msg: MessageType = messages.en;

  // ===========================================================================
  // SLOT TAGS
  // ===========================================================================
  slotTags = ['Label', 'Helper'];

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
  locale: string = '';

  @propertyDataSource({ type: String, attribute: 'min-date' })
  minDate: string = '';

  @propertyDataSource({ type: String, attribute: 'max-date' })
  maxDate: string = '';

  @propertyDataSource({ type: String })
  placeholder: string = '';

  @propertyDataSource({ type: Number, attribute: 'first-day-of-week' })
  firstDayOfWeek: number = 0;

  @propertyDataSource({ type: Boolean, attribute: 'show-week-numbers' })
  showWeekNumbers: boolean = false;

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
  private viewYear: number = new Date().getFullYear();

  // Month (0-11) holding keyboard focus inside the panel.
  @state()
  private focusedMonth: number = new Date().getMonth();

  protected portalContainer: HTMLDivElement | null = null;
  protected portalWidgetName = 'groupenterdate--ml-month-picker';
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
  // EVENT HANDLERS
  // ===========================================================================
  private handleToggle() {
    if (this.isOpen) this.closePanel(true);
    else this.openPanel();
  }

  private openPanel() {
    if (!this.isEditing || this.disabled || this.readonly || this.loading) return;
    const selected = this.parseMonth(this.value);
    const now = new Date();
    this.viewYear = selected ? selected.year : now.getFullYear();
    this.focusedMonth = selected ? selected.month : now.getMonth();
    this.clampViewToRange();
    this.isOpen = true;
    this.createPortal();
    // Move focus into the grid once the panel is rendered.
    this.focusMonthCell();
  }

  private closePanel(returnFocus: boolean) {
    this.isOpen = false;
    this.destroyPortal();
    if (returnFocus) this.querySelector<HTMLButtonElement>('button[aria-haspopup="dialog"]')?.focus();
  }

  private handleOutsideClick(e: MouseEvent) {
    if (!this.isOpen) return;
    const path = e.composedPath();
    if (!path.includes(this) && (!this.portalContainer || !path.includes(this.portalContainer))) {
      this.closePanel(false);
    }
  }

  private handleChangeYear(delta: number) {
    const next = this.viewYear + delta;
    if (!this.canShowYear(next)) return;
    this.viewYear = next;
  }

  private handleSelectMonth(month: number) {
    if (this.disabled || this.readonly || this.loading || !this.isEditing) return;
    if (this.isMonthDisabled(this.viewYear, month)) return;
    this.commit(this.toIso(this.viewYear, month));
    this.closePanel(true);
  }

  private handleThisMonth() {
    const now = new Date();
    if (this.isMonthDisabled(now.getFullYear(), now.getMonth())) return;
    this.viewYear = now.getFullYear();
    this.handleSelectMonth(now.getMonth());
  }

  private handleClear() {
    if (this.disabled || this.readonly || this.loading || !this.isEditing) return;
    this.commit(null);
    this.closePanel(true);
  }

  private handleTriggerKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape' && this.isOpen) {
      e.preventDefault();
      this.closePanel(true);
      return;
    }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !this.isOpen) {
      e.preventDefault();
      this.openPanel();
    }
  }

  private handlePanelKeyDown(e: KeyboardEvent) {
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -3, ArrowDown: 3 };
    if (e.key in moves) {
      e.preventDefault();
      this.moveFocus(moves[e.key]);
    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      this.handleChangeYear(e.key === 'PageUp' ? -1 : 1);
      this.focusMonthCell();
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      this.focusedMonth = e.key === 'Home' ? 0 : 11;
      this.focusMonthCell();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      this.closePanel(true);
    } else if (e.key === 'Tab') {
      this.closePanel(false);
    }
  }

  // ===========================================================================
  // HELPERS
  // ===========================================================================
  private commit(next: string | null) {
    if ((this.value || null) === next) return;
    this.value = next;
    this.dispatchEvent(new CustomEvent('change', {
      bubbles: true,
      composed: true,
      detail: { value: this.value },
    }));
  }

  private moveFocus(delta: number) {
    let month = this.focusedMonth + delta;
    if (month < 0 && this.canShowYear(this.viewYear - 1)) {
      this.viewYear -= 1;
      month += 12;
    } else if (month > 11 && this.canShowYear(this.viewYear + 1)) {
      this.viewYear += 1;
      month -= 12;
    }
    this.focusedMonth = Math.min(11, Math.max(0, month));
    this.focusMonthCell();
  }

  private focusMonthCell() {
    this.updateComplete.then(() => {
      if (this.portalContainer) this.renderPortalContent();
      this.portalContainer?.querySelector<HTMLButtonElement>(`[data-month="${this.focusedMonth}"]`)?.focus();
    });
  }

  // Any day of the month is accepted on input; the month is what matters.
  private parseMonth(value: string | null | undefined): { year: number; month: number } | null {
    const match = /^(\d{4})-(\d{2})(?:-\d{2})?$/.exec(String(value ?? ''));
    if (!match) return null;
    const month = Number(match[2]) - 1;
    if (month < 0 || month > 11) return null;
    return { year: Number(match[1]), month };
  }

  // The stored value is always the first day of the month.
  private toIso(year: number, month: number): string {
    return `${String(year).padStart(4, '0')}-${String(month + 1).padStart(2, '0')}-01`;
  }

  private lastDayIso(year: number, month: number): string {
    const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return `${String(year).padStart(4, '0')}-${String(month + 1).padStart(2, '0')}-${String(last).padStart(2, '0')}`;
  }

  // A month is selectable when any of its days is inside [minDate, maxDate].
  private isMonthDisabled(year: number, month: number): boolean {
    if (this.minDate && this.lastDayIso(year, month) < this.minDate) return true;
    if (this.maxDate && this.toIso(year, month) > this.maxDate) return true;
    return false;
  }

  private canShowYear(year: number): boolean {
    for (let month = 0; month < 12; month++) {
      if (!this.isMonthDisabled(year, month)) return true;
    }
    return false;
  }

  private clampViewToRange() {
    const min = this.parseMonth(this.minDate);
    const max = this.parseMonth(this.maxDate);
    if (min && this.viewYear < min.year) this.viewYear = min.year;
    if (max && this.viewYear > max.year) this.viewYear = max.year;
  }

  private formatMonthYear(value: string | null): string {
    const parsed = this.parseMonth(value);
    if (!parsed) return '';
    const text = new Intl.DateTimeFormat(this.locale || 'en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
      .format(new Date(Date.UTC(parsed.year, parsed.month, 1)));
    return text.charAt(0).toUpperCase() + text.slice(1);
  }

  private getShortMonthNames(): string[] {
    const fmt = new Intl.DateTimeFormat(this.locale || 'en-US', { month: 'short', timeZone: 'UTC' });
    return Array.from({ length: 12 }, (_, month) => {
      const text = fmt.format(new Date(Date.UTC(2026, month, 1))).replace('.', '');
      return text.charAt(0).toUpperCase() + text.slice(1);
    });
  }

  private hasError(): boolean {
    return String(this.error || '').length > 0;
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
    const trigger = this.querySelector('button[aria-haspopup="dialog"]') as HTMLElement | null;
    const panel = this.portalContainer.querySelector<HTMLElement>('.ml-month-panel');
    if (!trigger || !panel) return;
    const rect = trigger.getBoundingClientRect();
    const viewportWidth = document.documentElement.clientWidth;
    const viewportHeight = document.documentElement.clientHeight;
    const panelRect = panel.getBoundingClientRect();
    const below = rect.bottom + 4;
    const openAbove = below + panelRect.height > viewportHeight && rect.top - 4 - panelRect.height >= 0;
    Object.assign(this.portalContainer.style, {
      position: 'fixed',
      zIndex: '9999',
      top: `${openAbove ? rect.top - 4 - panelRect.height : below}px`,
      left: `${Math.max(0, Math.min(rect.left, viewportWidth - panelRect.width))}px`,
    } satisfies Partial<CSSStyleDeclaration>);
  }

  private renderPortalContent() {
    if (!this.portalContainer) return;
    litRender(this.getPortalTemplate(), this.portalContainer, { host: this });
  }

  protected getPortalTemplate(): TemplateResult {
    const names = this.getShortMonthNames();
    const selected = this.parseMonth(this.value);
    const now = new Date();
    const canPrev = this.canShowYear(this.viewYear - 1);
    const canNext = this.canShowYear(this.viewYear + 1);
    const thisMonthDisabled = this.isMonthDisabled(now.getFullYear(), now.getMonth());
    return html`
      <div
        class="ml-month-panel w-72 rounded-lg border p-3"
        role="dialog"
        aria-modal="true"
        aria-labelledby=${`${this.uid}-year`}
        @keydown=${this.handlePanelKeyDown}
      >
        <div class="mb-3 flex items-center justify-between">
          <button
            type="button"
            class="${cn('ml-month-nav rounded-md border p-2', canPrev ? '' : 'ml-disabled')}"
            ?disabled=${!canPrev}
            aria-label=${this.msg.previousYear}
            @click=${() => this.handleChangeYear(-1)}
          >
            ${svg`<svg viewBox="0 0 20 20" fill="currentColor" class="h-4 w-4"><path d="M12.7 15.3a1 1 0 0 1-1.4 0l-5-5a1 1 0 0 1 0-1.4l5-5a1 1 0 0 1 1.4 1.4L8.4 9l4.3 4.3a1 1 0 0 1 0 1.4z"></path></svg>`}
          </button>
          <span id=${`${this.uid}-year`} class="ml-text text-sm font-semibold tabular-nums" aria-live="polite">${this.viewYear}</span>
          <button
            type="button"
            class="${cn('ml-month-nav rounded-md border p-2', canNext ? '' : 'ml-disabled')}"
            ?disabled=${!canNext}
            aria-label=${this.msg.nextYear}
            @click=${() => this.handleChangeYear(1)}
          >
            ${svg`<svg viewBox="0 0 20 20" fill="currentColor" class="h-4 w-4"><path d="M7.3 4.7a1 1 0 0 1 1.4 0l5 5a1 1 0 0 1 0 1.4l-5 5a1 1 0 1 1-1.4-1.4L11.6 10 7.3 5.7a1 1 0 0 1 0-1.4z"></path></svg>`}
          </button>
        </div>
        <div class="grid grid-cols-3 gap-2" role="grid">
          ${names.map((label, month) => {
            const isSelected = !!selected && selected.year === this.viewYear && selected.month === month;
            const isCurrent = now.getFullYear() === this.viewYear && now.getMonth() === month;
            const disabled = this.isMonthDisabled(this.viewYear, month);
            return html`
              <button
                type="button"
                data-month=${month}
                role="gridcell"
                class="${cn(
                  'ml-month-cell rounded-md border px-2 py-2 text-sm transition',
                  isSelected ? 'ml-month-cell-selected' : '',
                  !isSelected && isCurrent ? 'ml-month-cell-current' : '',
                  disabled ? 'ml-month-cell-disabled' : '',
                )}"
                tabindex=${month === this.focusedMonth ? '0' : '-1'}
                ?disabled=${disabled}
                aria-selected=${isSelected ? 'true' : 'false'}
                aria-disabled=${disabled ? 'true' : 'false'}
                @focus=${() => { this.focusedMonth = month; }}
                @click=${() => this.handleSelectMonth(month)}
              >${label}</button>
            `;
          })}
        </div>
        <div class="mt-3 flex items-center justify-between">
          <button
            type="button"
            class="${cn('ml-month-action text-xs font-medium', thisMonthDisabled ? 'ml-disabled' : '')}"
            ?disabled=${thisMonthDisabled}
            @click=${this.handleThisMonth}
          >${this.msg.thisMonth}</button>
          <button type="button" class="ml-month-action text-xs" @click=${this.handleClear}>${this.msg.clear}</button>
        </div>
      </div>
    `;
  }

  // ===========================================================================
  // RENDER PARTS
  // ===========================================================================
  private renderLabel(): TemplateResult {
    if (!this.hasSlot('Label')) return html``;
    return html`
      <label id=${`${this.uid}-label`} class="${cn('ml-label mb-1 block text-sm', this.getSlotClass('Label'))}">
        ${unsafeHTML(this.getSlotContent('Label'))}
        ${this.required && this.isEditing ? html`<span class="ml-error-text" aria-hidden="true"> *</span>` : html``}
      </label>
    `;
  }

  private renderHelperOrError(): TemplateResult {
    if (this.hasError()) {
      return html`<p id=${`${this.uid}-error`} class="ml-error-text mt-1 text-xs">${unsafeHTML(this.error)}</p>`;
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

    if (!this.isEditing) {
      return html`
        <div class="${cn('w-full', this.cssClass)}">
          ${this.renderLabel()}
          <p class="ml-text text-sm">${this.formatMonthYear(this.value) || this.msg.emptyView}</p>
        </div>
      `;
    }

    const hasError = this.hasError();
    const shown = this.formatMonthYear(this.value);
    const describedBy = hasError ? `${this.uid}-error` : (this.hasSlot('Helper') ? `${this.uid}-helper` : '');
    return html`
      <div class="${cn('relative w-full', this.cssClass)}">
        ${this.renderLabel()}
        <input type="hidden" name=${this.name} .value=${this.value || ''} />
        <button
          type="button"
          class="${cn(
            'ml-month-trigger flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition',
            hasError ? 'ml-month-trigger-error' : '',
            this.disabled || this.loading ? 'ml-disabled' : '',
          )}"
          aria-haspopup="dialog"
          aria-expanded=${this.isOpen ? 'true' : 'false'}
          aria-labelledby=${this.hasSlot('Label') ? `${this.uid}-label` : nothing}
          aria-describedby=${describedBy || nothing}
          aria-invalid=${hasError ? 'true' : 'false'}
          aria-required=${this.required ? 'true' : 'false'}
          ?disabled=${this.disabled || this.loading}
          @click=${this.handleToggle}
          @keydown=${this.handleTriggerKeyDown}
          @focus=${() => this.dispatchEvent(new CustomEvent('focus', { bubbles: true, composed: true }))}
          @blur=${() => this.dispatchEvent(new CustomEvent('blur', { bubbles: true, composed: true }))}
        >
          <span class=${shown ? 'ml-text' : 'ml-text-muted'}>${shown || this.placeholder || this.msg.placeholder}</span>
          ${this.loading
            ? html`<span class="inline-block h-4 w-4 animate-spin rounded-full border-2 ml-spinner" aria-hidden="true"></span>`
            : html`<span class="ml-text-muted" aria-hidden="true">${svg`<svg viewBox="0 0 20 20" fill="currentColor" class="h-4 w-4"><path d="M6 2a1 1 0 0 1 1 1v1h6V3a1 1 0 1 1 2 0v1h1a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h1V3a1 1 0 0 1 1-1zm10 7H4v7h12V9z"></path></svg>`}</span>`}
        </button>
        ${this.loading ? html`<span class="sr-only" aria-live="polite">${this.msg.loading}</span>` : html``}
        ${this.renderHelperOrError()}
      </div>
    `;
  }
}
