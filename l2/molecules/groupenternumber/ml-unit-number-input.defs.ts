/// <mls fileReference="_102040_/l2/molecules/groupenternumber/ml-unit-number-input.defs.ts" enhancement="_blank" />

// Do not change – automatically generated code.

export const group = 'groupEnterNumber';
// Design-system axes this molecule candidates for (matched by the DS agent).
export const layoutConfig = {
  numberInput: "input",
  labelPlacement: "top",
  validation: "inline-below"
};

export const skill = `# Metadata
- TagName: groupenternumber--ml-unit-number-input

# Objective
Capture and display a measured quantity — weight, volume, distance, odometer, stock quantity — with its unit of measure shown as a block attached to the field, so the number and the unit read as one value. It follows the groupEnterNumber contract; the unit comes from the suffix content and is never part of the stored value.

# Responsibilities
- Store and emit the value as a plain number, without the unit.
- Show the suffix content (the unit, such as kg, km, L or un) as a block attached to the right edge of the field, and the prefix content as a block attached to the left edge.
- Right-align the number with tabular figures so quantities line up in forms and lists.
- Accept the locale's decimal and thousand separators, and ignore letters typed by habit after the number.
- Increase or decrease the value by the step with the up and down arrow keys, ten steps at a time with Shift, emitting the new value.
- On focus loss, round to the configured decimal places, clamp to the minimum and maximum when they are set, and show the value formatted for the locale.
- Emit the value on every keystroke and again when it is confirmed on focus loss; an empty field emits an empty value.
- Show the label and helper when provided, mark the label when required, and show an externally provided error instead of the helper.
- In view mode, show the formatted number followed by the unit, or an em dash when empty.

# Constraints
- Never converts between units: the unit is a label provided by the page.
- Never decides whether the value is acceptable: the page sets the error.
- When disabled or loading, accepts no input; loading shows a progress indicator.
- When read-only, blocks editing but keeps the text selectable.
- In view mode there is no field, no events, no helper and no error.

# Notes
- Compared with the plain number input, which shows the suffix as loose text, this one renders the unit as an attached block and right-aligns the number, which suits quantity-heavy screens such as stock, fleet and purchasing.`;
