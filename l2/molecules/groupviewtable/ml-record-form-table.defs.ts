/// <mls fileReference="_102040_/l2/molecules/groupviewtable/ml-record-form-table.defs.ts" enhancement="_blank" />

// Do not change – automatically generated code.

export const group = 'groupViewTable';
// Design-system axes this molecule candidates for (matched by the DS agent).
export const layoutConfig = {
  recordsView: "table",
  listOverflow: "pagination"
};

export const skill = `# Metadata
- TagName: groupviewtable--ml-record-form-table
# Objective
Table for keeping records with many fields: opening a body row that has a direct Detail replaces the list with that form, titled with the Detail label when the label is present, and returning restores the list as it was. Creating does the same when NewRecordRow has a direct Detail child; without that child the new record is a draft row in the list, including when the list is empty. Custom row actions such as retire or restore stay on the row. save-status on a TableRow or on NewRecordRow is optional: with it, save keeps the form or the draft open until the status goes through loading and then success; without it, save closes as before. On screens up to 640px each list row becomes a card, and an open form keeps back and the title at the top and the actions at the foot. The page supplies the content and the values.
# Responsibilities
- Presents the supplied caption, header, body, footer, rows, header cells, and data cells as the record list, with the table as the primary list-view element.
- Shows an action column after the data columns when row actions are supplied for a record or new-record draft, visually distinguishing and grouping the available record controls.
- Sorts a sortable column by alternating its active direction, indicates the active direction on that header, and emits \`sort\` with the current column key and direction.
- In internal mode, sorts the complete received record set and applies pagination locally; in external mode, retains the received row order and emits sorting and page-navigation requests for the page to update the data.
- Displays the requested page according to \`page\`, \`pageSize\`, and \`totalItems\`, emits \`pageChange\` when page navigation is requested, and shows pagination only when there is more than one page.
- When selection is enabled, lets users select individual records or all records, reflects a consistent selected state in rows and selection controls, stores selected row indices as the comma-separated \`value\`, and emits \`change\` after every selection change.
- Emits \`rowClick\` with a row index when a row is activated outside its selection controls and row actions.
- Opens a record's supplied Detail content when its \`open\` action is activated, emits \`rowAction\` with that record key and \`open\`, and replaces the list in the same context with the detail content as the primary focus.
- Keeps the supplied Detail content live and interactive, provides an identifiable return control, and restores the existing list when that control is used.
- Preserves the list instance and its current page, sort state, selection, and existing interactive controls while a record detail is open.
- Shows an edit action in record view and save and cancel actions during record editing, with the editing state making supplied editable content perceptibly editable and the view state presenting it as read-only.
- Emits \`edit\` with the record key before entering edit mode when an \`edit\` action is activated.
- Emits \`save\` when a \`save\` action is activated. Without \`save-status\` on that \`TableRow\` or \`NewRecordRow\`, it then leaves edit mode. With \`save-status\`, it stays open: it closes only after that save, when the status changes through \`loading\` and then reaches \`success\`. A \`success\` already present at save time does not close it. \`error\` keeps it open with the values the page supplied, and a later \`save\` starts the wait again. While the status is \`loading\`, that row or form is \`aria-busy\` and its actions are unavailable.
- Emits \`cancel\` and leaves edit mode when a \`cancel\` action is activated, whether or not \`save-status\` is present, without changing values supplied by the page.
- Emits \`delete\` with the record key when a \`delete\` action is activated, without removing a record or changing the open-detail or editing mode.
- Uses keys in \`editingRows\` as the editing-mode source when that property is present; otherwise maintains the editing mode internally.
- Propagates the opened record's editing state to custom content supplied in its cells and Detail, and propagates the corresponding viewing state when it is not being edited.
- Opens the supplied NewRecordRow when a footer \`new\` action is activated, keeps it in editing mode, propagates its editing state, and emits \`newRecord\`. A direct \`Detail\` child replaces the list with that form, titled with the Detail \`label\` when present. Without \`Detail\`, the draft is one row at the end of the body, and an empty body shows that row instead of the empty content.
- Emits \`newRecord\` without opening a draft when a footer \`new\` action is activated and no NewRecordRow is supplied.
- Emits \`save\` or \`cancel\` for the draft with its key and \`isNew: true\`. Cancel, and the form's back control, close the draft and restore the list. Save closes it only by the \`save-status\` rule above. The draft shows its save and cancel actions, plus any other supplied action that is not a view-only lifecycle action. Cancellation leaves page-supplied values unchanged.
- Up to 640px, lays each list row out as a card (column label and value, actions at the foot) without recreating the cell nodes, and lays an open form with back and the title at the top and the actions at the foot.
- Shows supplied loading content while loading, supplied empty content when the body has no rows, and the error message when \`error\` is not empty.
- Clearly distinguishes loading, empty, error, disabled, selected, sorted, editing, draft, and normal states without concealing necessary information.
- Blocks selection, sorting, pagination, detail opening, and lifecycle actions while disabled.
# Constraints
- Uses only the groupViewTable slots, properties, value semantics, and events.
- Requires TableHeader, TableBody, TableRow, TableHead, and TableCell content supplied by the consuming page; TableCaption, TableFooter, Empty, Loading, Detail, RowActions, RowAction, and NewRecordRow are optional content areas.
- Accepts Detail as a direct child of a body TableRow or of NewRecordRow, and never as header or footer content.
- Adds no action column unless a row or NewRecordRow supplies RowActions, and never accepts an action column declared as a data column.
- Supports at most one NewRecordRow draft at a time.
- Never creates, modifies, removes, or persists record values; the consuming page owns record data and persistence.
- Never reorder received rows in external mode.
- Treats \`value\` as a comma-separated list of row indices only when selection is enabled; an empty string represents no selected rows.
- Does not change record values on cancellation or delete records after a delete request.
- Does not alter the list state while its Detail view is open.
- Does not expose out-of-mode lifecycle actions as available controls.
# Notes
- Row identity for edit, save, cancel, delete, and generic row actions is the supplied row key; a missing key uses the row position.
- A \`RowAction\` outside the recognized lifecycle actions is reported through \`rowAction\` with its record key and action.
- The page may provide text, custom interactive content, or nested content in data cells and Detail; their identity and interactivity remain preserved.
- Sortable headers and table rows support keyboard operation, including header activation for sorting, row navigation, and selection toggling.
- The table exposes table, row-group, row, header-cell, and data-cell semantics; sortable headers expose their sort state, and selection and pagination controls have identifiable labels.
- Internal versus external mode is determined by whether \`totalItems\` exceeds the number of received body rows.`;
