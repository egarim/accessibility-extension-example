const tasks = [
  {
    goal: "Filter invoices to Pending",
    expected: { action: "filter_column", target: "invoice_grid", column: "Status", value: "Pending" },
  },
  {
    goal: "Show only Europe invoices",
    expected: { action: "filter_column", target: "invoice_grid", column: "Region", value: "Europe" },
  },
  {
    goal: "Sort Amount descending",
    expected: { action: "sort_column", target: "invoice_grid", column: "Amount", value: "desc" },
  },
  {
    goal: "Open the Acme Corp invoice",
    expected: { action: "open_row", target: "invoice_grid", rowMatch: "Acme Corp" },
  },
  {
    goal: "Select the overdue Contoso Health row",
    expected: { action: "select_row", target: "invoice_grid", rowMatch: "Contoso Health" },
  },
  {
    goal: "Set status to Paid in the editor",
    expected: { action: "set_field", target: "status_editor", value: "Paid" },
  },
  {
    goal: "Switch to History tab",
    expected: { action: "switch_tab", target: "invoice_tabs", tab: "History" },
  },
  {
    goal: "Change due date to next Friday",
    expected: { action: "set_field", target: "due_date_editor", value: "2026-09-04" },
  },
];

const validTargets = new Set([
  "invoice_grid",
  "status_filter",
  "region_filter",
  "invoice_tabs",
  "status_editor",
  "due_date_editor",
  "lab",
]);

const agentManifest = {
  controls: [
    {
      id: "invoice_grid",
      vendor: "devexpress",
      component: "dxDataGrid",
      semantic: "invoice_list",
      actions: [
        {
          name: "filter_column",
          locations: [
            {
              selector: "[data-agent-action='invoice_grid.filter.status']",
              executor: { strategy: "fill_or_keyboard" },
            },
          ],
        },
      ],
    },
    {
      id: "status_filter",
      vendor: "devexpress",
      component: "dxSelectBox",
      semantic: "invoice_status_filter",
      actions: [
        {
          name: "set_field",
          locations: [
            {
              selector: "[data-agent-action='status_filter.set']",
              executor: { strategy: "focus_keyboard_select" },
            },
          ],
        },
      ],
    },
    {
      id: "invoice_tabs",
      vendor: "devexpress",
      component: "dxTabPanel",
      semantic: "invoice_detail_navigation",
      actions: [
        {
          name: "switch_tab",
          locations: [
            {
              selector: "[data-agent-action='invoice_tabs.history']",
              executor: { strategy: "click_selector" },
            },
          ],
        },
      ],
    },
  ],
};

function predictAction(goal) {
  const normalized = goal.toLowerCase();

  if (normalized.includes("pending")) {
    return { action: "filter_column", target: "invoice_grid", column: "Status", value: "Pending" };
  }

  if (normalized.includes("europe")) {
    return { action: "filter_column", target: "invoice_grid", column: "Region", value: "Europe" };
  }

  if (normalized.includes("sort") && normalized.includes("amount")) {
    return { action: "sort_column", target: "invoice_grid", column: "Amount", value: "desc" };
  }

  if (normalized.includes("acme") && normalized.includes("open")) {
    return { action: "open_row", target: "invoice_grid", rowMatch: "Acme Corp" };
  }

  if (normalized.includes("contoso") || normalized.includes("overdue")) {
    return { action: "select_row", target: "invoice_grid", rowMatch: "Contoso Health" };
  }

  if (normalized.includes("status") && normalized.includes("paid")) {
    return { action: "set_field", target: "status_editor", value: "Paid" };
  }

  if (normalized.includes("history")) {
    return { action: "switch_tab", target: "invoice_tabs", tab: "History" };
  }

  if (normalized.includes("due date") || normalized.includes("next friday")) {
    return { action: "set_field", target: "due_date_editor", value: "2026-09-04" };
  }

  return { action: "done", target: "lab" };
}

function sameAction(actual, expected) {
  return Object.entries(expected).every(([key, value]) => actual[key] === value);
}

const results = tasks.map((task) => {
  const action = predictAction(task.goal);
  return {
    goal: task.goal,
    action,
    validTarget: validTargets.has(action.target),
    correct: sameAction(action, task.expected),
  };
});

const passed = results.filter((result) => result.correct).length;
const valid = results.filter((result) => result.validTarget).length;
const controlsWithVendorMetadata = agentManifest.controls.filter(
  (control) => control.vendor === "devexpress" && control.component && control.actions.length > 0,
).length;
const controlsWithExecutableLocations = agentManifest.controls.filter(
  (control) =>
    control.actions.every((action) =>
      action.locations?.every((location) => location.selector && location.executor?.strategy),
    ),
).length;

console.table(results.map((result) => ({
  goal: result.goal,
  action: result.action.action,
  target: result.action.target,
  validTarget: result.validTarget,
  correct: result.correct,
})));

console.log(
  JSON.stringify(
    {
      tasks: results.length,
      validActionRate: valid / results.length,
      firstActionAccuracy: passed / results.length,
      controlsWithVendorMetadata,
      controlsWithExecutableLocations,
      recommendedNextStep: "Replace predictAction with the local model adapter and keep this eval as the gate.",
    },
    null,
    2,
  ),
);

if (
  passed !== results.length ||
  valid !== results.length ||
  controlsWithVendorMetadata !== agentManifest.controls.length ||
  controlsWithExecutableLocations !== agentManifest.controls.length
) {
  process.exitCode = 1;
}
