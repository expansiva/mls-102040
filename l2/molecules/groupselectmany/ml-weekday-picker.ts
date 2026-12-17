/// <mls fileReference="_102040_/l2/molecules/groupselectmany/ml-weekday-picker.ts" enhancement="_102020_/l2/enhancementAura"/>
// =============================================================================
// WEEKDAY PICKER MOLECULE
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
  loading: 'Loading...',
  viewEmpty: '—',
  selectedDays: 'Selected days',
};
type MessageType = typeof message_en;
const messages: Record<string, MessageType> = {
  en: message_en,
  pt: {
    loading: 'Carregando...',
    viewEmpty: '—',
    selectedDays: 'Dias selecionados',
  },
};
/// **collab_i18n_end**

interface DayItem {
  value: string;
  short: string;
  long: string;
  isMarkup: boolean;
  disabled: boolean;
  cls: string;
}

// Regions whose calendars start the week on Sunday, used when Intl has no week info.
const SUNDAY_FIRST = new Set(['US', 'CA', 'BR', 'MX', 'JP', 'IL', 'PH', 'KR', 'TW', 'HK', 'IN', 'ZA', 'CO', 'PE', 'VE', 'GT', 'HN', 'PA', 'DO', 'PR', 'SA']);

@customElement('groupselectmany--ml-weekday-picker')
export class MlWeekdayPickerMolecule extends MoleculeAuraElement {
  static idCounter = 0;
  private uid = `weekday-picker-${MlWeekdayPickerMolecule.idCounter++}`;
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
  // Value of the day that holds the roving tab stop.
  @state()
  private focusValue: string | null = null;

  // ===========================================================================
  // STATE CHANGE HANDLER
  // ===========================================================================
  handleIcaStateChange(_key: string, _value: any) {
    this.requestUpdate();
  }

  // ===========================================================================
  // DAYS
  // ===========================================================================
  private getLocale(): string {
    return document.documentElement.lang || navigator.language || 'en-US';
  }

  // ISO weekday (1 = Monday … 7 = Sunday) the locale's week starts on.
  private getFirstDay(locale: string): number {
    try {
      const loc = new Intl.Locale(locale) as Intl.Locale & { getWeekInfo?: () => { firstDay: number }; weekInfo?: { firstDay: number } };
      const info = loc.getWeekInfo?.() ?? loc.weekInfo;
      if (info?.firstDay) return info.firstDay;
      const region = loc.maximize().region || '';
      return SUNDAY_FIRST.has(region) ? 7 : 1;
    } catch {
      return 1;
    }
  }

  private cleanShort(name: string): string {
    const bare = name.replace(/\.$/, '');
    return bare.charAt(0).toLocaleUpperCase() + bare.slice(1);
  }

  // Without Item slots the molecule renders the whole week, valued by ISO weekday number.
  private getDefaultDays(): DayItem[] {
    const locale = this.getLocale();
    const first = this.getFirstDay(locale);
    const shortFmt = new Intl.DateTimeFormat(locale, { weekday: 'short' });
    const longFmt = new Intl.DateTimeFormat(locale, { weekday: 'long' });
    const days: DayItem[] = [];
    for (let i = 0; i < 7; i++) {
      const iso = ((first - 1 + i) % 7) + 1;
      // 2024-01-01 was a Monday: ISO day n is January n of 2024.
      const date = new Date(2024, 0, iso);
      days.push({
        value: String(iso),
        short: this.cleanShort(shortFmt.format(date)),
        long: longFmt.format(date),
        isMarkup: false,
        disabled: false,
        cls: '',
      });
    }
    return days;
  }

  private getDays(): DayItem[] {
    const items = this.getSlots('Item');
    if (items.length === 0) return this.getDefaultDays();
    const days: DayItem[] = [];
    for (const el of items) {
      const value = el.getAttribute('value');
      if (value === null) continue;
      const text = (el.textContent || '').trim();
      days.push({
        value,
        short: el.innerHTML.trim(),
        long: el.getAttribute('title') || text,
        isMarkup: true,
        disabled: el.hasAttribute('disabled'),
        cls: el.getAttribute('data-class') || '',
      });
    }
    return days;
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

  private isBlocked(day: DayItem, selected: Set<string>): boolean {
    if (day.disabled) return true;
    return !selected.has(day.value) && this.maxSelection > 0 && selected.size >= this.maxSelection;
  }

  // The value never depends on the order of the clicks. The default week is sorted by ISO number,
  // so the same days give the same value in every language (Sunday is 7 even where it comes first);
  // custom items keep the order they were written in.
  private toggle(day: DayItem) {
    if (!this.canInteract()) return;
    const selected = new Set(this.getSelected());
    if (this.isBlocked(day, selected)) return;
    if (selected.has(day.value)) selected.delete(day.value);
    else selected.add(day.value);
    this.focusValue = day.value;
    const days = this.getDays();
    const order = days.some(d => d.isMarkup) ? days.map(d => d.value) : ['1', '2', '3', '4', '5', '6', '7'];
    const value = order.filter(v => selected.has(v)).join(',');
    if (value === this.value) return;
    this.value = value;
    this.dispatchEvent(new CustomEvent('change', {
      bubbles: true,
      composed: true,
      detail: { value: this.value },
    }));
  }

  private handleKeyDown(e: KeyboardEvent, days: DayItem[], index: number) {
    let next = -1;
    switch (e.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        next = (index + 1) % days.length;
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        next = (index - 1 + days.length) % days.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = days.length - 1;
        break;
      case ' ':
      case 'Enter':
        e.preventDefault();
        this.toggle(days[index]);
        return;
      default:
        return;
    }
    e.preventDefault();
    this.focusValue = days[next].value;
    this.updateComplete.then(() => this.querySelector<HTMLElement>(`[data-day-index="${next}"]`)?.focus());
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

  // ===========================================================================
  // RENDER PARTS
  // ===========================================================================
  private renderLabel(): TemplateResult {
    if (!this.hasSlot('Label')) return html``;
    return html`
      <span id=${`${this.uid}-label`} class="${cn('ml-label mb-1.5 block text-sm', this.getSlotClass('Label'))}">
        ${unsafeHTML(this.getSlotContent('Label'))}
        ${this.required && this.isEditing ? html`<span class="ml-error-text" aria-hidden="true"> *</span>` : html``}
      </span>
    `;
  }

  private renderDayText(day: DayItem): TemplateResult {
    return day.isMarkup ? html`${unsafeHTML(day.short)}` : html`${day.short}`;
  }

  private renderDays(days: DayItem[], selected: Set<string>): TemplateResult {
    const tabStop = days.some(d => d.value === this.focusValue)
      ? this.focusValue
      : (days.find(d => selected.has(d.value)) || days[0])?.value;
    const hasError = !!this.error;
    const describedBy = hasError ? `${this.uid}-error` : (this.hasSlot('Helper') ? `${this.uid}-helper` : '');
    const interactive = this.canInteract();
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
        aria-busy=${this.loading ? 'true' : 'false'}
        class="flex flex-wrap gap-1.5"
      >
        ${days.map((day, index) => {
          const isSelected = selected.has(day.value);
          const blocked = this.isBlocked(day, selected);
          return html`
            <div
              data-day-index=${index}
              role="option"
              aria-selected=${isSelected ? 'true' : 'false'}
              aria-disabled=${blocked || !interactive ? 'true' : 'false'}
              aria-label=${day.long}
              title=${day.long}
              tabindex=${day.value === tabStop && !this.disabled && !this.loading ? '0' : '-1'}
              class="${cn(
                'ml-day flex h-10 min-w-[2.5rem] select-none items-center justify-center rounded-full border px-2 text-xs font-medium transition',
                isSelected ? 'ml-day-selected' : '',
                blocked ? 'ml-day-blocked' : (interactive ? 'cursor-pointer' : ''),
                day.cls,
              )}"
              @click=${() => this.toggle(day)}
              @keydown=${(e: KeyboardEvent) => this.handleKeyDown(e, days, index)}
              @focus=${() => { this.focusValue = day.value; }}
            >${this.renderDayText(day)}</div>
          `;
        })}
      </div>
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

  // View mode keeps the week's shape, so the pattern (e.g. Mon–Fri) reads at a glance.
  private renderView(days: DayItem[], selected: Set<string>): TemplateResult {
    const chosen = days.filter(d => selected.has(d.value));
    return html`
      <div class="${cn('w-full', this.cssClass)}">
        ${this.renderLabel()}
        ${chosen.length === 0
          ? html`<span class="ml-text text-sm">${this.msg.viewEmpty}</span>`
          : html`
            <div class="flex flex-wrap gap-1" aria-hidden="true">
              ${days.map(day => html`<span class="${cn('ml-day flex h-7 min-w-[1.75rem] items-center justify-center rounded-full border px-1.5 text-[11px] font-medium', selected.has(day.value) ? 'ml-day-selected' : 'ml-day-off', day.cls)}">${this.renderDayText(day)}</span>`)}
            </div>
            <span class="sr-only">${this.msg.selectedDays}: ${chosen.map(d => d.long).join(', ')}</span>
          `}
      </div>
    `;
  }

  // ===========================================================================
  // RENDER
  // ===========================================================================
  render() {
    const lang = this.getMessageKey(messages);
    this.msg = messages[lang];
    const days = this.getDays();
    const selected = new Set(this.getSelected());

    if (!this.isEditing) return this.renderView(days, selected);

    return html`
      <div
        class="${cn('w-full', this.disabled || this.loading ? 'ml-disabled' : '', this.cssClass)}"
        @focusin=${this.handleFocusIn}
        @focusout=${this.handleFocusOut}
      >
        <input type="hidden" name=${this.name} .value=${this.value || ''} />
        ${this.renderLabel()}
        ${days.length === 0 && this.hasSlot('Empty')
          ? html`<div class="${cn('ml-day-empty text-sm', this.getSlotClass('Empty'))}">${unsafeHTML(this.getSlotContent('Empty'))}</div>`
          : this.renderDays(days, selected)}
        ${this.loading ? html`<span class="sr-only" aria-live="polite">${this.msg.loading}</span>` : html``}
        ${this.renderHelperOrError()}
      </div>
    `;
  }
}
