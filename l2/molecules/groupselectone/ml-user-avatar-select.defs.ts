/// <mls fileReference="_102040_/l2/molecules/groupselectone/ml-user-avatar-select.defs.ts" enhancement="_blank" />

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
- TagName: groupselectone--ml-user-avatar-select

# Objective
Choose one person — the owner of a task, the professional of an appointment, the technician of a work order — from a list where everyone is shown with a photo or initials, their name and a secondary line such as role or team. It follows the groupSelectOne contract: the value is the chosen item's value.

# Responsibilities
- Read each item's photo from an img inside it and its secondary line from a small inside it; the rest of the content is the name.
- Show a round photo, or colored initials when there is no photo; the same person always gets the same color.
- Show the chosen person (avatar and name) inside the trigger, or the trigger content or placeholder when nobody is chosen.
- Open a floating list from the trigger where every person shows avatar, name and secondary line, with a check mark on the chosen one.
- Show group headings when items are grouped (for example by team), with the group's data-class applied to the heading.
- Filter by name and secondary line when searchable, showing the empty content (or a default message) when nothing matches.
- Select with click, or with the keyboard: arrows, Home and End move through enabled people, Enter (or Space when not searchable) selects, Escape closes and returns focus to the trigger; arrows, Enter or Space on the closed trigger open the list.
- Emit a change only when the chosen person actually changes, and close the list after choosing.
- Close the list on an outside click or when focus leaves with Tab.
- Show the label and helper when provided, mark the label when required, and show an externally provided error instead of the helper.
- In view mode, show only the chosen person's avatar and name (or an em dash), with no trigger and no list.

# Constraints
- Never decides who may be chosen: the page marks unavailable people as disabled.
- Disabled people are shown but cannot be chosen or highlighted.
- When disabled, read-only or loading, the list never opens; loading shows a progress indicator in the trigger.
- The list floats above the page so it is never clipped by its containers.
- The item's data-class is applied to that person's option.

# Notes
- Item markup example: <Item value="u42"><img src="/photos/ana.jpg" alt=""> Ana Souza <small>Technician</small></Item>.
- An item for "nobody" can be given with an empty value, for example <Item value="">Unassigned</Item>; it shows a neutral figure instead of initials.
- The trigger is a combobox and the list a listbox whose options expose selected and disabled states.`;
