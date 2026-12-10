---
checks:
  - id: fast-level
    run: "node .ui-skills/scripts/ui-check.mjs level fast"
    rules: [UI-D4]
  - id: slow-level
    run: "node .ui-skills/scripts/ui-check.mjs level slow"
    rules: [UI-D4]
  - id: tailoring
    run: "node .ui-skills/scripts/ui-check.mjs tailoring"
    rules: [UI-D7]
  - id: toolchain
    run: "node .ui-skills/scripts/ui-check.mjs toolchain"
    rules: [UI-D6]
  - id: ui-lint
    run: "node .ui-skills/scripts/ui-check.mjs ui-lint"
    rules: [UI-A1, UI-D3]
  - id: diff
    run: "node .ui-skills/scripts/ui-check.mjs diff"
    rules: [UI-D1, UI-D2]
  - id: stories
    run: "pnpm exec vitest run --project=storybook"
    rules: [UI-A1]
  - id: visual
    run: "node .ui-skills/scripts/ui-check.mjs visual"
    rules: [UI-D1, UI-D5]
  - id: e2e
    run: "pnpm exec playwright test --project=e2e"
    rules: [UI-A2]
---

# ui-check checks

Commands run from the project root. Exit status: 0 passed, 1 failed, 3 not run, 2 wrong usage.

- **Fast level**, at every close: form of the tailoring files, toolchain, tokens, the project's linter, `ui-lint`, types, `coverage`, `diff`,
  story tests with accessibility as an error. Budget: two minutes.
- **Slow level**, in CI and on pull requests only: builds, `visual` and `e2e`. Outside CI it is not run.
- `visual` compares kit stories and key pages with `visual_dir`. A story without a reference makes it not run.
  `visual --update` refuses to run unless the CI references job sets `UI_VISUAL_REFERENCES=write`; it writes
  only missing references and those that differ beyond the comparison threshold, and removes references without
  a story.
- `tailoring` fails on a tailoring file whose settings are not in its front matter, or on a key two files set.
  `tailoring --convert` moves a settings block of the earlier form into the front matter, verbatim.
- The parts of each level are listed in the tailoring (`levels`); every part reports in the format of the
  reviewer report, closed by the findings block with `source: check`.
