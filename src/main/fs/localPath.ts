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
