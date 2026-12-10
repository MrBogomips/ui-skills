# Changelog

All notable changes to this plugin. Versions follow semantic versioning; while the version is 0.x, a new minor
version may be incompatible.

## 0.2.0

Follows suite contract 0.4, principles 0.5 and taxonomy 0.6 (filierai-hub 0.3.0).

### Incompatible

- Tailoring files keep the values scripts read in their YAML front matter. The earlier form, a fenced
  `yaml settings` block in the body, makes every check report "not run" until the file is converted with
  `node .ui-skills/scripts/ui-check.mjs tailoring --convert`, which moves the block into the front matter verbatim
  and keeps every value, comment and unknown key. Copy the new scripts into the project, then convert.

### Added

- `tailoring` check in the fast level, with rule UI-D7: every tailoring file keeps its settings in its front
  matter, and no key is set by two files.
- Execution traces: when `HARNESS_TRACE_DIR` names an absolute folder, every run of the check scripts appends one
  event to `ui-skills.jsonl` there, with names, times and outcomes only. A level records its parts as phases.
  Without the variable nothing is written; a trace that cannot be written never changes the outcome of a check.

## 0.1.0

First release: the `ui-tokens`, `ui-kit`, `ui-feature` and `ui-check` skills, the `ui-reviewer` agent, the two
check levels and the trial project.
