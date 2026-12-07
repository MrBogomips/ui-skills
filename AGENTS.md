# ui-skills

Claude Code plugin with skills for the frontend flow: design tokens, UI kit, features, prototypes and checks.
The guide stack is React, TypeScript, Storybook and Playwright.

## Repository layout

| Path | Role |
|------|------|
| `.claude-plugin/plugin.json` | Plugin manifest |
| `filierai.yml` | Suite declaration: contract, principles and taxonomy versions, skills and their capabilities |
| `PRINCIPLES.md` | Generated copy of the suite principles. Never edited by hand |
| `skills/`, `agents/` | Plugin content |
| `trial/` | Minimal React project used to try the toolchain the plugin configures. Not part of the plugin |
| `.github/workflows/` | CI: manifest validation, conformance checks, trial project |

## Public repository

This repository is public and written in English.

- Write content directly in English. Do not copy or translate text from private planning material.
- No client names, local paths, internal decision identifiers or working notes, in files, commits or pull requests.
- Describe what the repository does and why. Do not record rejected alternatives or the history of a decision.
- Reread every change with these rules in mind before each push.

## No AI attribution

Work is never attributed to an AI tool or model: no co-author lines, no "generated with" notes, no trailers and no
session links, in commits, pull requests, issues, comments or documents.

## Suite conformance

The plugin follows the suite contract and works on its own, without any other plugin of the suite.

- `filierai.yml` declares every skill the plugin ships. Add or change a skill and its declaration in the same
  pull request.
- The copy of the principles is generated from the suite hub. To update it, regenerate it; CI fails when it
  differs from its source. `<tag>` in the commands below is the hub release pinned in `.github/workflows/ci.yml`.
- The plugin does not depend on the consumers of its outputs and does not name them.
- An incompatible change to an output format is a major version of the plugin.

## Toolchain the plugin configures

- The plugin configures the official Storybook skills in the target project. It does not copy or rewrite them.
- Design tokens have one source, in the DTCG format. Compiled outputs are generated and never edited by hand.
- Pin exact versions in `trial/`. CI runs the trial checks with the pinned Storybook version.

## Commands

| Task | Command |
|------|---------|
| Validate the plugin | `claude plugin validate .` |
| Run the conformance checks | `pipx run --spec git+https://github.com/MrBogomips/filierai-hub@<tag> filierai-hub check plugin --root .` |
| Regenerate the principles | `pipx run --spec git+https://github.com/MrBogomips/filierai-hub@<tag> filierai-hub generate principles --out PRINCIPLES.md` |
| Install the trial project | `pnpm --dir trial install --frozen-lockfile` |
| Run the trial checks | `pnpm --dir trial run check` |

## Working documents

- `docs/` (authoritative, committed): final documentation for users of the plugin.
- Drafts, plans and other working material stay out of the repository, in the session scratchpad.

## Git / PR Working Policy

- Worktree usage: enabled
- Worktree location: integrated
- Base branch: main
- Recorded on: 2026-12-07

Branches are named `feature/<slug>` or `fix/<slug>`. Commits follow Conventional Commits:
`<type>(<scope>): <description>`, with types feat, fix, refactor, docs, test, chore, perf, ci. Changes reach `main`
through a pull request.
