# ui-check rules

Each rule has a stable ID and a fixed severity: **high** lets a defect reach users unnoticed, **medium** lets a later change break the interface, **low** costs clarity or maintenance. A reviewer does not change a severity. An accepted decision whose `realizes` names a rule is an exception to it, reported as such and not as a finding. Paths in "Applies to" are the tailoring settings of the same name.

| ID | Severity | Rule | Applies to | Does not apply to | Variants | Verified by |
|----|----------|------|------------|-------------------|----------|-------------|
| UI-A1 | high | Story tests fail on any accessibility violation, and no story turns the test off. | every story | — | — | checks `stories` and `ui-lint` |
| UI-A2 | high | Critical flows pass a page accessibility scan at WCAG 2.1 AA. | end-to-end flows | — | level: `wcag-aa` | check `e2e` |
| UI-D1 | high | Visual references are rendered only in CI and change in a pull request of their own. | `visual_dir` | — | — | checks `diff` and `visual` |
| UI-D2 | high | A feature change does not touch the checks, their configuration, thresholds, baselines or references. | changes that touch a feature | changes that touch no feature | `protected_in_feature_changes` | check `diff` |
| UI-D3 | medium | Frozen violations and inline rule disables, skipped tests and per-test thresholds do not grow. | `scan_dirs` | — | `violations_baseline` | check `ui-lint` |
| UI-D4 | high | A level gives one outcome; a part that did not run makes it "not run", never passed. | both levels | — | — | the level runner; reviewer reads `not_run` |
| UI-D5 | medium | Kit stories and key pages match their approved visual references. | kit stories, stories tagged `key_page_tag` | other stories | — | check `visual` |
| UI-D6 | low | Storybook is in the supported major version, and its official skills are installed for the installed version. | the project | — | `storybook_major` | check `toolchain` |
| UI-D7 | medium | Every tailoring file keeps the values scripts read in its YAML front matter; a file in an earlier form, with a settings block in the body, is converted keeping every value. No key is set by two files. | `.ui-skills/*.md` | — | — | check `tailoring` |
