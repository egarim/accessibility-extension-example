# Accessibility Extension Example

A local experiment for making rich UI components easier for AI agents to read
and operate.

The example uses DevExtreme React controls and adds a thin metadata layer on top
of normal accessibility signals:

- `aria-label` values for the browser accessibility tree
- `data-agent-*` attributes for vendor, component, semantic, and action metadata
- `data-agent-action` markers for executor-facing action locations
- executor strategy hints such as `focus_keyboard_select`

The goal is to prove that agents do not need to guess from screenshots or raw
coordinates. A small model can choose a semantic action, while a deterministic
executor uses declared metadata to manipulate the UI.

## Run

```bash
npm install
npm run dev
```

Open the local URL printed by the dev server.

## Verify

```bash
npm test
npm run eval:mvp
```

`npm run eval:mvp` checks the seed task set and verifies that the metadata
contains executable locations for the agent.

## Core Files

- `app/control-lab.tsx`: DevExtreme UI, agent metadata, action manifest, trace UI
- `scripts/telekinesis-devexpress-eval.mjs`: replay evaluator for the MVP policy
- `tests/rendered-html.test.mjs`: rendered shell and metadata regression tests

## Current Lesson

Knowing where an action lives is not enough. The metadata should also describe
how to execute it. In this example, a DevExtreme select box is most reliably
operated by focusing the accessible combobox and using keyboard selection.
