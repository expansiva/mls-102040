/// <mls fileReference="_102040_/l2/molecules/groupentertext/ml-email-input.defs.ts" enhancement="_blank" />

// Do not change – automatically generated code.

export const group = 'groupEnterText';
// Design-system axes this molecule candidates for (matched by the DS agent).
export const layoutConfig = {
  labelPlacement: "top",
  validation: "inline-below",
  requiredMark: "asterisk"
};

export const skill = `# Metadata
- TagName: groupentertext--ml-email-input

# Objective
Capture and display an email address in a single-line field tuned for addresses: email keyboard on touch devices, browser autofill, no spaces, and a one-click correction when the domain looks like a misspelling of a common mailbox provider. It follows the groupEnterText contract.

# Responsibilities
- Offer an email-specific field: email keyboard on touch devices and email autofill by default.
- Drop spaces as they are typed or pasted, and limit the address to the maximum length (254 characters by default).
- On focus loss, trim the address and lowercase its domain part, leaving the part before the at sign as typed.
- On focus loss, when the domain is one or two typing mistakes away from a common provider (such as gmail.com, hotmail.com, outlook.com, yahoo.com.br, uol.com.br), show a "Did you mean …?" hint with the corrected address.
- Replace the value with the corrected address when the user clicks the hint, emitting the new value.
- Emit the value on every keystroke and again, with a focus-loss signal, when the field loses focus.
- Show an envelope icon before the field unless prefix content is provided; show suffix content when provided.
- Show the label and helper when provided, and mark the label when a value is required.
- Show an externally provided error message below the field instead of the helper, and apply the error state.
- In view mode, show the address as plain text, or an em dash when empty.

# Constraints
- Always a single-line field; the rows setting does not turn it into a multi-line area.
- Never decides whether the address is valid: the page validates the format and sets the error. The correction hint is a suggestion, never an error.
- Never changes the value on its own except for removing spaces and normalizing the domain case on focus loss; a suggested correction is applied only when the user accepts it.
- When disabled or loading, accepts no input and emits no input events; loading shows a progress indicator.
- When read-only, blocks editing but keeps the text selectable.
- In view mode there is no field, no hint, no events, no helper and no error.

# Notes
- The correction hint is announced politely to assistive technology and is linked to the field description.
- The label is linked to the field, and the invalid and required states are announced to assistive technology.`;
