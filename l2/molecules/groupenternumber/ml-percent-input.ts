/// <mls fileReference="_102040_/l2/molecules/groupenternumber/ml-percent-input.ts" enhancement="_102020_/l2/enhancementAura"/>
// =============================================================================
// PERCENT INPUT MOLECULE
// =============================================================================
// Skill Group: enter + number
// This molecule does NOT contain business logic.
import { html, nothing, TemplateResult } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { propertyDataSource } from '/_102029_/l2/collabDecorators.js';
import { MoleculeAuraElement } from '/_102033_/l2/moleculeBase.js';
import { cn } from '/_102033_/l2/shared/molecules/cn.js';

/// **collab_i18n_start**
const message_en = {
  loading: 'Loading...',
  empty: '—',
};
type MessageType = typeof message_en;
const messages: Record<string, MessageType> = {
  en: message_en,
  pt: {
    loading: 'Carregando...',
    empty: '—',
  },
};
/// **collab_i18n_end**

@customElement('groupenternumber--ml-percent-input')
export class MlPercentInputMolecule extends MoleculeAuraElement {
  static idCounter = 0;
  private uid = `percent-input-${MlPercentInputMolecule.idCounter++}`;
  private msg: MessageType = messages.en;

  // ===========================================================================
  // SLOT TAGS
  // ===========================================================================
  slotTags = ['Label', 'Helper', 'Prefix', 'Suffix'];

  // ===========================================================================
  // PROPERTIES — From Contract
  // ===========================================================================
  @propertyDataSource({ type: Number })
  value: number | null = null;

  @propertyDataSource({ type: String })
  error: string = '';

  @propertyDataSource({ type: String })
  name: string = '';

  @propertyDataSource({ type: Number })
  min: number | null = null;

  @propertyDataSource({ type: Number })
  max: number | null = null;

  @propertyDataSource({ type: Number })
  step: number = 1;

  @propertyDataSource({ type: Number })
  decimals: number = 0;

  @propertyDataSource({ type: String })
  locale: string = '';

  @propertyDataSource({ type: String })
  placeholder: string = '';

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
  // Text currently shown in the input (derived from value, edited freely while focused).
  @state()
  private rawValue: string = '';

  private focused = false;

  // ===========================================================================
  // STATE CHANGE HANDLER
  // ===========================================================================
  handleIcaStateChange(key: string, value: any) {
    if (this.getAttribute('value') === `{{${key}}}` && !this.focused) {
      const num = this.toNumber(value);
      this.rawValue = num === null ? '' : this.formatToDisplay(num);
    }
    this.requestUpdate();
  }

  // ===========================================================================
  // LIFECYCLE
  // ===========================================================================
  updated(changedProps: Map<string, unknown>) {
    const configChanged = changedProps.has('decimals') || changedProps.has('locale');
    if ((changedProps.has('value') || configChanged) && !this.focused) {
      const num = this.toNumber(this.value);
      const next = num === null ? '' : this.formatToDisplay(num);
      if (next !== this.rawValue) this.rawValue = next;
    }
  }

  // ===========================================================================
  // EVENT HANDLERS
  // ===========================================================================
  private handleInput(e: Event) {
    e.stopPropagation();
    if (this.disabled || this.readonly || this.loading) return;
    this.rawValue = (e.target as HTMLInputElement).value;
    this.value = this.parseRawValue(this.rawValue);
    this.emit('input');
  }

  private handleKeyDown(e: KeyboardEvent) {
    if (this.disabled || this.readonly || this.loading) return;
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    const delta = (e.key === 'ArrowUp' ? 1 : -1) * (this.step || 1) * (e.shiftKey ? 10 : 1);
    const next = this.clamp(this.roundToDecimals((this.parseRawValue(this.rawValue) ?? 0) + delta));
    this.value = next;
    this.rawValue = this.formatToDisplay(next);
    this.emit('input');
    this.emit('change');
  }

  private handleBlur() {
    this.focused = false;
    this.dispatchEvent(new CustomEvent('blur', { bubbles: true, composed: true }));
    if (this.disabled || this.readonly || this.loading) return;
    const parsed = this.parseRawValue(this.rawValue);
    if (parsed === null) {
      this.value = null;
      this.rawValue = '';
      this.emit('change');
      return;
    }
    const next = this.clamp(this.roundToDecimals(parsed));
    this.value = next;
    this.rawValue = this.formatToDisplay(next);
    this.emit('change');
  }

  private handleFocus() {
    this.focused = true;
    if (this.disabled || this.readonly || this.loading) return;
    this.dispatchEvent(new CustomEvent('focus', { bubbles: true, composed: true }));
  }

  // ===========================================================================
  // HELPERS
  // ===========================================================================
  private emit(type: 'input' | 'change') {
    this.dispatchEvent(new CustomEvent(type, {
      bubbles: true,
      composed: true,
      detail: { value: this.value },
    }));
  }

  private toNumber(value: unknown): number | null {
    if (value === null || value === undefined || value === '') return null;
    const num = Number(value);
    return Number.isFinite(num) ? num : null;
  }

  private getSeparators(): { group: string; decimal: string } {
    try {
      const parts = new Intl.NumberFormat(this.locale || undefined).formatToParts(1000.1);
      return {
        group: parts.find(p => p.type === 'group')?.value || ',',
        decimal: parts.find(p => p.type === 'decimal')?.value || '.',
      };
    } catch {
      return { group: ',', decimal: '.' };
    }
  }

  // Accepts the locale's separators and ignores a typed % sign.
  private parseRawValue(raw: string): number | null {
    const trimmed = String(raw ?? '').replace(/%/g, '').trim();
    if (!trimmed) return null;
    const { group, decimal } = this.getSeparators();
    let normalized = trimmed.split(group).join('');
    if (decimal !== '.') normalized = normalized.split(decimal).join('.');
    let cleaned = normalized.replace(/[^0-9.-]/g, '');
    if (!cleaned) return null;
    if (cleaned.includes('-')) {
      cleaned = `-${cleaned.replace(/-/g, '')}`;
      if (cleaned === '-') return null;
    }
    const parts = cleaned.split('.');
    if (parts.length > 2) cleaned = `${parts[0]}.${parts.slice(1).join('')}`;
    const num = parseFloat(cleaned);
    return Number.isNaN(num) ? null : num;
  }

  private roundToDecimals(num: number): number {
    const factor = Math.pow(10, Math.max(0, this.decimals || 0));
    return Math.round(num * factor) / factor;
  }

  private clamp(num: number): number {
    let next = num;
    if (this.min !== null && this.min !== undefined && next < this.min) next = this.min;
    if (this.max !== null && this.max !== undefined && next > this.max) next = this.max;
    return next;
  }

  private formatToDisplay(num: number): string {
    const digits = Math.max(0, this.decimals || 0);
    try {
      return num.toLocaleString(this.locale || undefined, { minimumFractionDigits: digits, maximumFractionDigits: digits });
    } catch {
      return num.toFixed(digits);
    }
  }

  // Share of the bar: the value inside [min ?? 0, max ?? 100], capped to the bar ends.
  private getFillRatio(): number {
    const num = this.toNumber(this.value);
    if (num === null) return 0;
    const low = this.min ?? 0;
    const high = this.max ?? 100;
    if (high <= low) return 0;
    return Math.min(1, Math.max(0, (num - low) / (high - low)));
  }

  private hasError(): boolean {
    return String(this.error || '').length > 0;
  }

  // ===========================================================================
  // RENDER PARTS
  // ===========================================================================
  private renderLabel(): TemplateResult {
    if (!this.hasSlot('Label')) return html``;
    return html`
      <label id=${`${this.uid}-label`} for=${`${this.uid}-input`} class="${cn('mb-1 block text-sm ml-label', this.getSlotClass('Label'))}">
        ${unsafeHTML(this.getSlotContent('Label'))}
        ${this.required && this.isEditing ? html`<span class="ml-error-text" aria-hidden="true"> *</span>` : html``}
      </label>
    `;
  }

  private renderPrefix(): TemplateResult {
    if (!this.hasSlot('Prefix')) return html``;
    return html`<span class="${cn('flex items-center pl-3 text-sm ml-text-muted', this.getSlotClass('Prefix'))}">${unsafeHTML(this.getSlotContent('Prefix'))}</span>`;
  }

  private renderUnit(): TemplateResult {
    const content = this.hasSlot('Suffix') ? unsafeHTML(this.getSlotContent('Suffix')) : '%';
    return html`<span class="${cn('flex items-center border-l px-3 text-sm font-medium ml-percent-unit', this.hasSlot('Suffix') ? this.getSlotClass('Suffix') : '')}">${content}</span>`;
  }

  private renderHelperOrError(): TemplateResult {
    if (this.hasError()) {
      return html`<p id=${`${this.uid}-error`} class="mt-1 text-xs ml-error-text">${unsafeHTML(String(this.error))}</p>`;
    }
    if (this.hasSlot('Helper')) {
      return html`<p id=${`${this.uid}-helper`} class="${cn('mt-1 text-xs ml-helper', this.getSlotClass('Helper'))}">${unsafeHTML(this.getSlotContent('Helper'))}</p>`;
    }
    return html``;
  }

  private renderViewMode(): TemplateResult {
    const num = this.toNumber(this.value);
    const suffix = this.hasSlot('Suffix') ? unsafeHTML(this.getSlotContent('Suffix')) : '%';
    return html`
      <div class="${cn('w-full', this.cssClass)}">
        ${this.renderLabel()}
        <p class="text-sm tabular-nums ml-text">
          ${this.hasSlot('Prefix') ? html`<span class="ml-text-muted">${unsafeHTML(this.getSlotContent('Prefix'))}</span> ` : ''}
          ${num === null ? this.msg.empty : html`${this.formatToDisplay(num)}<span class="ml-text-muted">${suffix}</span>`}
        </p>
      </div>
    `;
  }

  private renderEditMode(): TemplateResult {
    const hasError = this.hasError();
    const isDisabled = this.disabled || this.loading;
    const describedBy = hasError ? `${this.uid}-error` : (this.hasSlot('Helper') ? `${this.uid}-helper` : '');
    const ratio = this.getFillRatio();
    return html`
      <div class="${cn('w-full', this.cssClass)}">
        ${this.renderLabel()}
        <div class="${cn(
          'flex flex-col overflow-hidden ml-input-container',
          hasError ? 'ml-input-container-error' : '',
          isDisabled ? 'ml-disabled' : '',
          this.readonly ? 'ml-input-container-readonly' : '',
        )}">
          <div class="flex items-stretch">
            ${this.renderPrefix()}
            <input
              id=${`${this.uid}-input`}
              class="min-w-0 flex-1 bg-transparent px-3 py-2 text-right text-sm tabular-nums outline-none ml-input"
              type="text"
              inputmode="decimal"
              autocomplete="off"
              .name=${this.name}
              .placeholder=${this.placeholder}
              .value=${this.rawValue}
              ?disabled=${isDisabled}
              ?readonly=${this.readonly}
              ?required=${this.required}
              aria-labelledby=${this.hasSlot('Label') ? `${this.uid}-label` : nothing}
              aria-describedby=${describedBy || nothing}
              aria-invalid=${hasError ? 'true' : 'false'}
              aria-required=${this.required ? 'true' : 'false'}
              @input=${this.handleInput}
              @keydown=${this.handleKeyDown}
              @blur=${this.handleBlur}
              @focus=${this.handleFocus}
              @change=${(e: Event) => e.stopPropagation()}
            />
            ${this.loading ? html`<span class="flex items-center pr-2"><span class="inline-block h-4 w-4 animate-spin rounded-full border-2 ml-spinner" aria-hidden="true"></span></span>` : html``}
            ${this.renderUnit()}
          </div>
          <div class="h-1 w-full ml-percent-track" aria-hidden="true">
            <div class="h-full ml-percent-fill" style="width: ${(ratio * 100).toFixed(2)}%"></div>
          </div>
        </div>
        ${this.loading ? html`<span class="sr-only" aria-live="polite">${this.msg.loading}</span>` : html``}
        ${this.renderHelperOrError()}
      </div>
    `;
  }

  // ===========================================================================
  // RENDER
  // ===========================================================================
  render() {
    const lang = this.getMessageKey(messages);
    this.msg = messages[lang];
    return this.isEditing ? this.renderEditMode() : this.renderViewMode();
  }
}
