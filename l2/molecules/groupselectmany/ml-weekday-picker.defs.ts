/// <mls fileReference="_102040_/l2/molecules/groupselectmany/ml-weekday-picker.defs.ts" enhancement="_blank" />

// Do not change – automatically generated code.

export const group = 'groupSelectMany';
// Design-system axes this molecule candidates for (matched by the DS agent).
export const layoutConfig = {
  selectMany: "checkbox-list",
  labelPlacement: "top",
  validation: "inline-below",
  requiredMark: "asterisk"
};

export const skill = `# Metadata
- TagName: groupselectmany--ml-weekday-picker

# Objective
Choose days of the week — class days, work shifts, opening days, the days a recurring task repeats — as a compact row of round day toggles. It follows the groupSelectMany contract: the value is the comma-separated list of the chosen days.

# Responsibilities
- Without Item slots, show the seven days of the week in the page language, starting on the day the language's calendar starts the week, valued by ISO weekday number (1 = Monday … 7 = Sunday).
- With Item slots, show exactly those items as the days, in the order written.
- Show each day by its short name, with the full name for assistive technology and as a tooltip.
- Toggle a day with a click, or with Space or Enter; arrows, Home and End move between days, which share a single tab stop.
- Keep the value in a fixed order, whatever order the days were chosen in: the default days by ISO number, so the same days give the same value in every language; Item slots in the order written. Emit a change only when the value actually changes.
- Respect the maximum selection: once reached, unchosen days are shown as unavailable.
- Show the label and helper when provided, a required mark on the label, and an externally provided error instead of the helper.
- In view mode, keep the week's shape with the chosen days filled and the others outlined, so a pattern such as Monday to Friday reads at a glance; show an em dash when nothing is chosen.

# Constraints
- Never decides which days are allowed: the page marks unavailable days with Item slots and disabled.
- When disabled, read-only or loading, no day can be toggled.
- The item's data-class is applied to that item's day toggle.

# Notes
- Example value for Monday, Wednesday and Friday with the default days: "1,3,5".
- With Item slots, a title attribute gives the full day name when the content is an abbreviation.`;
