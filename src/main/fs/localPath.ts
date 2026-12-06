import { stat } from 'node:fs/promises'
import { isAbsolute, normalize } from 'node:path'

export type PathKind = 'file' | 'dir'

/** A path the agent wrote (`/abs/x`, `~/x`), made absolute; null for anything relative or empty. */
export function resolveLocalPath(p: string, home: string): string | null {
  const raw = p.trim()
  if (!raw || raw.includes('\0')) return null
  const expanded = raw === '~' ? home : raw.startsWith('~/') ? `${home}/${raw.slice(2)}` : raw
  return isAbsolute(expanded) ? normalize(expanded) : null
}

export async function localPathKind(path: string): Promise<PathKind | null> {
  try {
    const s = await stat(path)
    return s.isDirectory() ? 'dir' : s.isFile() ? 'file' : null
  } catch {
    return null
  }
}

// Folders macOS treats as one item: opening one would launch or install it, so it is only revealed.
const BUNDLE = /\.(app|bundle|framework|pkg|mpkg|plugin|kext|prefpane|appex|xpc|workflow|action)\/?$/i

/** Plain folders open in Finder; files and bundles are selected in their folder, never opened or run. */
export const revealAction = (path: string, kind: PathKind): 'open-folder' | 'show-item' => (kind === 'dir' && !BUNDLE.test(path) ? 'open-folder' : 'show-item')
