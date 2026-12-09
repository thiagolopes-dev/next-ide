import type { Project, Workspace } from '@shared/models'

export type PickerRow = { project: Project; group: string }

export const RECENTS_SHOWN = 5

/** Recent projects (still in some workspace) first, then every workspace's projects; a query gives one ranked list. */
export function pickerRows(workspaces: Workspace[], recents: readonly string[], query: string): PickerRow[] {
  const byPath = new Map<string, { project: Project; workspace: string }>()
  for (const w of workspaces) for (const p of w.projects) if (!byPath.has(p.path)) byPath.set(p.path, { project: p, workspace: w.name })

  const q = query.trim().toLowerCase()
  if (q) {
    const hits = [...byPath.values()].map((e) => e.project).filter((p) => p.name.toLowerCase().includes(q))
    const rank = (p: Project) => (p.name.toLowerCase().startsWith(q) ? 0 : 1)
    return hits.sort((a, b) => rank(a) - rank(b)).map((project) => ({ project, group: 'Resultados' }))
  }

  const rows: PickerRow[] = []
  const seen = new Set<string>()
  for (const path of recents) {
    const entry = byPath.get(path)
    if (!entry || seen.has(path) || rows.length >= RECENTS_SHOWN) continue
    seen.add(path)
    rows.push({ project: entry.project, group: 'Recentes' })
  }
  for (const { project, workspace } of byPath.values()) {
    if (seen.has(project.path)) continue
    seen.add(project.path)
    rows.push({ project, group: workspace })
  }
  return rows
}

export function pushRecent(list: readonly string[] | undefined, path: string, max = 10): string[] {
  return [path, ...(list ?? []).filter((p) => p !== path)].slice(0, max)
}
