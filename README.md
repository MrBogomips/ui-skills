# ui-skills

Claude Code plugin with skills for the frontend flow: design tokens, UI kit, features, prototypes and checks.
The guide stack is React, TypeScript, Storybook and Playwright.

## Status

The plugin does not release any skill yet. This repository currently holds:

- the plugin manifest and the suite declaration (`filierai.yml`), checked in CI;
- `trial/`, a minimal project that exercises the toolchain the plugin will configure.

## Trial project

`trial/` is a small React, TypeScript and Vite application with one kit component. It shows the setup the skills
will produce in a target project:

- **Storybook 11 with its official skills.** The skills are installed with the Storybook tooling and committed
  as they are; `skills-lock.json` records their version, which matches the Storybook version in `package.json`.
- **Story tests with accessibility as an error.** Stories run as tests in a real browser, and an accessibility
  violation fails the run.
- **Design tokens in the DTCG 2025.10 format.** `tokens/` is the only source: a resolver document combines the
  base tokens with a light and a dark theme. Terrazzo compiles it to CSS variables and typed JavaScript in
  `src/tokens/`, lints the tokens in every theme, and the check fails when a generated file was edited by hand.

Requirements: Node.js 22.12 or later and pnpm.

```sh
pnpm --dir trial install --frozen-lockfile
pnpm --dir trial exec playwright install chromium
pnpm --dir trial run check        # tokens, lint, build, story tests
pnpm --dir trial run storybook    # browse the stories
```

## Suite conformance

The plugin follows the FilierAI suite contract and works on its own. `filierai.yml` declares the contract,
principles and taxonomy versions and the skills the plugin ships; `PRINCIPLES.md` is a generated copy of the
suite principles. CI runs the suite conformance checks on every pull request.

## License

MIT. See [LICENSE](LICENSE).
