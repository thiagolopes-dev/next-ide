import { describe, expect, it } from 'vitest'
import type { CliRun, RunCli } from '../../src/main/auth/claudeAuth'
import { createCliVersion, parseCliVersion } from '../../src/main/agent/cliVersion'

const ok = (output: string): CliRun => ({ code: 0, output, timedOut: false })

function runner(...results: CliRun[]): { run: RunCli; calls: string[][] } {
  const calls: string[][] = []
  return {
    calls,
    run: async (args) => {
      calls.push(args)
      return results[Math.min(calls.length, results.length) - 1]!
    },
  }
}

describe('parseCliVersion', () => {
  it('reads the version out of `claude --version`', () => {
    expect(parseCliVersion('2.1.357 (Claude Code)\n')).toBe('2.1.357')
  })

  it('is null for anything else', () => {
    expect(parseCliVersion('command not found: claude')).toBeNull()
    expect(parseCliVersion('')).toBeNull()
  })
})

describe('createCliVersion', () => {
  it('asks the CLI once while the binary stays the same', async () => {
    const { run, calls } = runner(ok('2.1.352 (Claude Code)'))
    const version = createCliVersion(run, async () => 'binary-a')
    expect(await version()).toBe('2.1.352')
    expect(await version()).toBe('2.1.352')
    expect(calls).toEqual([['--version']])
  })

  it('asks again when the CLI updated itself', async () => {
    const { run } = runner(ok('2.1.352 (Claude Code)'), ok('2.1.357 (Claude Code)'))
    let binary = 'binary-a'
    const version = createCliVersion(run, async () => binary)
    expect(await version()).toBe('2.1.352')
    binary = 'binary-b'
    expect(await version()).toBe('2.1.357')
  })

  it('is null without an installed CLI, and does not run anything', async () => {
    const { run, calls } = runner(ok('2.1.352 (Claude Code)'))
    expect(await createCliVersion(run, async () => null)()).toBeNull()
    expect(calls).toEqual([])
  })

  it('does not remember a failed read', async () => {
    const { run } = runner({ code: null, output: 'EAGAIN', timedOut: false }, ok('2.1.357 (Claude Code)'))
    const version = createCliVersion(run, async () => 'binary-a')
    expect(await version()).toBeNull()
    expect(await version()).toBe('2.1.357')
  })
})
