/// <mls fileReference="_102040_/l2/molecules/groupselectmany/index.ts" enhancement="_102020_/l2/enhancementAura"/>
import { html, TemplateResult } from 'lit';
import { customElement, state } from 'lit/decorators.js';
import { StateLitElement } from '/_102029_/l2/stateLitElement.js';
import '/_102040_/l2/molecules/groupselectmany/ml-dual-list-select.js';
import '/_102040_/l2/molecules/groupselectmany/ml-multi-checkbox-list.js';
import '/_102040_/l2/molecules/groupselectmany/ml-multi-select-dropdown.js';
import '/_102040_/l2/molecules/groupselectmany/ml-popover-multi-select.js';
import '/_102040_/l2/molecules/groupselectmany/ml-tree-multi-select.js';
import '/_102040_/l2/molecules/groupselectmany/ml-table-multi-select.js';
import '/_102040_/l2/molecules/groupselectmany/ml-filter-chips.js';
import '/_102040_/l2/molecules/groupselectmany/ml-weekday-picker.js';
import { molecules, scenarios } from '/_102040_/l2/molecules/groupselectmany/index.defs.js';
import { renderCatalogReferenceTable } from '/_102020_/l2/aura/molecules/shared/indexReferenceTable.js';

@customElement('molecules--groupselectmany--index-102040')
export class GroupSelectManyIndex extends StateLitElement {
  // ── Showcase card states ─────────────────────────────────────
  @state() private cardDualList = 'design,engineering';
  @state() private cardCheckboxes = 'read,write';
  @state() private cardDropdown = 'tokyo,singapore';
  @state() private cardPopover = 'basic,pro';
  @state() private cardTree = 'north-america,eu-west';
  @state() private cardTable = 'basic,pro';
  @state() private cardFilterChips = 'open,late';
  @state() private cardWeekdays = '1,3,5';

  // ===========================================================================
  // HERO
  private renderHero(): TemplateResult {
    return html`
      <header class="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 px-8 py-20 text-center">
        <span class="inline-block px-3 py-1 bg-sky-100 dark:bg-sky-900 text-sky-600 dark:text-sky-300 rounded-full text-xs font-semibold uppercase tracking-widest mb-6">
          groupSelectMany
        </span>
        <h1 class="text-5xl font-bold text-slate-900 dark:text-slate-50 mb-5 tracking-tight">
          Select Many
        </h1>
        <p class="text-lg text-slate-500 dark:text-slate-400 max-w-2xl mx-auto leading-relaxed">
          Allows the user to select one or more options from a list, with support for search, limits, grouping, and disabled options. Implementations range from checklists to multi-select dropdowns, dual lists, card grids, and toggle groups.
        </p>
      </header>
    `;
  }

  // ===========================================================================
  // SHOWCASE CARDS
  private renderShowcaseCards(): TemplateResult {
    return html`
      <section class="bg-slate-50 dark:bg-slate-950 px-8 py-12 border-b border-slate-200 dark:border-slate-700">
        <div class="max-w-2xl mx-auto flex flex-col gap-5">
          <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <div class="h-1 bg-violet-500 rounded-t-2xl"></div>
            <div class="p-6">
              <div class="flex items-center justify-between mb-1">
                <p class="text-sm font-bold text-slate-900 dark:text-slate-50">Dual list select</p>
                <code class="text-xs bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded">ml-dual-list-select</code>
              </div>
              <p class="text-xs text-slate-400 mb-5">Great for moving items between available and selected buckets.</p>
              <groupselectmany--ml-dual-list-select
                name="card-1"
                value="${this.cardDualList}"
                .minSelection=${1}
                .isEditing=${true}
                @change=${(e: CustomEvent) => {
                  this.cardDualList = e.detail.value;
                }}
              >
                <Label>Team access</Label>
                <Helper>Select at least one team for onboarding.</Helper>
                <Trigger>Choose teams</Trigger>
                <Group label="Core">
                  <Item value="design">Design</Item>
                  <Item value="engineering">Engineering</Item>
                </Group>
                <Group label="Support">
                  <Item value="success">Customer Success</Item>
                  <Item value="finance" disabled>Finance (restricted)</Item>
                </Group>
                <Item value="marketing">Marketing</Item>
                <Empty>No teams available</Empty>
              </groupselectmany--ml-dual-list-select>
            </div>
          </div>

          <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <div class="h-1 bg-emerald-500 rounded-t-2xl"></div>
            <div class="p-6">
              <div class="flex items-center justify-between mb-1">
                <p class="text-sm font-bold text-slate-900 dark:text-slate-50">Multi checkbox list</p>
                <code class="text-xs bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded">ml-multi-checkbox-list</code>
              </div>
              <p class="text-xs text-slate-400 mb-5">Dense, always-visible options for quick scanning.</p>
              <groupselectmany--ml-multi-checkbox-list
                name="card-2"
                value="${this.cardCheckboxes}"
                .isEditing=${true}
                @change=${(e: CustomEvent) => {
                  this.cardCheckboxes = e.detail.value;
                }}
              >
                <Label>Permissions</Label>
                <Helper>Assign one or more permissions.</Helper>
                <Trigger>Permissions</Trigger>
                <Group label="Standard">
                  <Item value="read">Read</Item>
                  <Item value="write">Write</Item>
                </Group>
                <Group label="Advanced">
                  <Item value="execute">Execute</Item>
                  <Item value="admin" disabled>Admin (restricted)</Item>
                </Group>
                <Item value="audit">Audit logs</Item>
                <Empty>No permissions available</Empty>
              </groupselectmany--ml-multi-checkbox-list>
            </div>
          </div>

          <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <div class="h-1 bg-amber-500 rounded-t-2xl"></div>
            <div class="p-6">
              <div class="flex items-center justify-between mb-1">
                <p class="text-sm font-bold text-slate-900 dark:text-slate-50">Multi select dropdown</p>
                <code class="text-xs bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded">ml-multi-select-dropdown</code>
              </div>
              <p class="text-xs text-slate-400 mb-5">Compact selection with search and a custom trigger.</p>
              <groupselectmany--ml-multi-select-dropdown
                name="card-3"
                value="${this.cardDropdown}"
                placeholder="Select regions"
                .searchable=${true}
                .isEditing=${true}
                @change=${(e: CustomEvent) => {
                  this.cardDropdown = e.detail.value;
                }}
              >
                <Label>Launch regions</Label>
                <Helper>Pick regions to include in the rollout.</Helper>
                <Trigger>Regions (${this.cardDropdown.split(',').length})</Trigger>
                <Group label="Asia-Pacific">
                  <Item value="tokyo">Tokyo</Item>
                  <Item value="singapore">Singapore</Item>
                </Group>
                <Group label="Americas">
                  <Item value="seattle">Seattle</Item>
                  <Item value="sao-paulo">São Paulo</Item>
                </Group>
                <Item value="london">London</Item>
                <Empty>No regions found</Empty>
              </groupselectmany--ml-multi-select-dropdown>
            </div>
          </div>

          <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <div class="h-1 bg-rose-500 rounded-t-2xl"></div>
            <div class="p-6">
              <div class="flex items-center justify-between mb-1">
                <p class="text-sm font-bold text-slate-900 dark:text-slate-50">Popover multi select</p>
                <code class="text-xs bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded">ml-popover-multi-select</code>
              </div>
              <p class="text-xs text-slate-400 mb-5">Ideal for tags or plans when the list is medium-sized.</p>
              <groupselectmany--ml-popover-multi-select
                name="card-4"
                value="${this.cardPopover}"
                placeholder="Select plan"
                .searchable=${true}
                .maxSelection=${3}
                .isEditing=${true}
                @change=${(e: CustomEvent) => {
                  this.cardPopover = e.detail.value;
                }}
              >
                <Label>Plan features</Label>
                <Helper>Choose up to three features to highlight.</Helper>
                <Trigger>${this.cardPopover ? 'Edit features' : 'Choose features'}</Trigger>
                <Group label="Popular">
                  <Item value="basic">Basic</Item>
                  <Item value="pro">Pro</Item>
                </Group>
                <Group label="Enterprise">
                  <Item value="security">Advanced security</Item>
                  <Item value="analytics">Analytics</Item>
                </Group>
                <Item value="support">24/7 Support</Item>
                <Empty>No features available</Empty>
              </groupselectmany--ml-popover-multi-select>
            </div>
          </div>

          <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <div class="h-1 bg-sky-500 rounded-t-2xl"></div>
            <div class="p-6">
              <div class="flex items-center justify-between mb-1">
                <p class="text-sm font-bold text-slate-900 dark:text-slate-50">Tree multi select</p>
                <code class="text-xs bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded">ml-tree-multi-select</code>
              </div>
              <p class="text-xs text-slate-400 mb-5">Best for hierarchical data like regions, categories, or orgs.</p>
              <groupselectmany--ml-tree-multi-select
                name="card-5"
                value="${this.cardTree}"
                .searchable=${true}
                .isEditing=${true}
                @change=${(e: CustomEvent) => {
                  this.cardTree = e.detail.value;
                }}
              >
                <Label>Deployment zones</Label>
                <Helper>Select one or more regional zones.</Helper>
                <Trigger>Manage zones</Trigger>
                <Group label="Americas">
                  <Item value="north-america">North America</Item>
                  <Item value="south-america">South America</Item>
                </Group>
                <Group label="Europe">
                  <Item value="eu-west">EU West</Item>
                  <Item value="eu-central">EU Central</Item>
                </Group>
                <Item value="apac">APAC</Item>
                <Empty>No zones available</Empty>
              </groupselectmany--ml-tree-multi-select>
            </div>
          </div>

          <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <div class="h-1 bg-indigo-500 rounded-t-2xl"></div>
            <div class="p-6">
              <div class="flex items-center justify-between mb-1">
                <p class="text-sm font-bold text-slate-900 dark:text-slate-50">Table multi select</p>
                <code class="text-xs bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded">ml-table-multi-select</code>
              </div>
              <p class="text-xs text-slate-400 mb-5">Compare attributes across columns and pick multiple rows.</p>
              <groupselectmany--ml-table-multi-select
                name="card-6"
                value="${this.cardTable}"
                .searchable=${true}
                .maxSelection=${3}
                .isEditing=${true}
                @change=${(e: CustomEvent) => {
                  this.cardTable = e.detail.value;
                }}
              >
                <Label>Select plans</Label>
                <Helper>Choose up to 3 plans to compare.</Helper>
                <Column>Plan</Column>
                <Column>Price</Column>
                <Column>Seats</Column>
                <Item value="basic">
                  <Cell>Basic</Cell>
                  <Cell>$10/mo</Cell>
                  <Cell>3</Cell>
                </Item>
                <Item value="pro">
                  <Cell>Pro</Cell>
                  <Cell>$25/mo</Cell>
                  <Cell>10</Cell>
                </Item>
                <Item value="business">
                  <Cell>Business</Cell>
                  <Cell>$50/mo</Cell>
                  <Cell>25</Cell>
                </Item>
                <Item value="enterprise" disabled>
                  <Cell>Enterprise</Cell>
                  <Cell>Contact us</Cell>
                  <Cell>Unlimited</Cell>
                </Item>
                <Empty>No plans available</Empty>
              </groupselectmany--ml-table-multi-select>
            </div>
          </div>
          <!-- Filter chips -->
          <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <div class="h-1 bg-teal-500 rounded-t-2xl"></div>
            <div class="p-6">
              <div class="flex items-center justify-between mb-1">
                <p class="text-sm font-bold text-slate-900 dark:text-slate-50">Filter chips</p>
                <code class="text-xs bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded">groupselectmany--ml-filter-chips</code>
              </div>
              <p class="text-xs text-slate-400 mb-5">Quick filters toggled with one tap each</p>
              <groupselectmany--ml-filter-chips
                name="card-filter-chips"
                .value=${this.cardFilterChips}
                .isEditing=${true}
                @change=${(e: CustomEvent) => { this.cardFilterChips = e.detail.value; }}
              >
                <Label>Show</Label>
                <Item value="open">Open</Item>
                <Item value="late">Late</Item>
                <Item value="mine">Assigned to me</Item>
                <Item value="today">Due today</Item>
                <Item value="done">Done</Item>
              </groupselectmany--ml-filter-chips>
            </div>
          </div>
          <!-- Weekday picker -->
          <div class="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm">
            <div class="h-1 bg-indigo-500 rounded-t-2xl"></div>
            <div class="p-6">
              <div class="flex items-center justify-between mb-1">
                <p class="text-sm font-bold text-slate-900 dark:text-slate-50">Weekday picker</p>
                <code class="text-xs bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 px-2 py-0.5 rounded">groupselectmany--ml-weekday-picker</code>
              </div>
              <p class="text-xs text-slate-400 mb-5">Days of the week as round toggles, valued by ISO day number</p>
              <groupselectmany--ml-weekday-picker
                name="card-weekdays"
                .value=${this.cardWeekdays}
                .isEditing=${true}
                @change=${(e: CustomEvent) => { this.cardWeekdays = e.detail.value; }}
              >
                <Label>Class days</Label>
                <Helper>Stored as ISO day numbers (1 = Monday)</Helper>
              </groupselectmany--ml-weekday-picker>
            </div>
          </div>
        </div>
      </section>
    `;
  }

  // ===========================================================================
  // REFERENCE TABLE
  private renderReferenceTable(): TemplateResult {
    return renderCatalogReferenceTable(molecules, scenarios);
  }

  // ===========================================================================
  // RENDER
  public render(): TemplateResult {
    return html`
      <div class="font-sans min-h-screen">
        ${this.renderHero()} ${this.renderShowcaseCards()} ${this.renderReferenceTable()}
      </div>
    `;
  }
}
