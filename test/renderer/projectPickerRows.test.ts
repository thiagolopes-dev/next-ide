import { describe, expect, it } from 'vitest'
import type { Workspace } from '@shared/models'
import { pickerRows, pushRecent } from '@renderer/sidebar/projectPickerRows'

const ws = (name: string, ...paths: string[]): Workspace => ({
  id: name,
  name,
  collapsed: false,
  projects: paths.map((p) => ({ id: p, path: p, name: p.split('/').pop()! })),
})

const workspaces = [ws('gitlab', '/g/papersystem-api', '/g/papersystem-ui', '/g/nx-agents'), ws('github', '/h/next-ide', '/g/nx-agents')]

describe('pickerRows', () => {
  it('lists recents first, then each workspace without repeating a project', () => {
    const rows = pickerRows(workspaces, ['/h/next-ide', '/gone'], '')
    expect(rows.map((r) => [r.group, r.project.path])).toEqual([
      ['Recentes', '/h/next-ide'],
      ['gitlab', '/g/papersystem-api'],
      ['gitlab', '/g/papersystem-ui'],
      ['gitlab', '/g/nx-agents'],
    ])
  })

  it('filters by name, prefix matches first, in one results group', () => {
    const rows = pickerRows(workspaces, [], 'ui')
    expect(rows.map((r) => r.project.path)).toEqual(['/g/papersystem-ui'])
    expect(pickerRows(workspaces, [], 'nx').map((r) => [r.group, r.project.path])).toEqual([['Resultados', '/g/nx-agents']])
    const ranked = pickerRows([ws('w', '/a/my-next', '/a/next-ide')], [], 'next')
    expect(ranked.map((r) => r.project.path)).toEqual(['/a/next-ide', '/a/my-next'])
  })
})

describe('pushRecent', () => {
  it('moves the path to the front, without duplicates, capped', () => {
    expect(pushRecent(['/a', '/b'], '/b')).toEqual(['/b', '/a'])
    expect(pushRecent(undefined, '/a')).toEqual(['/a'])
    expect(pushRecent(['/1', '/2', '/3'], '/4', 3)).toEqual(['/4', '/1', '/2'])
  })
})
