/// <mls fileReference="_102040_/l2/molecules/groupselectone/ml-status-select.defs.ts" enhancement="_blank" />

// Do not change – automatically generated code.

export const group = 'groupSelectOne';
// Design-system axes this molecule candidates for (matched by the DS agent).
export const layoutConfig = {
  selectOne: "dropdown",
  labelPlacement: "top",
  validation: "inline-below",
  requiredMark: "asterisk"
};

export const skill = `# Metadata
- TagName: groupselectone--ml-status-select

# Objective
Choose one status from a short list — order, ticket, task, invoice or contract status — where each option and the chosen value are shown as a colored pill, so the current state reads at a glance both while editing and in view mode. It follows the groupSelectOne contract; the color of each status comes from the item's data-class, set by the page.

# Responsibilities
- Show the chosen status as a pill inside the trigger, or the trigger content or placeholder when nothing is chosen.
- Open a floating list from the trigger where every item is shown as its pill, with a check mark on the chosen one.
- Paint each pill with the item's data-class; an item without one gets a neutral pill.
- Show group headings when items are grouped, with the group's data-class applied to the heading.
- Filter the items by their text when searchable, showing the empty content (or a default message) when nothing matches.
- Select with click, or with the keyboard: arrows, Home and End move through enabled items, Enter (or Space when not searchable) selects, Escape closes and returns focus to the trigger; arrows, Enter or Space on the closed trigger open the list.
- Emit a change only when the chosen status actually changes, and close the list after choosing.
- Close the list on an outside click or when focus leaves with Tab.
- Show the label and helper when provided, mark the label when required, and show an externally provided error instead of the helper.
- In view mode, show only the chosen pill (or an em dash), with no trigger and no list.

# Constraints
- Never decides which status transitions are allowed: the page marks unavailable items as disabled.
- Disabled items are shown but cannot be chosen or highlighted.
- When disabled, read-only or loading, the list never opens; loading shows a progress indicator in the trigger.
- The list floats above the page so it is never clipped by its containers.

# Notes
- Suggested data-class values use the status roles of the design system, for example bg-[var(--status-success-bg)] text-[var(--status-success-text)].
- The pill's dot takes the pill's text color.
- The trigger is a combobox and the list a listbox whose options expose selected and disabled states.`;
