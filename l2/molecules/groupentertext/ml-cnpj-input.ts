/// <mls fileReference="_102040_/l2/molecules/groupentertext/ml-cnpj-input.ts" enhancement="_102020_/l2/enhancementAura"/>
// =============================================================================
// CNPJ INPUT MOLECULE
// =============================================================================
// Skill Group: groupEnterText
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
  placeholder: '00.000.000/0000-00',
};
type MessageType = typeof message_en;
const messages: Record<string, MessageType> = {
  en: message_en,
  pt: {
    loading: 'Carregando...',
    empty: '—',
    placeholder: '00.000.000/0000-00',
  },
};
/// **collab_i18n_end**

@customElement('groupentertext--ml-cnpj-input')
export class CnpjInputMolecule extends MoleculeAuraElement {
  static idCounter = 0;
  private uid = `cnpj-input-${CnpjInputMolecule.idCounter++}`;
  private msg: MessageType = messages.en;

  // CNPJ: 12 base characters (digits or, since the 2026 format, letters) + 2 check digits.
  private static readonly LENGTH = 14;
  private static readonly BASE_LENGTH = 12;

  // ===========================================================================
  // SLOT TAGS
  // ===========================================================================
  slotTags = ['Label', 'Helper', 'Prefix', 'Suffix'];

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

  @propertyDataSource({ type: Number, attribute: 'max-length' })
  maxLength: number | null = null;

  @propertyDataSource({ type: Number, attribute: 'min-length' })
  minLength: number | null = null;

  @propertyDataSource({ type: Number })
  rows: number = 1;

  @propertyDataSource({ type: String })
  autocomplete: string = 'off';

  @propertyDataSource({ type: String, attribute: 'input-type' })
  inputType: string = 'text';

  @propertyDataSource({ type: String })
  mask: string = '##.###.###/####-##';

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
  private displayValue: string = '';

  // ===========================================================================
  // STATE CHANGE HANDLER
  // ===========================================================================
  handleIcaStateChange(key: string, value: any) {
    const valueAttr = this.getAttribute('value');
    if (valueAttr === `{{${key}}}`) {
      this.displayValue = this.formatCnpj(this.toRawCnpj(String(value ?? '')));
    }
    this.requestUpdate();
  }

  // ===========================================================================
  // LIFECYCLE
  // ===========================================================================
  updated(changedProps: Map<string, unknown>) {
    if (changedProps.has('value')) {
      const raw = this.toRawCnpj(this.value);
      const formatted = this.formatCnpj(raw);
      if (formatted !== this.displayValue) this.displayValue = formatted;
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
    // How many significant characters sit before the caret: the caret is restored after them.
    const significantBeforeCaret = this.toRawCnpj(typed.slice(0, caret)).length;

    const raw = this.toRawCnpj(typed);
    const formatted = this.formatCnpj(raw);
    this.value = raw;
    this.displayValue = formatted;
    input.value = formatted;
    const nextCaret = this.caretAfterSignificant(formatted, significantBeforeCaret);
    input.setSelectionRange(nextCaret, nextCaret);

    this.dispatchEvent(new CustomEvent('input', {
      bubbles: true,
      composed: true,
      detail: { value: this.value },
    }));
  }

  private handleBlurEvent() {
    if (this.disabled || this.readonly || this.loading) return;
    this.dispatchEvent(new CustomEvent('change', {
      bubbles: true,
      composed: true,
      detail: { value: this.value },
    }));
    this.dispatchEvent(new CustomEvent('blur', { bubbles: true, composed: true }));
  }

  private handleFocusEvent() {
    if (this.disabled || this.readonly || this.loading) return;
    this.dispatchEvent(new CustomEvent('focus', { bubbles: true, composed: true }));
  }

  // ===========================================================================
  // HELPERS
  // ===========================================================================
  // Keeps only the characters a CNPJ may hold, uppercased: letters or digits in the 12 base
  // positions, digits only in the 2 check positions.
  private toRawCnpj(input: string | null | undefined): string {
    const chars = String(input ?? '').toUpperCase().replace(/[^0-9A-Z]/g, '');
    let out = '';
    for (const ch of chars) {
      if (out.length >= CnpjInputMolecule.LENGTH) break;
      const isCheckPosition = out.length >= CnpjInputMolecule.BASE_LENGTH;
      if (isCheckPosition && !/[0-9]/.test(ch)) continue;
      out += ch;
    }
    return out;
  }

  private formatCnpj(raw: string): string {
    const v = raw.slice(0, CnpjInputMolecule.LENGTH);
    if (v.length <= 2) return v;
    if (v.length <= 5) return `${v.slice(0, 2)}.${v.slice(2)}`;
    if (v.length <= 8) return `${v.slice(0, 2)}.${v.slice(2, 5)}.${v.slice(5)}`;
    if (v.length <= 12) return `${v.slice(0, 2)}.${v.slice(2, 5)}.${v.slice(5, 8)}/${v.slice(8)}`;
    return `${v.slice(0, 2)}.${v.slice(2, 5)}.${v.slice(5, 8)}/${v.slice(8, 12)}-${v.slice(12)}`;
  }

  private caretAfterSignificant(formatted: string, count: number): number {
    if (count <= 0) return 0;
    let seen = 0;
    for (let i = 0; i < formatted.length; i++) {
      if (/[0-9A-Z]/.test(formatted[i])) seen++;
      if (seen === count) return i + 1;
    }
    return formatted.length;
  }

  private hasError(): boolean {
    return String(this.error || '').length > 0;
  }

  private getLabelId(): string {
    return `${this.uid}-label`;
  }

  private getErrorId(): string {
    return `${this.uid}-error`;
  }

  private getHelperId(): string {
    return `${this.uid}-helper`;
  }

  private getWrapperClasses(): string {
    return cn(
      'flex items-stretch ml-input-container',
      this.hasError() ? 'ml-input-container-error' : '',
      this.disabled || this.loading ? 'ml-disabled' : '',
      this.readonly ? 'ml-input-container-readonly' : '',
    );
  }

  // ===========================================================================
  // RENDER PARTS
  // ===========================================================================
  private renderLabel(): TemplateResult {
    if (!this.hasSlot('Label')) return html``;
    return html`
      <label id="${this.getLabelId()}" class="${cn('mb-1 block text-sm ml-label', this.getSlotClass('Label'))}">
        ${unsafeHTML(this.getSlotContent('Label'))}
        ${this.required && this.isEditing ? html`<span class="ml-error-text" aria-hidden="true"> *</span>` : html``}
      </label>
    `;
  }

  private renderPrefix(): TemplateResult {
    if (!this.hasSlot('Prefix')) return html``;
    return html`
      <div class="${cn('flex items-center px-3 text-sm ml-text-muted', this.getSlotClass('Prefix'))}">
        ${unsafeHTML(this.getSlotContent('Prefix'))}
      </div>
    `;
  }

  private renderSuffix(): TemplateResult {
    if (!this.hasSlot('Suffix')) return html``;
    return html`
      <div class="${cn('flex items-center px-3 text-sm ml-text-muted', this.getSlotClass('Suffix'))}">
        ${unsafeHTML(this.getSlotContent('Suffix'))}
      </div>
    `;
  }

  private renderHelperOrError(): TemplateResult {
    if (this.hasError()) {
      return html`<p id="${this.getErrorId()}" class="mt-1 text-xs ml-error-text">${unsafeHTML(String(this.error))}</p>`;
    }
    if (this.hasSlot('Helper')) {
      return html`<p id="${this.getHelperId()}" class="${cn('mt-1 text-xs ml-helper', this.getSlotClass('Helper'))}">${unsafeHTML(this.getSlotContent('Helper'))}</p>`;
    }
    return html``;
  }

  private renderViewMode(): TemplateResult {
    const raw = this.toRawCnpj(this.value);
    return html`
      <div class="${cn('w-full', this.cssClass)}">
        ${this.renderLabel()}
        <div class="flex items-center gap-2">
          ${this.renderPrefix()}
          <span class="text-sm tabular-nums ml-text">${raw ? this.formatCnpj(raw) : this.msg.empty}</span>
          ${this.renderSuffix()}
        </div>
      </div>
    `;
  }

  private renderEditMode(): TemplateResult {
    const isDisabled = this.disabled || this.loading;
    const describedBy = this.hasError()
      ? this.getErrorId()
      : (this.hasSlot('Helper') ? this.getHelperId() : '');
    const shown = this.displayValue || this.formatCnpj(this.toRawCnpj(this.value));
    return html`
      <div class="${cn('w-full', this.cssClass)}">
        ${this.renderLabel()}
        <div class="${this.getWrapperClasses()}">
          ${this.renderPrefix()}
          <input
            class="flex-1 min-w-0 bg-transparent px-3 py-2 text-sm tabular-nums uppercase outline-none ml-input"
            type="text"
            inputmode="text"
            maxlength="18"
            spellcheck="false"
            .name=${this.name}
            .placeholder=${this.placeholder || this.msg.placeholder}
            .autocomplete=${this.autocomplete}
            .value=${shown}
            ?disabled=${isDisabled}
            ?readonly=${this.readonly}
            ?required=${this.required}
            aria-labelledby=${this.hasSlot('Label') ? this.getLabelId() : nothing}
            aria-invalid=${this.hasError() ? 'true' : 'false'}
            aria-required=${this.required ? 'true' : 'false'}
            aria-describedby=${describedBy || nothing}
            @input=${this.handleInputEvent}
            @blur=${this.handleBlurEvent}
            @focus=${this.handleFocusEvent}
            @change=${(e: Event) => e.stopPropagation()}
          />
          ${this.loading ? html`<div class="flex items-center px-3"><span class="inline-block h-4 w-4 animate-spin rounded-full border-2 ml-spinner" aria-hidden="true"></span></div>` : html``}
          ${this.renderSuffix()}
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
