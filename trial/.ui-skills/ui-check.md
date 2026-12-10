---
step: 3
storybook_major: 11
source_dir: src
scan_dirs: [src, tests, .storybook]
violations_baseline: ui/violations/baseline.json
visual_dir: ui/visual
storybook_static_dir: storybook-static
key_page_tag: key-page
visual_command: pnpm exec playwright test --project=visual --pass-with-no-tests
base_ref: origin/main
protected_in_feature_changes:
  - ui/visual/**
  - ui/violations/**
  - .ui-skills/**
  - .oxlintrc.json
  - .storybook/**
  - vite.config.ts
  - playwright.config.ts
  - terrazzo.config.ts
  - tsconfig*.json
  - package.json
  - pnpm-lock.yaml
  - pnpm-workspace.yaml
  - tests/visual/**
  - /.github/**
  - /scripts/**
ci_only_levels: [slow]
level_budget_seconds: {fast: 120}
levels:
  fast:
    - {part: tailoring, run: node .ui-skills/scripts/ui-check.mjs tailoring}
    - {part: toolchain, run: node .ui-skills/scripts/ui-check.mjs toolchain}
    - {part: tokens, run: node .ui-skills/scripts/check-tokens.mjs}
    - {part: lint, run: pnpm exec oxlint --deny-warnings}
    - {part: ui-lint, run: node .ui-skills/scripts/ui-check.mjs ui-lint}
    - {part: types, run: pnpm exec tsc -b}
    - {part: coverage, run: node .ui-skills/scripts/ui-check.mjs coverage}
    - {part: diff, run: node .ui-skills/scripts/ui-check.mjs diff}
    - {part: stories, run: pnpm exec vitest run --project=storybook}
  slow:
    - {part: build, run: pnpm run build && pnpm run build-storybook --quiet}
    - {part: visual, run: node .ui-skills/scripts/ui-check.mjs visual}
    - {part: e2e, run: pnpm exec playwright test --project=e2e}
---

# ui-check tailoring

Checks of this project, in two levels. Written by the ui-check skill; scripts read only its front matter.

## Notes

- Step 3 of 3: tokens and lint, Storybook with the state matrices and the fast level, visual references and the
  slow level.
- The slow level runs only in CI: visual references are rendered there, in a pinned browser image.
