import { describe, expect, it } from 'vitest'
import { externalUrl, fileLinkTarget, localPathRef, parsePathRef } from '@renderer/agent/textLinks'

const ROOT = '/Users/me/proj'
const INDEX = ['src/main/index.ts', 'src/renderer/src/panels/agent/AgentPanel.tsx', 'README.md', 'docs/a/util.ts', 'docs/b/util.ts', 'Makefile']

describe('parsePathRef', () => {
  it('reads path, :line, :line:col and #L anchors', () => {
    expect(parsePathRef('src/main/index.ts')).toEqual({ path: 'src/main/index.ts' })
    expect(parsePathRef('src/main/index.ts:42')).toEqual({ path: 'src/main/index.ts', line: 42 })
    expect(parsePathRef('src/main/index.ts:42:7')).toEqual({ path: 'src/main/index.ts', line: 42 })
    expect(parsePathRef('src/main/index.ts#L42')).toEqual({ path: 'src/main/index.ts', line: 42 })
    expect(parsePathRef('src/main/index.ts#L42-L50')).toEqual({ path: 'src/main/index.ts', line: 42 })
    expect(parsePathRef('./README.md')).toEqual({ path: './README.md' })
  })

  it('rejects code that cannot be a file path', () => {
    for (const s of ['a b.ts', 'foo()', 'x.y.z()', 'https://x.dev/a.ts', 'npm run dev', '', '  ', '<div>', 'a=b', '~/.zshrc', 'x'.repeat(600)])
      expect(parsePathRef(s), s).toBeNull()
  })
})

describe('fileLinkTarget', () => {
  it('links paths that exist in the project index, relative or absolute', () => {
    expect(fileLinkTarget('src/main/index.ts:12', ROOT, INDEX)).toEqual({ path: `${ROOT}/src/main/index.ts`, line: 12 })
    expect(fileLinkTarget('./README.md', ROOT, INDEX)).toEqual({ path: `${ROOT}/README.md` })
    expect(fileLinkTarget(`${ROOT}/src/main/index.ts`, ROOT, INDEX)).toEqual({ path: `${ROOT}/src/main/index.ts` })
  })

  it('resolves a bare file name or a partial path when exactly one file matches', () => {
    expect(fileLinkTarget('AgentPanel.tsx:338', ROOT, INDEX)).toEqual({ path: `${ROOT}/src/renderer/src/panels/agent/AgentPanel.tsx`, line: 338 })
    expect(fileLinkTarget('panels/agent/AgentPanel.tsx', ROOT, INDEX)).toEqual({ path: `${ROOT}/src/renderer/src/panels/agent/AgentPanel.tsx` })
    expect(fileLinkTarget('util.ts', ROOT, INDEX)).toBeNull()
    expect(fileLinkTarget('a/util.ts', ROOT, INDEX)).toEqual({ path: `${ROOT}/docs/a/util.ts` })
  })

  it('does not link files that are not in the project', () => {
    expect(fileLinkTarget('src/missing.ts', ROOT, INDEX)).toBeNull()
    expect(fileLinkTarget('/etc/hosts', ROOT, INDEX)).toBeNull()
    expect(fileLinkTarget('../other/README.md', ROOT, INDEX)).toBeNull()
    expect(fileLinkTarget('index.ts', ROOT, undefined)).toBeNull()
  })

  it('links an extensionless file only by its full relative path', () => {
    expect(fileLinkTarget('Makefile', ROOT, INDEX)).toEqual({ path: `${ROOT}/Makefile` })
    expect(fileLinkTarget('useState', ROOT, [...INDEX, 'bin/useState'])).toBeNull()
  })

  it('leaves version numbers and identifiers alone', () => {
    for (const s of ['useState', 'v0.1.6', '1.5', 'obj.prop', 'index']) expect(fileLinkTarget(s, ROOT, INDEX), s).toBeNull()
  })
})

describe('externalUrl / localPathRef', () => {
  it('externalUrl takes http(s) addresses only', () => {
    expect(externalUrl('https://vm-claudecode.tailc7b575.ts.net')).toBe('https://vm-claudecode.tailc7b575.ts.net')
    expect(externalUrl(' http://localhost:4200/x?y=1 ')).toBe('http://localhost:4200/x?y=1')
    for (const s of ['vm.ts.net', 'ftp://x', 'javascript:alert(1)', 'https://a b', 'file:///etc/hosts']) expect(externalUrl(s), s).toBeNull()
  })

  it('localPathRef takes absolute, ~/ and file:// paths, spaces included', () => {
    expect(localPathRef('/Users/me/Downloads/x.png')).toEqual({ path: '/Users/me/Downloads/x.png' })
    expect(localPathRef('~/Library/Application Support/app/log.txt:12')).toEqual({ path: '~/Library/Application Support/app/log.txt', line: 12 })
    expect(localPathRef('/Users/me/proj/')).toEqual({ path: '/Users/me/proj' })
    expect(localPathRef('file:///Users/me/a%20b.txt')).toEqual({ path: '/Users/me/a b.txt' })
    for (const s of ['src/a.ts', '/', 'npm run dev', '/bin/sh | cat', 'https://x.dev/a', '~other/x']) expect(localPathRef(s), s).toBeNull()
  })
})
