import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { localPathKind, resolveLocalPath } from '../../src/main/fs/localPath'

describe('localPath', () => {
  it('resolveLocalPath expands ~ and accepts only absolute paths', () => {
    expect(resolveLocalPath('~/Downloads/x.png', '/Users/me')).toBe('/Users/me/Downloads/x.png')
    expect(resolveLocalPath('~', '/Users/me')).toBe('/Users/me')
    expect(resolveLocalPath('/a/b/../c', '/Users/me')).toBe('/a/c')
    expect(resolveLocalPath('src/a.ts', '/Users/me')).toBeNull()
    expect(resolveLocalPath('~other/x', '/Users/me')).toBeNull()
    expect(resolveLocalPath('', '/Users/me')).toBeNull()
    expect(resolveLocalPath('/a\0b', '/Users/me')).toBeNull()
  })

  it('localPathKind tells files from folders and missing paths', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'localpath-'))
    writeFileSync(join(dir, 'a.txt'), 'x')
    mkdirSync(join(dir, 'sub'))
    expect(await localPathKind(join(dir, 'a.txt'))).toBe('file')
    expect(await localPathKind(join(dir, 'sub'))).toBe('dir')
    expect(await localPathKind(join(dir, 'nope'))).toBeNull()
  })
})
