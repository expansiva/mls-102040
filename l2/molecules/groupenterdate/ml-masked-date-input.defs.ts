/// <mls fileReference="_102040_/l2/molecules/groupenterdate/ml-masked-date-input.defs.ts" enhancement="_blank" />

// Do not change – automatically generated code.

export const group = 'groupEnterDate';
// Design-system axes this molecule candidates for (matched by the DS agent).
export const layoutConfig = {
  dateInput: "masked",
  labelPlacement: "top",
  validation: "inline-below",
  requiredMark: "asterisk"
};

export const skill = `# Metadata
- TagName: groupenterdate--ml-masked-date-input

# Objective
Let the user type a date with the keyboard only, in a text field that applies the locale's date mask (dd/mm/yyyy for pt-BR, mm/dd/yyyy for en-US, dd.mm.yyyy for de-DE) as digits are typed, with no calendar. It is the fastest entry for dates the user already knows, such as birth dates and document dates, and follows the groupEnterDate contract.

# Responsibilities
- Accept digits only, up to eight, and insert the locale's separators automatically as each part is completed.
- Read the order of day, month and year and the separator from the locale; without a locale, use the month/day/year order.
- Keep the text cursor after the digit the user just typed, and let the user erase past a separator.
- Show a placeholder with the expected layout (for example dd/mm/aaaa in Portuguese) when no placeholder is given.
- Produce the ISO date (YYYY-MM-DD) as the value as soon as the typed date is complete, exists in the calendar and lies within the minimum and maximum dates; otherwise the value is empty.
- Emit a change only when the resulting value actually changes, including when it becomes empty.
- After the field is left, show a hint explaining why the typed text has no value: incomplete date, a date that does not exist, or a date outside the allowed range.
- Show the label and helper when provided, and mark the label when a value is required.
- Show an externally provided error message below the field, taking precedence over the hint and the helper.
- In view mode, show the date formatted for the locale, or an em dash when empty.

# Constraints
- Never stores or emits a time component, and never emits a partial or nonexistent date.
- Has no calendar panel and no month navigation; the week-related settings of the group have no visible effect.
- The hint is guidance, not the error state: the page decides about required and invalid values and sets the error.
- When disabled or loading, accepts no input; loading shows a progress indicator.
- When read-only, blocks editing but keeps the text selectable.
- In view mode there is no field, no hint, no events, no helper and no error.

# Notes
- Typing is numeric-only, so touch devices open the numeric keyboard.
- The hint is announced politely to assistive technology and describes the field while visible.`;
