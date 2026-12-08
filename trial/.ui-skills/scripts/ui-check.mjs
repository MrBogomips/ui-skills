#!/usr/bin/env node
// Checks of the frontend flow, run from the project root. Exit status: 0 passed, 1 failed, 3 not run, 2 usage.
import { spawnSync } from 'node:child_process'
import { appendFileSync, rmSync } from 'node:fs'
import path from 'node:path'
import { checkFeatures, checkKit } from './lib/coverage.mjs'
import { guardChange, toProjectPaths } from './lib/diff-guard.mjs'
import { changedFiles, projectPrefix } from './lib/git.mjs'
import { lintContext, lintProject } from './lib/lint.mjs'
import { combine, EXIT, FAIL, NOT_RUN, NotRunError, outcomeOfExit, PASS, USAGE_ERROR } from './lib/outcome.mjs'
import { loadSettings, setting } from './lib/project.mjs'
import { applyBaseline, countViolations, readBaseline, writeBaseline } from './lib/ratchet.mjs'
import { printCheck } from './lib/report.mjs'
import { checkToolchain } from './lib/toolchain.mjs'
import { compareReferences, existingReferences, visualContext, visualStories } from './lib/visual.mjs'

const USAGE = `usage: ui-check.mjs <command> [options]
  ui-lint [--update-baseline]  style and boundary rules, inline disables, against the frozen baseline
  coverage                     contracts and state matrices covered by stories with assertions
  diff [--base <ref>]          path of the feature and files a feature change may not touch
  toolchain                    supported Storybook version and its official skills
  visual [--update]            visual regression of kit stories and key pages (CI only)
  level <name>                 runs the parts of a level and gives one outcome`

const root = process.cwd()
const outcomeOf = (findings) => (findings.length > 0 ? FAIL : PASS)

function optionValue(args, name) {
  const i = args.indexOf(name)
  return i >= 0 ? args[i + 1] : undefined
}

function uiLint(settings, args) {
  const violations = lintProject(root, lintContext(settings))
  const baselineRel = setting(settings, 'violations_baseline')
  if (args.includes('--update-baseline')) {
    writeBaseline(root, baselineRel, countViolations(violations))
    return printCheck('ui-lint', {
      outcome: PASS,
      notes: [`baseline ${baselineRel} rewritten with ${violations.length} violations: commit it in a change of its own`],
    })
  }
  const { grown, shrunk } = applyBaseline(violations, readBaseline(root, baselineRel))
  const notes = [`${violations.length} violations, ${violations.length - grown.length} frozen in ${baselineRel}`]
  if (shrunk.length) notes.push(`fewer violations than frozen, the baseline can be lowered: ${shrunk.join('; ')}`)
  return printCheck('ui-lint', { outcome: outcomeOf(grown), findings: grown, notes })
}

function coverage(settings) {
  const findings = [...checkKit(root, settings), ...checkFeatures(root, settings)]
  return printCheck('coverage', { outcome: outcomeOf(findings), findings })
}

function diff(settings, args) {
  const base = optionValue(args, '--base') ?? process.env.UI_CHECK_BASE ?? setting(settings, 'base_ref')
  const files = toProjectPaths(changedFiles(root, base), projectPrefix(root))
  const { features, path: actual, findings } = guardChange(root, settings, files)
  const notes = [`${files.length} files changed against ${base}`]
  notes.push(features.length ? `features: ${features.join(', ')}; path from the diff: ${actual}` : 'no feature changed')
  return printCheck('diff', { outcome: outcomeOf(findings), findings, notes })
}

function toolchain(settings) {
  const { findings, notes } = checkToolchain(root, settings)
  return printCheck('toolchain', { outcome: outcomeOf(findings), findings, notes })
}

function runCommand(command, env = {}) {
  const result = spawnSync(command, { cwd: root, shell: true, stdio: 'inherit', env: { ...process.env, ...env } })
  if (result.error) throw new NotRunError(`cannot start "${command}": ${result.error.message}`)
  return result.status ?? 1
}

function visual(settings, args) {
  const ctx = visualContext(settings)
  const command = setting(settings, 'visual_command')
  const stories = visualStories(root, ctx)
  if (args.includes('--update')) {
    if (process.env.CI !== 'true' || process.env.UI_VISUAL_REFERENCES !== 'write') {
      console.error('Visual references are written only by the CI references workflow, never in a feature branch.')
      return USAGE_ERROR
    }
    const { orphans } = compareReferences(stories, existingReferences(root, ctx))
    for (const orphan of orphans) rmSync(path.join(root, ctx.visualDir, orphan))
    const status = runCommand(`${command} --update-snapshots=changed`)
    return printCheck('visual', { outcome: outcomeOfExit(status), notes: [`${stories.length} stories rendered: missing and changed references written, ${orphans.length} removed`] })
  }
  if (process.env.CI !== 'true') {
    return printCheck('visual', { outcome: NOT_RUN, reason: 'runs only in CI, where the references are rendered' })
  }
  const { missing, orphans } = compareReferences(stories, existingReferences(root, ctx))
  const status = runCommand(command)
  const notes = [`${stories.length - missing.length} of ${stories.length} stories compared`]
  if (orphans.length) notes.push(`references without a story, ignored: ${orphans.join(', ')}`)
  if (missing.length) notes.push(`stories without a reference: ${missing.map((s) => s.id).join(', ')}`)
  let outcome = outcomeOfExit(status)
  if (outcome === PASS && missing.length) outcome = NOT_RUN
  const reason = outcome === NOT_RUN ? 'new stories need references from the references workflow' : ''
  return printCheck('visual', { outcome, notes, reason })
}

function writeSummary(name, rows, overall) {
  const label = { [PASS]: 'passed', [FAIL]: 'failed', [NOT_RUN]: 'not run' }
  const lines = [`## Level ${name}: ${label[overall]}`, '', '| Part | Outcome | Seconds |', '|---|---|---|']
  for (const r of rows) lines.push(`| ${r.part} | ${label[r.outcome]} | ${r.seconds} |`)
  const text = lines.join('\n')
  process.stdout.write(`\n${text}\n`)
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`)
}

function level(settings, args) {
  const name = args[0]
  const parts = setting(settings, 'levels')[name]
  if (!Array.isArray(parts) || parts.length === 0) throw new NotRunError(`level "${name}" has no parts in the tailoring`)
  const ciOnly = (settings.ci_only_levels ?? []).includes(name)
  const rows = []
  for (const { part, run } of parts) {
    const started = Date.now()
    const outcome = ciOnly && process.env.CI !== 'true' ? NOT_RUN : outcomeOfExit(runCommand(run))
    rows.push({ part, outcome, seconds: ((Date.now() - started) / 1000).toFixed(1) })
  }
  const overall = combine(rows.map((r) => r.outcome))
  writeSummary(name, rows, overall)
  const budget = settings.level_budget_seconds?.[name]
  const total = rows.reduce((sum, r) => sum + Number(r.seconds), 0)
  if (budget && total > budget) console.warn(`Level ${name} took ${total.toFixed(0)} s, over its budget of ${budget} s.`)
  return EXIT[overall]
}

const COMMANDS = { 'ui-lint': uiLint, coverage, diff, toolchain, visual, level }

function main(argv) {
  const [command, ...args] = argv
  const run = COMMANDS[command]
  if (!run) {
    console.error(USAGE)
    return USAGE_ERROR
  }
  try {
    return run(loadSettings(root), args)
  } catch (error) {
    if (!(error instanceof NotRunError)) console.error(error.stack)
    return printCheck(command, { outcome: NOT_RUN, reason: error.message })
  }
}

process.exitCode = main(process.argv.slice(2))
