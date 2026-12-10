// Access to the target project: its dependencies, its tailoring settings and its files.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { NotRunError } from './outcome.mjs'

export const TAILORING_DIR = '.ui-skills'
/** YAML front matter at the top of a Markdown file. */
export const FRONT_MATTER = /^---\r?\n(?:([\s\S]*?)\r?\n)?---[ \t]*(?:\r?\n|$)/
/** Settings block in the body: the earlier form of a tailoring file. */
export const SETTINGS_FENCE = /^```ya?ml settings[ \t]*\n([\s\S]*?)^```/m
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

/** Names of the tailoring files of the project, sorted. */
export function tailoringFiles(root) {
  const dir = path.join(root, TAILORING_DIR)
  if (!existsSync(dir)) throw new NotRunError(`no tailoring folder ${TAILORING_DIR}/ in ${root}`)
  return readdirSync(dir).filter((n) => n.endsWith('.md')).sort()
}

/** Reads the front matter of every tailoring file and merges them; keys are unique across skills. */
export function loadSettings(root) {
  const settings = {}
  for (const name of tailoringFiles(root)) {
    const rel = `${TAILORING_DIR}/${name}`
    const text = readFileSync(path.join(root, rel), 'utf8')
    if (SETTINGS_FENCE.test(text)) {
      throw new NotRunError(`${rel} is in an earlier form, with its settings in a fenced block: convert it with "node ${TAILORING_DIR}/scripts/ui-check.mjs tailoring --convert"`)
    }
    const match = text.match(FRONT_MATTER)
    if (!match) continue
    const values = parseYaml(root, match[1] ?? '', rel)
    if (typeof values !== 'object' || Array.isArray(values)) {
      throw new NotRunError(`${rel}: the front matter is not a mapping of keys and values`)
    }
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
  const match = text.match(FRONT_MATTER)
  if (!match) return { header: null, body: text }
  return { header: parseYaml(root, match[1] ?? '', rel), body: text.slice(match[0].length) }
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
