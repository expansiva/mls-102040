/// <mls fileReference="_102040_/l2/molecules/groupselectmany/ml-table-multi-select.defs.ts" enhancement="_blank" />

// Do not change – automatically generated code.

export const group = 'groupSelectMany';
// Design-system axes this molecule candidates for (matched by the DS agent).
// selectMany has no "table" value in the axis enum, and this file declares none.
export const layoutConfig = {
  labelPlacement: "top",
  validation: "inline-below"
};

export const skill = `# Metadata
- TagName: groupselectmany--ml-table-multi-select

# Objective
Select several rows from a table whose columns compare each option. Each row has a checkbox, the header can select the visible rows, and the value is the comma-separated list of the selected item values. Optional search, min and max limits, and a read-only view of the chosen rows.

# Responsibilities
- Render one row per Item, with a checkbox and one cell per Column, in the Column order.
- Toggle a row by clicking it or its checkbox, and emit change with the comma-separated value.
- Select or clear the visible enabled rows from the header checkbox when Columns are present.
- Filter rows by cell text when searchable is set, and show Empty (or "No results found") when none match.
- Stop adding rows once max-selection is reached; show the required or min-selection message under the table when the count is short, or the error property when it is set.
- Show the Label above the table and the Helper under it when those slots are present.
- While loading, show only the loading text.
- When is-editing is false, list the selected rows' cells and no checkboxes; with none selected, show the placeholder.

# Constraints
- Disabled, read-only, or a disabled Item cannot be toggled.
- Group and Trigger are accepted as slot tags and are not rendered.
- The search field's placeholder is the fixed text "Search...".

# Notes
- The value follows the order in which values were added.
- data-class on Item, Cell and Column lands on the row, cell and header.`;
