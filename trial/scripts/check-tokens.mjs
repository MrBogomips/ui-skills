// Token checks:
// 1. lint the tokens once per context of every modifier (the linter only reads
//    the default context of a resolver document);
// 2. rebuild the outputs and fail when they differ from the committed files.
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, cpSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const root = path.join(import.meta.dirname, '..')
const tokensDir = path.join(root, 'tokens')
const resolverFile = 'tokens.resolver.json'
const outputDir = path.join(root, 'src', 'tokens')

const tz = path.join(root, 'node_modules', '.bin', 'tz')

function run(command, args) {
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit' })
  if (result.error) throw result.error
  return result.status === 0
}

function lintEveryContext() {
  const resolver = JSON.parse(readFileSync(path.join(tokensDir, resolverFile), 'utf8'))
  const workDir = mkdtempSync(path.join(tmpdir(), 'tokens-check-'))
  let passed = true
  try {
    cpSync(tokensDir, workDir, { recursive: true })
    for (const [modifier, definition] of Object.entries(resolver.modifiers ?? {})) {
      for (const context of Object.keys(definition.contexts)) {
        const variant = {
          ...resolver,
          modifiers: { ...resolver.modifiers, [modifier]: { ...definition, default: context } },
        }
        const variantFile = path.join(workDir, resolverFile)
        writeFileSync(variantFile, JSON.stringify(variant, null, 2))
        console.log(`Linting tokens with ${modifier}=${context}`)
        if (!run(tz, ['check', variantFile])) passed = false
      }
    }
  } finally {
    rmSync(workDir, { recursive: true, force: true })
  }
  return passed
}

function outputsAreCurrent() {
  if (!run(tz, ['build'])) return false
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

if (readdirSync(tokensDir).length === 0) {
  console.error(`No token files found in ${tokensDir}`)
  process.exit(1)
}

const lintPassed = lintEveryContext()
const outputsCurrent = outputsAreCurrent()
process.exit(lintPassed && outputsCurrent ? 0 : 1)
