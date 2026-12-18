/// <mls fileReference="_102040_/l2/molecules/groupselectmany/ml-filter-chips.defs.ts" enhancement="_blank" />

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
- TagName: groupselectmany--ml-filter-chips

# Objective
Quick filters shown as a row of toggle chips above a list or board — status, priority, category, owner — so the user turns several filters on and off with one tap each and always sees which are active. It follows the groupSelectMany contract: the value is the comma-separated list of the active chips' values.

# Responsibilities
- Show every item as a chip that wraps to new lines when there is no room, with a check mark on the active ones.
- Toggle a chip with a click, or with Space or Enter; arrows, Home and End move between chips, which share a single tab stop.
- Keep the value in the items' order, whatever order the chips were turned on in, and emit a change only when it actually changes.
- Show a "Clear" action next to the label while any chip that can be changed is active; it turns them all off in one change.
- Show group headings on their own line when items are grouped, with the group's data-class applied to the heading.
- Filter the chips by their text when searchable, showing the empty content (or a default message) when nothing matches.
- Respect the maximum selection: once reached, inactive chips are shown as unavailable. A maximum of one is a single choice: a new chip replaces the selected one instead of being blocked.
- Show placeholder chips while loading, the label and helper when provided, a required mark on the label, and an externally provided error instead of the helper.
- In view mode, show only the active chips as static tags (or an em dash), with no interaction.

# Constraints
- Never filters any data: the page reads the value and filters its own list.
- Disabled chips cannot be toggled and keep their state, also when clearing.
- When disabled, read-only or loading, no chip can be toggled.
- The item's data-class is applied to that item's chip.

# Notes
- A count can be shown inside the item content, for example "Late <small>4</small>".
- The chip set is a multi-select listbox whose chips expose selected and disabled states.`;
