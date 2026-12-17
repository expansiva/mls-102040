/// <mls fileReference="_102040_/l2/molecules/groupenterdate/ml-month-picker.defs.ts" enhancement="_blank" />

// Do not change – automatically generated code.

export const group = 'groupEnterDate';
// Design-system axes this molecule candidates for (matched by the DS agent).
export const layoutConfig = {
  dateInput: "calendar-popover",
  labelPlacement: "top",
  validation: "inline-below",
  requiredMark: "asterisk"
};

export const skill = `# Metadata
- TagName: groupenterdate--ml-month-picker

# Objective
Let the user choose a month and year only, with no day, through a trigger that opens a panel with a year header and a grid of the twelve months. It suits billing periods, reference months, fee competence and monthly reports, and follows the groupEnterDate contract by storing the chosen month as the ISO date of its first day.

# Responsibilities
- Show the chosen month as "month name + year" in the locale (for example "Abril de 2026"), or the placeholder when empty.
- Open a floating panel from the trigger with the year in the header, buttons to go to the previous and next year, and the twelve months in a three-column grid.
- Highlight the selected month and mark the current month.
- Store and emit the value as the first day of the chosen month in ISO format (YYYY-MM-01) and close the panel.
- Accept an incoming value with any day of the month, showing it as that month.
- Offer a "This month" shortcut and a "Clear" action inside the panel; clearing empties the value.
- Disable months that have no day inside the minimum and maximum dates, and disable year navigation to years with no selectable month.
- Support the keyboard: arrows move between months (crossing into the adjacent year), Page Up and Page Down change the year, Home and End jump to January and December, Enter selects, Escape closes and returns focus to the trigger.
- Close the panel on an outside click or when focus leaves with Tab.
- Show the label and helper when provided, mark the label when required, and show an externally provided error instead of the helper.
- In view mode, show the month and year as plain text, or an em dash when empty.

# Constraints
- Never stores a day other than the first, and never a time component.
- The panel floats above the page so it is never clipped by its containers.
- When disabled, read-only or loading, the panel never opens; loading shows a progress indicator in the trigger.
- The page decides about required and invalid values and sets the error.
- The week-related settings of the group have no visible effect: there is no day grid.

# Notes
- Emits a change only when the chosen month actually changes.
- The panel is a dialog labelled by its year, the month cells expose selected and disabled states, and the year change is announced politely.`;
