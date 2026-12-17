/// <mls fileReference="_102040_/l2/molecules/groupentertext/ml-cnpj-input.defs.ts" enhancement="_blank" />

// Do not change – automatically generated code.

export const group = 'groupEnterText';
// Design-system axes this molecule candidates for (matched by the DS agent).
export const layoutConfig = {
  labelPlacement: "top",
  validation: "inline-below",
  requiredMark: "asterisk"
};

export const skill = `# Metadata
- TagName: groupentertext--ml-cnpj-input

# Objective
Capture and display a Brazilian company registration number (CNPJ) in the standard 00.000.000/0000-00 layout, accepting both the numeric format and the alphanumeric format (letters in the first twelve positions), while keeping the stored value as the bare characters only. It follows the groupEnterText contract.

# Responsibilities
- Accept up to fourteen significant characters: letters or digits in the first twelve positions and digits only in the last two.
- Convert typed letters to uppercase and discard punctuation, spaces and any character a CNPJ cannot hold.
- Format the field as 00.000.000/0000-00 while the user types, inserting the dots, slash and hyphen automatically.
- Keep the text cursor after the character the user just typed, even when separators are inserted before it.
- Store and emit the value as the bare characters only, without separators.
- Emit the bare value on every keystroke and again, with a focus-loss signal, when the field loses focus.
- Show a placeholder with the expected layout when the field is empty and no placeholder is given.
- Show the label, helper, prefix and suffix content when provided, and mark the label when a value is required.
- Show an externally provided error message below the field instead of the helper, and apply the error state.
- In view mode, show the formatted value as plain text, or an em dash when empty.

# Constraints
- Always a single-line field; the rows setting does not turn it into a multi-line area.
- Never validates the check digits: the page decides whether the number is valid and sets the error.
- When disabled or loading, accepts no input and emits no input events; loading shows a progress indicator.
- When read-only, blocks editing but keeps the text selectable.
- In view mode there is no field, no events, no helper and no error.
- Must present the states normal, focused, filled, disabled, read-only, error, loading and view mode.

# Notes
- The alphanumeric CNPJ format is accepted so the field keeps working for numbers issued from July 2026 on.
- The label is linked to the field, the error or helper describes it, and the invalid and required states are announced to assistive technology.`;
