/// <mls fileReference="_102040_/l2/molecules/groupentertext/ml-email-input.ts" enhancement="_102020_/l2/enhancementAura"/>
// =============================================================================
// EMAIL INPUT MOLECULE
// =============================================================================
// Skill Group: groupEnterText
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
  empty: '—',
  placeholder: 'name@company.com',
  didYouMean: 'Did you mean',
};
type MessageType = typeof message_en;
const messages: Record<string, MessageType> = {
  en: message_en,
  pt: {
    loading: 'Carregando...',
    empty: '—',
    placeholder: 'nome@empresa.com.br',
    didYouMean: 'Você quis dizer',
  },
};
/// **collab_i18n_end**

@customElement('groupentertext--ml-email-input')
export class EmailInputMolecule extends MoleculeAuraElement {
  static idCounter = 0;
  private uid = `email-input-${EmailInputMolecule.idCounter++}`;
  private msg: MessageType = messages.en;

  // Common mailbox providers: a typed domain one or two edits away from one of these gets a suggestion.
  private static readonly KNOWN_DOMAINS = [
    'gmail.com', 'hotmail.com', 'outlook.com', 'live.com', 'yahoo.com', 'yahoo.com.br',
    'icloud.com', 'uol.com.br', 'bol.com.br', 'terra.com.br', 'globo.com', 'protonmail.com',
  ];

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
  maxLength: number | null = 254;

  @propertyDataSource({ type: Number, attribute: 'min-length' })
  minLength: number | null = null;

  @propertyDataSource({ type: Number })
  rows: number = 1;

  @propertyDataSource({ type: String })
  autocomplete: string = 'email';

  @propertyDataSource({ type: String, attribute: 'input-type' })
  inputType: string = 'email';

  @propertyDataSource({ type: String })
  mask: string = '';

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
  private suggestion: string = '';

  // ===========================================================================
  // STATE CHANGE HANDLER
  // ===========================================================================
  handleIcaStateChange(key: string, _value: any) {
    if (this.getAttribute('value') === `{{${key}}}`) this.suggestion = '';
    this.requestUpdate();
  }

  // ===========================================================================
  // EVENT HANDLERS
  // ===========================================================================
  private handleInputEvent(event: Event) {
    event.stopPropagation();
    if (this.disabled || this.readonly || this.loading) return;
    const input = event.target as HTMLInputElement;
    // Spaces are never part of an address: drop them as they are typed or pasted.
    let next = input.value.replace(/\s+/g, '');
    if (this.maxLength !== null && next.length > this.maxLength) next = next.slice(0, this.maxLength);
    if (next !== input.value) input.value = next;
    this.value = next;
    this.suggestion = '';
    this.emit('input');
  }

  private handleBlurEvent() {
    if (this.disabled || this.readonly || this.loading) return;
    const normalized = this.normalizeAddress(this.value);
    if (normalized !== this.value) this.value = normalized;
    this.suggestion = this.computeSuggestion(this.value);
    this.emit('change');
    this.dispatchEvent(new CustomEvent('blur', { bubbles: true, composed: true }));
  }

  private handleFocusEvent() {
    if (this.disabled || this.readonly || this.loading) return;
    this.dispatchEvent(new CustomEvent('focus', { bubbles: true, composed: true }));
  }

  private handleAcceptSuggestion() {
    if (!this.suggestion || this.disabled || this.readonly || this.loading) return;
    this.value = this.suggestion;
    this.suggestion = '';
    this.emit('input');
    this.emit('change');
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

  // Trims and lowercases the domain part only: the local part is left as typed.
  private normalizeAddress(raw: string | null | undefined): string {
    const text = String(raw ?? '').trim();
    const at = text.lastIndexOf('@');
    if (at < 0) return text;
    return `${text.slice(0, at)}@${text.slice(at + 1).toLowerCase()}`;
  }

  private computeSuggestion(address: string): string {
    const at = address.lastIndexOf('@');
    if (at <= 0 || at === address.length - 1) return '';
    const local = address.slice(0, at);
    const domain = address.slice(at + 1).toLowerCase();
    if (EmailInputMolecule.KNOWN_DOMAINS.includes(domain)) return '';
    let best = '';
    let bestDistance = 3;
    for (const known of EmailInputMolecule.KNOWN_DOMAINS) {
      const distance = this.editDistance(domain, known);
      if (distance < bestDistance) {
        best = known;
        bestDistance = distance;
      }
    }
    return best ? `${local}@${best}` : '';
  }

  private editDistance(a: string, b: string): number {
    if (Math.abs(a.length - b.length) > 2) return 3;
    const row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      let previous = row[0];
      row[0] = i;
      for (let j = 1; j <= b.length; j++) {
        const current = row[j];
        row[j] = Math.min(row[j] + 1, row[j - 1] + 1, previous + (a[i - 1] === b[j - 1] ? 0 : 1));
        previous = current;
      }
    }
    return row[b.length];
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

  private getSuggestionId(): string {
    return `${this.uid}-suggestion`;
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
    if (this.hasSlot('Prefix')) {
      return html`
        <div class="${cn('flex items-center px-3 text-sm ml-text-muted', this.getSlotClass('Prefix'))}">
          ${unsafeHTML(this.getSlotContent('Prefix'))}
        </div>
      `;
    }
    return html`
      <div class="flex items-center pl-3 ml-text-muted" aria-hidden="true">
        ${svg`<svg viewBox="0 0 20 20" fill="currentColor" class="h-4 w-4"><path d="M2.5 5A1.5 1.5 0 0 1 4 3.5h12A1.5 1.5 0 0 1 17.5 5v.4l-7.5 4.7L2.5 5.4V5zm0 2.2V15A1.5 1.5 0 0 0 4 16.5h12a1.5 1.5 0 0 0 1.5-1.5V7.2l-7.1 4.4a.75.75 0 0 1-.8 0L2.5 7.2z"></path></svg>`}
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

  private renderSuggestion(): TemplateResult {
    if (!this.suggestion) return html``;
    return html`
      <p id="${this.getSuggestionId()}" class="mt-1 text-xs ml-helper" aria-live="polite">
        ${this.msg.didYouMean}
        <button
          type="button"
          class="font-medium underline ml-email-suggestion"
          @click=${this.handleAcceptSuggestion}
        >${this.suggestion}</button>?
      </p>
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
    const text = String(this.value ?? '');
    return html`
      <div class="${cn('w-full', this.cssClass)}">
        ${this.renderLabel()}
        <div class="flex items-center gap-2">
          ${this.hasSlot('Prefix') ? this.renderPrefix() : html``}
          <span class="text-sm break-all ml-text">${text || this.msg.empty}</span>
          ${this.renderSuffix()}
        </div>
      </div>
    `;
  }

  private renderEditMode(): TemplateResult {
    const isDisabled = this.disabled || this.loading;
    const describedBy = [
      this.hasError() ? this.getErrorId() : (this.hasSlot('Helper') ? this.getHelperId() : ''),
      this.suggestion ? this.getSuggestionId() : '',
    ].filter(Boolean).join(' ');
    return html`
      <div class="${cn('w-full', this.cssClass)}">
        ${this.renderLabel()}
        <div class="${this.getWrapperClasses()}">
          ${this.renderPrefix()}
          <input
            class="flex-1 min-w-0 bg-transparent px-3 py-2 text-sm outline-none ml-input"
            type="email"
            inputmode="email"
            spellcheck="false"
            autocapitalize="off"
            .name=${this.name}
            .placeholder=${this.placeholder || this.msg.placeholder}
            .autocomplete=${this.autocomplete}
            .value=${String(this.value ?? '')}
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
        ${this.renderSuggestion()}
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
