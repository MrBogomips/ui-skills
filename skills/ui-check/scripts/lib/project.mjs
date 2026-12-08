// Access to the target project: its dependencies, its tailoring settings and its files.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { NotRunError } from './outcome.mjs'

const TAILORING_DIR = '.ui-skills'
const SETTINGS_FENCE = /^```ya?ml settings[ \t]*\n([\s\S]*?)^```/m
const SKIPPED_DIRS = new Set(['node_modules', '.git', 'dist', 'storybook-static', 'test-results'])

/** Loads a package from the project's own dependencies, not from the plugin. */
export function projectRequire(root, name) {
  for (const base of new Set([root, process.cwd()])) {
    try {
      return createRequire(path.join(base, 'package.json'))(name)
    } catch {
      // try the next base
    }
  }
  throw new NotRunError(`package "${name}" is not installed in the project: add it to its devDependencies`)
}

export function parseYaml(root, text, where) {
  const { parse } = projectRequire(root, 'yaml')
  try {
    return parse(text) ?? {}
  } catch (error) {
    throw new NotRunError(`${where}: invalid YAML: ${error.message}`)
  }
}

/** Reads the settings block of every tailoring file and merges them; keys are unique across skills. */
export function loadSettings(root) {
  const dir = path.join(root, TAILORING_DIR)
  if (!existsSync(dir)) throw new NotRunError(`no tailoring folder ${TAILORING_DIR}/ in ${root}`)
  const settings = {}
  for (const name of readdirSync(dir).filter((n) => n.endsWith('.md')).sort()) {
    const rel = `${TAILORING_DIR}/${name}`
    const match = readFileSync(path.join(dir, name), 'utf8').match(SETTINGS_FENCE)
    if (!match) continue
    const values = parseYaml(root, match[1], rel)
    for (const [key, value] of Object.entries(values)) {
      if (key in settings) throw new NotRunError(`${rel}: setting "${key}" is already set by another skill`)
      settings[key] = value
    }
  }
  return settings
}

export function setting(settings, key) {
  if (settings[key] === undefined || settings[key] === null) {
    throw new NotRunError(`setting "${key}" is missing from the tailoring files in ${TAILORING_DIR}/`)
  }
  return settings[key]
}

/** Splits a Markdown file into its YAML front matter and its body. */
export function readFrontMatter(root, rel) {
  const text = readFileSync(path.join(root, rel), 'utf8')
  const match = text.match(/^---\n([\s\S]*?)\n---\n?/)
  if (!match) return { header: null, body: text }
  return { header: parseYaml(root, match[1], rel), body: text.slice(match[0].length) }
}

/** Every file under a folder of the project, as paths relative to the project root with forward slashes. */
export function listFiles(root, relDir) {
  const out = []
  const walk = (rel) => {
    const abs = path.join(root, rel)
    if (!existsSync(abs)) return
    for (const name of readdirSync(abs).sort()) {
      if (SKIPPED_DIRS.has(name)) continue
      const child = rel === '' ? name : `${rel}/${name}`
      if (statSync(path.join(root, child)).isDirectory()) walk(child)
      else out.push(child)
    }
  }
  walk(relDir.replace(/\/+$/, ''))
  return out
}

export function isUnder(rel, dir) {
  const prefix = dir.replace(/\/+$/, '')
  return rel === prefix || rel.startsWith(`${prefix}/`)
}

/** Turns a glob with * and ** into a regular expression on relative paths. */
export function globToRegExp(glob) {
  let re = ''
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i]
    if (c === '*' && glob[i + 1] === '*') {
      re += '.*'
      i++
      if (glob[i + 1] === '/') i++
    } else if (c === '*') re += '[^/]*'
    else if (c === '?') re += '[^/]'
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&')
  }
  return new RegExp(`^${re}$`)
}
