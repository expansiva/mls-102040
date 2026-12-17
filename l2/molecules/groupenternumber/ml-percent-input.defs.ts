/// <mls fileReference="_102040_/l2/molecules/groupenternumber/ml-percent-input.defs.ts" enhancement="_blank" />

// Do not change – automatically generated code.

export const group = 'groupEnterNumber';
// Design-system axes this molecule candidates for (matched by the DS agent).
export const layoutConfig = {
  numberInput: "input",
  labelPlacement: "top",
  validation: "inline-below"
};

export const skill = `# Metadata
- TagName: groupenternumber--ml-percent-input

# Objective
Capture and display a percentage — discount, commission, fee, tax rate, progress — as a number of percentage points (15 means 15%), with a fixed percent sign attached to the field and a thin bar under it showing the share of the range at a glance. It follows the groupEnterNumber contract.

# Responsibilities
- Store and emit the value as a plain number of percentage points (15 for 15%, 2.5 for 2.5%), never as a fraction.
- Accept the locale's decimal and thousand separators, and ignore a percent sign typed by the user.
- Show a percent sign attached to the right of the field; suffix content, when provided, replaces it.
- Show prefix content, when provided, before the number.
- Fill a thin bar under the field with the share of the value between the minimum and the maximum (0 and 100 when they are not set), capped at both ends.
- Increase or decrease the value by the step with the up and down arrow keys, ten steps at a time with Shift, emitting the new value.
- On focus loss, round to the configured decimal places, clamp to the minimum and maximum when they are set, and show the value formatted for the locale.
- Emit the value on every keystroke and again when it is confirmed on focus loss; an empty field emits an empty value.
- Show the label and helper when provided, mark the label when required, and show an externally provided error instead of the helper.
- In view mode, show the value formatted for the locale followed by the percent sign, or an em dash when empty.

# Constraints
- Values above 100 or below 0 are accepted unless a maximum or minimum is set; the bar simply stays full or empty.
- Never decides whether the value is acceptable: the page sets the error.
- When disabled or loading, accepts no input; loading shows a progress indicator.
- When read-only, blocks editing but keeps the text selectable.
- In view mode there is no field, no bar, no events, no helper and no error.

# Notes
- The bar is decorative and hidden from assistive technology; the number itself is the accessible value.
- Numbers are right-aligned with tabular figures so stacked fields line up.`;
