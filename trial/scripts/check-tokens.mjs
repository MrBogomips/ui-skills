// Token checks:
// 1. lint the tokens once per context of every modifier (the linter only reads
//    the default context of a resolver document);
// 2. rebuild the outputs and fail when they differ from the committed files.
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'

const root = path.join(import.meta.dirname, '..')
const tokensDir = path.join(root, 'tokens')
const resolverFile = 'tokens.resolver.json'
const outputDir = path.join(root, 'src', 'tokens')

// The CLI entry file, started with the current Node.js binary so that the
// script does not depend on the shell or on the platform's executable shims.
function terrazzoCli() {
  const require = createRequire(import.meta.url)
  const manifestPath = require.resolve('@terrazzo/cli/package.json')
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
  return path.join(path.dirname(manifestPath), manifest.bin.tz)
}

const cli = terrazzoCli()

function tz(args) {
  const result = spawnSync(process.execPath, [cli, ...args], { cwd: root, stdio: 'inherit' })
  if (result.error) throw result.error
  return result.status === 0
}

function lintEveryContext() {
  const resolver = JSON.parse(readFileSync(path.join(tokensDir, resolverFile), 'utf8'))
  const modifiers = Object.entries(resolver.modifiers ?? {})
  if (modifiers.length === 0) return tz(['check'])

  const workDir = mkdtempSync(path.join(tmpdir(), 'tokens-check-'))
  let passed = true
  try {
    cpSync(tokensDir, workDir, { recursive: true })
    const variantFile = path.join(workDir, resolverFile)
    for (const [modifier, definition] of modifiers) {
      for (const context of Object.keys(definition.contexts)) {
        const variant = {
          ...resolver,
          modifiers: { ...resolver.modifiers, [modifier]: { ...definition, default: context } },
        }
        writeFileSync(variantFile, JSON.stringify(variant, null, 2))
        console.log(`Linting tokens with ${modifier}=${context}`)
        if (!tz(['check', variantFile])) passed = false
      }
    }
  } finally {
    rmSync(workDir, { recursive: true, force: true })
  }
  return passed
}

function outputsAreCurrent() {
  if (!tz(['build'])) return false
  // Compares the working tree with the index, so staged outputs count as committed.
  const git = (args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim()
  const changed = [
    git(['diff', '--name-only', '--', outputDir]),
    git(['ls-files', '--others', '--exclude-standard', '--', outputDir]),
  ]
    .filter(Boolean)
    .join('\n')
  if (changed === '') return true
  console.error(
    `Generated token files differ from the committed ones:\n${changed}\n` +
      'They are build outputs: change the files in tokens/ and run "pnpm run tokens:build".',
  )
  return false
}

const lintPassed = lintEveryContext()
const outputsCurrent = outputsAreCurrent()
process.exit(lintPassed && outputsCurrent ? 0 : 1)
