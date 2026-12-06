import { isUnder } from '../files/tree'
import { resolveToolPath, type FileTarget } from './toolLinks'

// One token of path characters (letters in any script, digits, and the usual punctuation of file names).
const PATH_TOKEN = /^[\p{L}\p{N}_\-./@+$[\]%,]+$/u
// `:12`, `:12:7` (grep/compiler style) or `#L12`, `#L12-L20` (GitHub style) after the path.
const LINE_SUFFIX = /(?::(\d+)(?::\d+)?|#L(\d+)(?:-L?\d+)?)$/

/** Splits `path:line` / `path#Lline` written in chat text. Only says it could be a path: the index decides. */
export function parsePathRef(text: string): FileTarget | null {
  const raw = text.trim()
  if (!raw || raw.length > 500) return null
  const m = LINE_SUFFIX.exec(raw)
  const path = m ? raw.slice(0, m.index) : raw
  if (!path || !PATH_TOKEN.test(path)) return null
  const line = m ? Number(m[1] ?? m[2]) : 0
  return line > 0 ? { path, line } : { path }
}

type Lookup = { all: Set<string>; bySuffix: Map<string, string | null> }
const lookups = new WeakMap<string[], Lookup>()

function lookup(index: string[]): Lookup {
  let found = lookups.get(index)
  if (!found) {
    found = { all: new Set(index), bySuffix: new Map() }
    lookups.set(index, found)
  }
  return found
}

/** The single indexed file ending in `/<partial>`, or null when none or several do. */
function uniqueSuffix(index: string[], cache: Lookup, partial: string): string | null {
  const cached = cache.bySuffix.get(partial)
  if (cached !== undefined) return cached
  const tail = `/${partial}`
  let hit: string | null = null
  for (const rel of index) {
    if (!rel.endsWith(tail)) continue
    if (hit !== null) {
      hit = null
      break
    }
    hit = rel
  }
  cache.bySuffix.set(partial, hit)
  return hit
}

/**
 * A path the agent wrote in its reply, resolved to an absolute file only when that file is in
 * the project's index: a relative or absolute path, or a bare name / partial path that matches
 * exactly one file. Anything else (identifiers, versions, files outside the project) stays text.
 */
export function fileLinkTarget(text: string, projectPath: string, index: string[] | undefined): FileTarget | null {
  const ref = parsePathRef(text)
  if (!ref || !index || !projectPath) return null
  const abs = resolveToolPath(projectPath, ref.path)
  if (!isUnder(abs, projectPath) || abs === projectPath) return null
  const cache = lookup(index)
  let rel: string | null = abs.slice(projectPath.length + 1)
  if (!cache.all.has(rel)) {
    // Bare name or partial path (`AgentPanel.tsx`, `agent/AgentPanel.tsx`): needs a dot or a slash
    // so plain identifiers never match, and must not be anchored (`/x`, `./x`, `../x`).
    const anchored = ref.path.startsWith('/') || ref.path.startsWith('.')
    const fileLike = /\.[\p{L}\d]*\p{L}[\p{L}\d]*$/u.test(ref.path) || ref.path.includes('/')
    rel = !anchored && fileLike ? uniqueSuffix(index, cache, ref.path) : null
  }
  if (!rel) return null
  const path = `${projectPath}/${rel}`
  return ref.line ? { path, line: ref.line } : { path }
}

/** A web address written as code (`https://…`): remark-gfm only links bare URLs in text, not inside code. */
export function externalUrl(text: string): string | null {
  const raw = text.trim()
  return /^https?:\/\/[^\s<>"'`]+$/i.test(raw) && raw.length <= 2000 ? raw : null
}

/**
 * An absolute or home-relative path on this Mac (`/Users/me/x.png`, `~/Downloads`, `file:///…`), with an
 * optional `:line`. Spaces are allowed (Application Support…): whether it exists is checked before it links.
 */
export function localPathRef(text: string): FileTarget | null {
  let raw = text.trim()
  if (/^file:\/\//i.test(raw)) {
    try {
      raw = decodeURIComponent(new URL(raw).pathname)
    } catch {
      return null
    }
  }
  if (!(raw.startsWith('/') || raw.startsWith('~/') || raw === '~') || raw.length > 1000 || /[\n\r\t<>|"`*?]/.test(raw)) return null
  const m = LINE_SUFFIX.exec(raw)
  const path = (m ? raw.slice(0, m.index) : raw).replace(/\/+$/, '') || '/'
  if (path === '/') return null
  const line = m ? Number(m[1] ?? m[2]) : 0
  return line > 0 ? { path, line } : { path }
}
