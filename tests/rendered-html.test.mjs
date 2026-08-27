import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the accessibility extension example shell", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>Accessibility Extension Example<\/title>/i);
  assert.match(html, /Accessibility extension example/);
  assert.match(html, /Agent-readable metadata/);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton|Your site is taking shape/);
});

test("contains the MVP control, brain, and trace primitives", async () => {
  const page = await readFile(new URL("../app/control-lab.tsx", import.meta.url), "utf8");
  const layout = await readFile(new URL("../app/layout.tsx", import.meta.url), "utf8");
  const css = await readFile(new URL("../app/globals.css", import.meta.url), "utf8");

  assert.match(page, /devextreme-react\/data-grid/);
  assert.match(page, /Raw Accessibility Slice/);
  assert.match(page, /Normalized Control Pack/);
  assert.match(page, /Agent Metadata Manifest/);
  assert.match(page, /data-agent-vendor/);
  assert.match(page, /data-agent-component/);
  assert.match(page, /Judge Trace Dataset/);
  assert.match(page, /predictAction/);
  assert.match(page, /filter_column/);
  assert.match(layout, /Accessibility Extension Example/);
  assert.match(css, /devextreme\/dist\/css\/dx\.light\.css/);
});
