/// <mls fileReference="_102040_/l2/molecules/groupenterdate/ml-masked-date-input.ts" enhancement="_102020_/l2/enhancementAura"/>
// =============================================================================
// MASKED DATE INPUT MOLECULE
// =============================================================================
// Skill Group: enter + date
// This molecule does NOT contain business logic.
import { html, nothing, svg, TemplateResult } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { unsafeHTML } from 'lit/directives/unsafe-html.js';
import { propertyDataSource } from '/_102029_/l2/collabDecorators.js';
import { MoleculeAuraElement } from '/_102033_/l2/moleculeBase.js';
import { cn } from '/_102033_/l2/shared/molecules/cn.js';

/// **collab_i18n_start**
const message_en = {
  loading: 'Loading...',
  emptyView: '—',
  dayLetter: 'd',
  monthLetter: 'm',
  yearLetter: 'y',
  incomplete: 'Incomplete date',
  invalid: 'This date does not exist',
  outOfRange: 'Date outside the allowed range',
};
type MessageType = typeof message_en;
const messages: Record<string, MessageType> = {
  en: message_en,
  pt: {
    loading: 'Carregando...',
    emptyView: '—',
    dayLetter: 'd',
    monthLetter: 'm',
    yearLetter: 'a',
    incomplete: 'Data incompleta',
    invalid: 'Esta data não existe',
    outOfRange: 'Data fora do período permitido',
  },
};
/// **collab_i18n_end**

type DatePart = 'day' | 'month' | 'year';

@customElement('groupenterdate--ml-masked-date-input')
export class MlMaskedDateInputMolecule extends MoleculeAuraElement {
  static idCounter = 0;
  private uid = `masked-date-${MlMaskedDateInputMolecule.idCounter++}`;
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
  // The digits typed so far (up to 8), in the locale's part order.
  @state()
  private digits: string = '';

  // Why the typed text does not produce a value — shown only after the field is left.
  @state()
  private hint: '' | 'incomplete' | 'invalid' | 'outOfRange' = '';

  // ===========================================================================
  // STATE CHANGE HANDLER
  // ===========================================================================
  handleIcaStateChange(key: string, value: any) {
    if (this.getAttribute('value') === `{{${key}}}`) {
      this.digits = this.digitsFromIso(typeof value === 'string' ? value : null);
      this.hint = '';
    }
    this.requestUpdate();
  }

  // ===========================================================================
  // LIFECYCLE
  // ===========================================================================
  connectedCallback() {
    super.connectedCallback();
    this.digits = this.digitsFromIso(this.value);
  }

  updated(changedProps: Map<string, unknown>) {
    // An external value change (not one this field produced) re-seeds the typed digits.
    if (changedProps.has('value') && this.parseDigits(this.digits) !== (this.value || null)) {
      this.digits = this.digitsFromIso(this.value);
      this.hint = '';
    }
  }

  // ===========================================================================
  // EVENT HANDLERS
  // ===========================================================================
  private handleInputEvent(event: Event) {
    event.stopPropagation();
    if (this.disabled || this.readonly || this.loading) return;
    const input = event.target as HTMLInputElement;
    const typed = input.value;
    const caret = input.selectionStart ?? typed.length;
    const digitsBeforeCaret = typed.slice(0, caret).replace(/\D/g, '').length;

    this.digits = typed.replace(/\D/g, '').slice(0, 8);
    this.hint = '';
    let formatted = this.formatDigits(this.digits);
    // While deleting, a trailing separator would put back what the user just erased.
    const deleting = ((event as InputEvent).inputType || '').startsWith('delete');
    if (deleting && /\D$/.test(formatted)) formatted = formatted.slice(0, -1);
    input.value = formatted;
    const nextCaret = this.caretAfterDigits(formatted, digitsBeforeCaret);
    input.setSelectionRange(nextCaret, nextCaret);

    this.commit(this.parseDigits(this.digits));
  }

  private handleBlurEvent() {
    if (!this.isEditing) return;
    this.hint = this.computeHint();
    this.dispatchEvent(new CustomEvent('blur', { bubbles: true, composed: true }));
  }

  private handleFocusEvent() {
    if (this.disabled || this.readonly || this.loading) return;
    this.dispatchEvent(new CustomEvent('focus', { bubbles: true, composed: true }));
  }

  // ===========================================================================
  // HELPERS
  // ===========================================================================
  // Emits `change` only when the resulting ISO value really changes.
  private commit(next: string | null) {
    if ((this.value || null) === next) return;
    this.value = next;
    this.dispatchEvent(new CustomEvent('change', {
      bubbles: true,
      composed: true,
      detail: { value: this.value },
    }));
  }

  // Order of day/month/year and the separator, read from the locale (dd/mm/yyyy, mm/dd/yyyy, dd.mm.yyyy…).
  private getPattern(): { order: DatePart[]; separator: string } {
    const locale = this.locale || 'en-US';
    try {
      const parts = new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' })
        .formatToParts(new Date(Date.UTC(2026, 10, 22)));
      const order = parts.filter(p => p.type === 'day' || p.type === 'month' || p.type === 'year').map(p => p.type as DatePart);
      const literal = parts.find(p => p.type === 'literal')?.value?.trim() || '/';
      if (order.length === 3) return { order, separator: literal.charAt(0) };
    } catch {
      // Unknown locale: fall through to the default pattern.
    }
    return { order: ['month', 'day', 'year'], separator: '/' };
  }

  private partLength(part: DatePart): number {
    return part === 'year' ? 4 : 2;
  }

  private formatDigits(digits: string): string {
    const { order, separator } = this.getPattern();
    let out = '';
    let index = 0;
    for (let i = 0; i < order.length && index < digits.length; i++) {
      const length = this.partLength(order[i]);
      const chunk = digits.slice(index, index + length);
      out += chunk;
      index += chunk.length;
      // The separator appears as soon as a part is complete, so the user sees where to go next.
      if (chunk.length === length && i < order.length - 1) out += separator;
    }
    return out;
  }

  private caretAfterDigits(formatted: string, count: number): number {
    if (count <= 0) return 0;
    let seen = 0;
    for (let i = 0; i < formatted.length; i++) {
      if (/\d/.test(formatted[i])) seen++;
      if (seen === count) {
        // Jump over a separator that directly follows the digit.
        return /\d/.test(formatted[i + 1] ?? '') || i + 1 >= formatted.length ? i + 1 : i + 2;
      }
    }
    return formatted.length;
  }

  private splitDigits(digits: string): Record<DatePart, string> {
    const { order } = this.getPattern();
    const result: Record<DatePart, string> = { day: '', month: '', year: '' };
    let index = 0;
    for (const part of order) {
      const length = this.partLength(part);
      result[part] = digits.slice(index, index + length);
      index += length;
    }
    return result;
  }

  // Complete, existing and in-range dates become ISO; anything else is null.
  private parseDigits(digits: string): string | null {
    if (digits.length !== 8) return null;
    const { day, month, year } = this.splitDigits(digits);
    const iso = `${year}-${month}-${day}`;
    if (!this.isRealDate(iso)) return null;
    if (this.isOutOfRange(iso)) return null;
    return iso;
  }

  private isRealDate(iso: string): boolean {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
    if (!match) return false;
    const [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])];
    if (y < 1 || m < 1 || m > 12 || d < 1) return false;
    const date = new Date(Date.UTC(y, m - 1, d));
    return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  }

  private isOutOfRange(iso: string): boolean {
    if (this.minDate && this.isRealDate(this.minDate) && iso < this.minDate) return true;
    if (this.maxDate && this.isRealDate(this.maxDate) && iso > this.maxDate) return true;
    return false;
  }

  private digitsFromIso(iso: string | null | undefined): string {
    if (!iso || !this.isRealDate(iso)) return '';
    const [year, month, day] = iso.split('-');
    const values: Record<DatePart, string> = { day, month, year };
    return this.getPattern().order.map(part => values[part]).join('');
  }

  private computeHint(): '' | 'incomplete' | 'invalid' | 'outOfRange' {
    if (!this.digits) return '';
    if (this.digits.length < 8) return 'incomplete';
    const { day, month, year } = this.splitDigits(this.digits);
    const iso = `${year}-${month}-${day}`;
    if (!this.isRealDate(iso)) return 'invalid';
    if (this.isOutOfRange(iso)) return 'outOfRange';
    return '';
  }

  private getPlaceholder(): string {
    if (this.placeholder) return this.placeholder;
    const { order, separator } = this.getPattern();
    const letter: Record<DatePart, string> = { day: this.msg.dayLetter, month: this.msg.monthLetter, year: this.msg.yearLetter };
    return order.map(part => letter[part].repeat(this.partLength(part))).join(separator);
  }

  private formatDisplay(value: string | null): string {
    if (!value || !this.isRealDate(value)) return this.msg.emptyView;
    const [y, m, d] = value.split('-').map(Number);
    return new Intl.DateTimeFormat(this.locale || 'en-US', {
      year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'UTC',
    }).format(new Date(Date.UTC(y, m - 1, d)));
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
      <label id=${`${this.uid}-label`} for=${`${this.uid}-input`} class="${cn('ml-label mb-1 block text-sm', this.getSlotClass('Label'))}">
        ${unsafeHTML(this.getSlotContent('Label'))}
        ${this.required ? html`<span class="ml-error-text" aria-hidden="true"> *</span>` : html``}
      </label>
    `;
  }

  private renderHelperOrError(): TemplateResult {
    if (this.hasError()) {
      return html`<p id=${`${this.uid}-error`} class="ml-error-text mt-1 text-xs">${unsafeHTML(this.error)}</p>`;
    }
    if (this.hint) {
      return html`<p id=${`${this.uid}-hint`} class="ml-masked-date-hint mt-1 text-xs" aria-live="polite">${this.msg[this.hint]}</p>`;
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
          <p class="ml-text text-sm tabular-nums">${this.formatDisplay(this.value)}</p>
        </div>
      `;
    }

    const hasError = this.hasError();
    const describedBy = hasError
      ? `${this.uid}-error`
      : (this.hint ? `${this.uid}-hint` : (this.hasSlot('Helper') ? `${this.uid}-helper` : ''));
    const isDisabled = this.disabled || this.loading;

    return html`
      <div class="${cn('w-full', this.cssClass)}">
        ${this.renderLabel()}
        <div class="${cn(
          'flex items-center ml-input-container',
          hasError ? 'ml-input-container-error' : '',
          !hasError && this.hint ? 'ml-input-container-warning' : '',
          isDisabled ? 'ml-disabled' : '',
          this.readonly ? 'ml-input-container-readonly' : '',
        )}">
          <span class="flex items-center pl-3 ml-text-muted" aria-hidden="true">
            ${svg`<svg viewBox="0 0 20 20" fill="currentColor" class="h-4 w-4"><path d="M6 2a1 1 0 0 1 1 1v1h6V3a1 1 0 1 1 2 0v1h1a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h1V3a1 1 0 0 1 1-1zm10 7H4v7h12V9z"></path></svg>`}
          </span>
          <input
            id=${`${this.uid}-input`}
            class="flex-1 min-w-0 bg-transparent px-3 py-2 text-sm tabular-nums outline-none ml-input"
            type="text"
            inputmode="numeric"
            autocomplete="off"
            maxlength="10"
            .placeholder=${this.getPlaceholder()}
            .value=${this.formatDigits(this.digits)}
            ?disabled=${isDisabled}
            ?readonly=${this.readonly}
            ?required=${this.required}
            aria-labelledby=${this.hasSlot('Label') ? `${this.uid}-label` : nothing}
            aria-describedby=${describedBy || nothing}
            aria-invalid=${hasError || this.hint ? 'true' : 'false'}
            aria-required=${this.required ? 'true' : 'false'}
            @input=${this.handleInputEvent}
            @blur=${this.handleBlurEvent}
            @focus=${this.handleFocusEvent}
            @change=${(e: Event) => e.stopPropagation()}
          />
          ${this.loading ? html`<span class="mr-3 inline-block h-4 w-4 animate-spin rounded-full border-2 ml-spinner" aria-hidden="true"></span>` : html``}
        </div>
        <input type="hidden" name=${this.name} .value=${this.value || ''} />
        ${this.loading ? html`<span class="sr-only" aria-live="polite">${this.msg.loading}</span>` : html``}
        ${this.renderHelperOrError()}
      </div>
    `;
  }
}
