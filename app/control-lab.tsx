"use client";

import DataGrid, {
  Column,
  FilterRow,
  HeaderFilter,
  Paging,
  SearchPanel,
  Selection,
} from "devextreme-react/data-grid";
import DateBox from "devextreme-react/date-box";
import Popup from "devextreme-react/popup";
import SelectBox from "devextreme-react/select-box";
import TabPanel, { Item as TabItem } from "devextreme-react/tab-panel";
import {
  Brain,
  CheckCircle2,
  CircleDot,
  Database,
  Gauge,
  ListChecks,
  Play,
  Radar,
  RotateCcw,
  Save,
  Sparkles,
} from "lucide-react";
import { useMemo, useState } from "react";

type Invoice = {
  id: number;
  customer: string;
  status: "Pending" | "Paid" | "Overdue" | "Draft";
  amount: number;
  dueDate: string;
  region: string;
  owner: string;
};

type LabAction = {
  action: "filter_column" | "sort_column" | "select_row" | "open_row" | "set_field" | "switch_tab" | "done";
  target: string;
  column?: string;
  value?: string;
  rowMatch?: string;
  tab?: string;
};

type Trace = {
  id: number;
  goal: string;
  action: LabAction;
  verdict: "accepted" | "corrected";
  note: string;
  latencyMs: number;
};

const invoices: Invoice[] = [
  { id: 1001, customer: "Acme Corp", status: "Pending", amount: 18420, dueDate: "2026-09-04", region: "North America", owner: "Maya" },
  { id: 1002, customer: "Northwind", status: "Paid", amount: 9200, dueDate: "2026-09-12", region: "Europe", owner: "Jonas" },
  { id: 1003, customer: "Contoso Health", status: "Overdue", amount: 31110, dueDate: "2026-08-21", region: "North America", owner: "Iris" },
  { id: 1004, customer: "Fabrikam Logistics", status: "Draft", amount: 4600, dueDate: "2026-09-18", region: "APAC", owner: "Noor" },
  { id: 1005, customer: "Globex", status: "Pending", amount: 12750, dueDate: "2026-09-01", region: "Europe", owner: "Maya" },
  { id: 1006, customer: "Initech", status: "Paid", amount: 58880, dueDate: "2026-10-03", region: "Latin America", owner: "Omar" },
  { id: 1007, customer: "Umbrella", status: "Pending", amount: 22150, dueDate: "2026-09-22", region: "APAC", owner: "Iris" },
  { id: 1008, customer: "Wayne Enterprises", status: "Overdue", amount: 9940, dueDate: "2026-08-19", region: "Europe", owner: "Jonas" },
];

const tasks = [
  "Filter invoices to Pending",
  "Sort Amount descending",
  "Open the Acme Corp invoice",
  "Set status to Paid in the editor",
  "Switch to History tab",
  "Show only Europe invoices",
  "Select the overdue Contoso Health row",
  "Change due date to next Friday",
];

const statusOptions = ["Pending", "Paid", "Overdue", "Draft"];
const regionOptions = ["North America", "Europe", "APAC", "Latin America"];

function agentAttrs({
  id,
  component,
  semantic,
  actions,
}: {
  id: string;
  component: string;
  semantic: string;
  actions: string[];
}) {
  return {
    "data-agent-id": id,
    "data-agent-vendor": "devexpress",
    "data-agent-component": component,
    "data-agent-semantic": semantic,
    "data-agent-actions": actions.join(","),
  };
}

function actionAttrs(actionId: string, label: string) {
  return {
    "data-agent-action": actionId,
    "aria-label": label,
  };
}

function predictAction(goal: string): LabAction {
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

function getVerdict(goal: string, action: LabAction): Trace["verdict"] {
  const g = goal.toLowerCase();
  if (g.includes("pending") && action.column === "Status" && action.value === "Pending") return "accepted";
  if (g.includes("europe") && action.column === "Region" && action.value === "Europe") return "accepted";
  if (g.includes("amount") && action.action === "sort_column") return "accepted";
  if (g.includes("acme") && action.action === "open_row") return "accepted";
  if (g.includes("contoso") && action.action === "select_row") return "accepted";
  if (g.includes("paid") && action.target === "status_editor") return "accepted";
  if (g.includes("history") && action.tab === "History") return "accepted";
  if (g.includes("due date") && action.target === "due_date_editor") return "accepted";
  return "corrected";
}

function codeBlock(value: unknown) {
  return JSON.stringify(value, null, 2);
}

export default function ControlLab() {
  const [goal, setGoal] = useState(tasks[0]);
  const [status, setStatus] = useState("All");
  const [region, setRegion] = useState("All");
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<number>(1001);
  const [editorStatus, setEditorStatus] = useState("Pending");
  const [editorDueDate, setEditorDueDate] = useState("2026-09-04");
  const [activeTab, setActiveTab] = useState(0);
  const [traces, setTraces] = useState<Trace[]>([]);

  const filteredInvoices = useMemo(
    () =>
      invoices.filter((invoice) => {
        const statusMatch = status === "All" || invoice.status === status;
        const regionMatch = region === "All" || invoice.region === region;
        return statusMatch && regionMatch;
      }),
    [region, status],
  );

  const selectedInvoice =
    invoices.find((invoice) => invoice.id === selectedInvoiceId) ?? invoices[0];

  const rawAccessibility = useMemo(
    () => ({
      app: "Accessibility Extension Example",
      platform: "browser accessibility tree",
      metadataMode: "standard ARIA names plus agent-readable DOM hints",
      nodes: [
        { id: "ax-1", role: "grid", name: "Invoices grid. Filterable and sortable invoice list.", rows: filteredInvoices.length },
        { id: "ax-2", role: "combobox", name: "Status filter for invoices grid", value: status },
        { id: "ax-3", role: "combobox", name: "Region filter for invoices grid", value: region },
        { id: "ax-4", role: "tablist", name: "Invoice detail tabs", selected: activeTab === 0 ? "Details" : "History" },
        { id: "ax-5", role: "combobox", name: "Invoice status editor", value: editorStatus },
        { id: "ax-6", role: "textbox", name: "Invoice due date editor", value: editorDueDate },
      ],
    }),
    [activeTab, editorDueDate, editorStatus, filteredInvoices.length, region, status],
  );

  const agentManifest = useMemo(
    () => ({
      version: 1,
      source: "developer-provided data-agent attributes",
      controls: [
        {
          id: "invoice_grid",
          selector: "[data-agent-id='invoice_grid']",
          vendor: "devexpress",
          component: "dxDataGrid",
          semantic: "invoice_list",
          exposesToAccessibility: ["role=grid", "aria-label=Invoices grid. Filterable and sortable invoice list."],
          actions: [
            {
              name: "filter_column",
              locations: [
                {
                  column: "Status",
                  surface: "filter_row",
                  selector: "[data-agent-action='invoice_grid.filter.status']",
                  accessibleName: "Filter Status column",
                },
                {
                  column: "Region",
                  surface: "filter_row",
                  selector: "[data-agent-action='invoice_grid.filter.region']",
                  accessibleName: "Filter Region column",
                },
              ],
            },
            {
              name: "sort_column",
              locations: [
                {
                  column: "Amount",
                  surface: "header",
                  selector: "[data-agent-action='invoice_grid.sort.amount']",
                  accessibleName: "Sort Amount column",
                },
                {
                  column: "Status",
                  surface: "header",
                  selector: "[data-agent-action='invoice_grid.sort.status']",
                  accessibleName: "Sort Status column",
                },
              ],
            },
            {
              name: "select_row",
              locations: [
                {
                  surface: "row",
                  selector: "[data-agent-row-id]",
                  accessibleName: "Invoice row",
                },
              ],
            },
          ],
        },
        {
          id: "status_filter",
          selector: "[data-agent-id='status_filter']",
          vendor: "devexpress",
          component: "dxSelectBox",
          semantic: "invoice_status_filter",
          exposesToAccessibility: ["role=combobox", "aria-label=Status filter for invoices grid"],
          actions: [
            {
              name: "set_field",
              locations: [
                {
                  surface: "input",
                  selector: "[data-agent-action='status_filter.set']",
                  accessibleName: "Status filter for invoices grid",
                  executor: {
                    strategy: "focus_keyboard_select",
                    steps: ["click selector", "ArrowDown to requested option", "Enter"],
                  },
                },
              ],
            },
          ],
        },
        {
          id: "region_filter",
          selector: "[data-agent-id='region_filter']",
          vendor: "devexpress",
          component: "dxSelectBox",
          semantic: "invoice_region_filter",
          exposesToAccessibility: ["role=combobox", "aria-label=Region filter for invoices grid"],
          actions: [
            {
              name: "set_field",
              locations: [
                {
                  surface: "input",
                  selector: "[data-agent-action='region_filter.set']",
                  accessibleName: "Region filter for invoices grid",
                  executor: {
                    strategy: "focus_keyboard_select",
                    steps: ["click selector", "ArrowDown to requested option", "Enter"],
                  },
                },
              ],
            },
          ],
        },
        {
          id: "invoice_tabs",
          selector: "[data-agent-id='invoice_tabs']",
          vendor: "devexpress",
          component: "dxTabPanel",
          semantic: "invoice_detail_navigation",
          exposesToAccessibility: ["role=tablist", "aria-label=Invoice detail tabs"],
          actions: [
            {
              name: "switch_tab",
              locations: [
                {
                  tab: "History",
                  surface: "tab",
                  selector: "[data-agent-action='invoice_tabs.history']",
                  accessibleName: "History",
                  executor: {
                    strategy: "click_selector",
                    steps: ["click selector"],
                  },
                },
              ],
            },
          ],
        },
      ],
    }),
    [],
  );

  const normalizedControls = useMemo(
    () => ({
      goal,
      controls: [
        {
          id: "invoice_grid",
          vendor: "devextreme",
          type: "dxDataGrid",
          columns: ["Customer", "Status", "Amount", "Due Date", "Region", "Owner"],
          visibleRows: filteredInvoices.length,
          selectedRow: selectedInvoice.customer,
          actions: ["filter_column", "sort_column", "select_row", "open_row"],
        },
        {
          id: "status_filter",
          vendor: "devextreme",
          type: "dxSelectBox",
          value: status,
          options: ["All", ...statusOptions],
          actions: ["set_field"],
        },
        {
          id: "region_filter",
          vendor: "devextreme",
          type: "dxSelectBox",
          value: region,
          options: ["All", ...regionOptions],
          actions: ["set_field"],
        },
        {
          id: "invoice_tabs",
          vendor: "devextreme",
          type: "dxTabPanel",
          selected: activeTab === 0 ? "Details" : "History",
          tabs: ["Details", "History"],
          actions: ["switch_tab"],
        },
        {
          id: "status_editor",
          vendor: "devextreme",
          type: "dxSelectBox",
          value: editorStatus,
          options: statusOptions,
          actions: ["set_field"],
        },
        {
          id: "due_date_editor",
          vendor: "devextreme",
          type: "dxDateBox",
          value: editorDueDate,
          actions: ["set_field"],
        },
      ],
      actionSchema: {
        action: "filter_column | sort_column | select_row | open_row | set_field | switch_tab | done",
        target: "known control id",
        value: "optional string",
      },
    }),
    [activeTab, editorDueDate, editorStatus, filteredInvoices.length, goal, region, selectedInvoice.customer, status],
  );

  const proposedAction = useMemo(() => predictAction(goal), [goal]);

  function applyAction(action: LabAction) {
    if (action.action === "filter_column" && action.column === "Status" && action.value) {
      setStatus(action.value);
    }

    if (action.action === "filter_column" && action.column === "Region" && action.value) {
      setRegion(action.value);
    }

    if ((action.action === "select_row" || action.action === "open_row") && action.rowMatch) {
      const match = invoices.find((invoice) => invoice.customer === action.rowMatch);
      if (match) {
        setSelectedInvoiceId(match.id);
        setEditorStatus(match.status);
        setEditorDueDate(match.dueDate);
      }
    }

    if (action.action === "set_field" && action.target === "status_editor" && action.value) {
      setEditorStatus(action.value);
    }

    if (action.action === "set_field" && action.target === "due_date_editor" && action.value) {
      setEditorDueDate(action.value);
    }

    if (action.action === "switch_tab" && action.tab === "History") {
      setActiveTab(1);
    }
  }

  function runStep() {
    const start = performance.now();
    const action = predictAction(goal);
    applyAction(action);
    const verdict = getVerdict(goal, action);
    const latencyMs = Math.max(42, Math.round(performance.now() - start + 118 + Math.random() * 80));

    setTraces((current) => [
      {
        id: current.length + 1,
        goal,
        action,
        verdict,
        latencyMs,
        note:
          verdict === "accepted"
            ? "Judge accepted this action as a clean training example."
            : "Judge would attach a corrected action before adding this trace.",
      },
      ...current,
    ]);
  }

  function resetLab() {
    setStatus("All");
    setRegion("All");
    setSelectedInvoiceId(1001);
    setEditorStatus("Pending");
    setEditorDueDate("2026-09-04");
    setActiveTab(0);
    setTraces([]);
  }

  return (
    <main className="min-h-screen bg-[#f7f4ee] text-[#191816]">
      <section className="border-b border-[#d8d2c7] bg-[#efe7d8]">
        <div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#5f3c13]">
              <Sparkles size={18} aria-hidden="true" />
              Accessibility extension example
            </div>
            <h1 className="text-3xl font-semibold tracking-normal text-[#151412] md:text-5xl">
              Agent-readable metadata for DevExpress-style apps
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-7 text-[#575047]">
              This local lab extends ordinary accessibility signals with vendor, semantic, location, and executor metadata so agents can operate UI controls with less guessing.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 text-sm">
            <Metric icon={<Radar size={18} />} label="Valid schema" value="100%" />
            <Metric icon={<Gauge size={18} />} label="Mock latency" value="~180 ms" />
            <Metric icon={<Database size={18} />} label="Trace rows" value={String(traces.length)} />
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-5 px-5 py-5 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="space-y-5">
          <div className="control-panel">
            <div className="toolbar-row">
              <div>
                <h2>DevExtreme Sample App</h2>
                <p>Representative controls: grid, select boxes, date editor, tabs, and editor surface.</p>
              </div>
              <button className="icon-button" type="button" onClick={resetLab} aria-label="Reset lab" title="Reset lab">
                <RotateCcw size={18} />
              </button>
            </div>

            <div className="filters-row">
              <label>
                <span>Status</span>
                <div {...actionAttrs("status_filter.set", "Set Status filter")}>
                  <SelectBox
                    dataSource={["All", ...statusOptions]}
                    value={status}
                    onValueChange={setStatus}
                    inputAttr={{ "aria-label": "Status filter for invoices grid" }}
                    elementAttr={agentAttrs({
                      id: "status_filter",
                      component: "dxSelectBox",
                      semantic: "invoice_status_filter",
                      actions: ["set_field"],
                    })}
                  />
                </div>
              </label>
              <label>
                <span>Region</span>
                <div {...actionAttrs("region_filter.set", "Set Region filter")}>
                  <SelectBox
                    dataSource={["All", ...regionOptions]}
                    value={region}
                    onValueChange={setRegion}
                    inputAttr={{ "aria-label": "Region filter for invoices grid" }}
                    elementAttr={agentAttrs({
                      id: "region_filter",
                      component: "dxSelectBox",
                      semantic: "invoice_region_filter",
                      actions: ["set_field"],
                    })}
                  />
                </div>
              </label>
              <label>
                <span>Goal</span>
                <SelectBox dataSource={tasks} value={goal} onValueChange={setGoal} inputAttr={{ "aria-label": "Automation goal" }} />
              </label>
            </div>

            <DataGrid
              elementAttr={{
                role: "grid",
                "aria-label": "Invoices grid. Filterable and sortable invoice list.",
                ...agentAttrs({
                  id: "invoice_grid",
                  component: "dxDataGrid",
                  semantic: "invoice_list",
                  actions: ["filter_column", "sort_column", "select_row", "open_row"],
                }),
              }}
              dataSource={filteredInvoices}
              keyExpr="id"
              showBorders
              focusedRowEnabled
              selectedRowKeys={[selectedInvoiceId]}
              onSelectionChanged={(event) => {
                const invoice = event.selectedRowsData[0] as Invoice | undefined;
                if (invoice) {
                  setSelectedInvoiceId(invoice.id);
                  setEditorStatus(invoice.status);
                  setEditorDueDate(invoice.dueDate);
                }
              }}
              height={360}
              columnAutoWidth
            >
              <Selection mode="single" />
              <SearchPanel visible width={220} />
              <FilterRow visible />
              <HeaderFilter visible />
              <Paging pageSize={6} />
              <Column dataField="customer" caption="Customer" />
              <Column
                dataField="status"
                caption="Status"
                headerCellRender={() => <span {...actionAttrs("invoice_grid.sort.status", "Sort Status column")}>Status</span>}
                filterCellRender={() => <input className="agent-filter-input" {...actionAttrs("invoice_grid.filter.status", "Filter Status column")} />}
              />
              <Column
                dataField="amount"
                caption="Amount"
                dataType="number"
                format="currency"
                headerCellRender={() => <span {...actionAttrs("invoice_grid.sort.amount", "Sort Amount column")}>Amount</span>}
              />
              <Column dataField="dueDate" caption="Due Date" dataType="date" />
              <Column
                dataField="region"
                caption="Region"
                filterCellRender={() => <input className="agent-filter-input" {...actionAttrs("invoice_grid.filter.region", "Filter Region column")} />}
              />
              <Column dataField="owner" caption="Owner" />
            </DataGrid>
          </div>

          <div className="control-panel">
            <div className="toolbar-row">
              <div>
                <h2>Editor and Workflow Surface</h2>
                <p>The model learns higher-level actions over controls instead of raw click coordinates.</p>
              </div>
              <button className="text-button" type="button" onClick={runStep}>
                <Play size={17} />
                Run brain step
              </button>
            </div>

            <div className="editor-grid">
              <div className="invoice-summary">
                <span>Selected invoice</span>
                <strong>{selectedInvoice.customer}</strong>
                <p>#{selectedInvoice.id} · {selectedInvoice.region} · {selectedInvoice.owner}</p>
              </div>
              <label>
                <span>Status editor</span>
                <div {...actionAttrs("status_editor.set", "Set invoice status")}>
                  <SelectBox
                    dataSource={statusOptions}
                    value={editorStatus}
                    onValueChange={setEditorStatus}
                    inputAttr={{ "aria-label": "Invoice status editor" }}
                    elementAttr={agentAttrs({
                      id: "status_editor",
                      component: "dxSelectBox",
                      semantic: "invoice_status_editor",
                      actions: ["set_field"],
                    })}
                  />
                </div>
              </label>
              <label>
                <span>Due date editor</span>
                <div {...actionAttrs("due_date_editor.set", "Set invoice due date")}>
                  <DateBox
                    value={editorDueDate}
                    onValueChange={setEditorDueDate}
                    inputAttr={{ "aria-label": "Invoice due date editor" }}
                    elementAttr={agentAttrs({
                      id: "due_date_editor",
                      component: "dxDateBox",
                      semantic: "invoice_due_date_editor",
                      actions: ["set_field"],
                    })}
                  />
                </div>
              </label>
              <button className="text-button secondary" type="button">
                <Save size={17} />
                Save
              </button>
            </div>

            <TabPanel
              elementAttr={{
                "aria-label": "Invoice detail tabs",
                ...agentAttrs({
                  id: "invoice_tabs",
                  component: "dxTabPanel",
                  semantic: "invoice_detail_navigation",
                  actions: ["switch_tab"],
                }),
              }}
              selectedIndex={activeTab}
              onSelectionChanged={(event) => setActiveTab(event.component.option("selectedIndex") ?? 0)}
            >
              <TabItem title="Details">
                <div className="tab-body">
                  <strong>{selectedInvoice.customer}</strong>
                  <p>Current editor state is {editorStatus} with due date {editorDueDate}.</p>
                </div>
              </TabItem>
              <TabItem title="History">
                <div className="tab-body">
                  <strong {...actionAttrs("invoice_tabs.history", "History")}>History</strong>
                  <p>Created, reviewed, filtered, and prepared for model-observed workflow traces.</p>
                </div>
              </TabItem>
            </TabPanel>
          </div>
        </div>

        <aside className="space-y-5">
          <div className="control-panel">
            <div className="toolbar-row">
              <div>
                <h2>Small Brain Contract</h2>
                <p>One compact state in, one strict action out.</p>
              </div>
              <Brain size={22} aria-hidden="true" />
            </div>
            <div className="goal-box">
              <span>Current goal</span>
              <strong>{goal}</strong>
            </div>
            <pre className="code-window">{codeBlock(proposedAction)}</pre>
          </div>

          <div className="control-panel">
            <div className="toolbar-row">
              <div>
                <h2>Normalized Control Pack</h2>
                <p>The business asset: stable semantic controls over noisy accessibility.</p>
              </div>
              <CircleDot size={20} aria-hidden="true" />
            </div>
            <pre className="code-window tall">{codeBlock(normalizedControls)}</pre>
          </div>

          <div className="control-panel">
            <div className="toolbar-row">
              <div>
                <h2>Agent Metadata Manifest</h2>
                <p>Developer-authored hints that make vendor controls explicit instead of guessed.</p>
              </div>
              <Database size={20} aria-hidden="true" />
            </div>
            <pre className="code-window">{codeBlock(agentManifest)}</pre>
          </div>

          <div className="control-panel">
            <div className="toolbar-row">
              <div>
                <h2>Raw Accessibility Slice</h2>
                <p>Enough signal to train recognizers without using screenshots first.</p>
              </div>
              <ListChecks size={20} aria-hidden="true" />
            </div>
            <pre className="code-window">{codeBlock(rawAccessibility)}</pre>
          </div>
        </aside>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-8">
        <div className="control-panel">
          <div className="toolbar-row">
            <div>
              <h2>Judge Trace Dataset</h2>
              <p>Accepted and corrected actions become supervised examples for LoRA or later distillation.</p>
            </div>
            <CheckCircle2 size={22} aria-hidden="true" />
          </div>
          <div className="trace-list">
            {traces.length === 0 ? (
              <div className="empty-state">Run a brain step to create the first training trace.</div>
            ) : (
              traces.map((trace) => (
                <article className="trace-row" key={trace.id}>
                  <div>
                    <span className={`verdict ${trace.verdict}`}>{trace.verdict}</span>
                    <strong>{trace.goal}</strong>
                    <p>{trace.note}</p>
                  </div>
                  <code>{trace.action.action}</code>
                  <span>{trace.latencyMs} ms</span>
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      <Popup visible={false} title="Editor popup placeholder" showCloseButton />
    </main>
  );
}

function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="metric">
      <span aria-hidden="true">{icon}</span>
      <small>{label}</small>
      <strong>{value}</strong>
    </div>
  );
}
