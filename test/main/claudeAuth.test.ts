import { describe, expect, it } from 'vitest'
import { createClaudeAuth, parseAuthStatus, type CliRun, type RunCli } from '../../src/main/auth/claudeAuth'

const STATUS = JSON.stringify({ loggedIn: true, authMethod: 'claude.ai', loginExpiresAt: '2027-01-05T05:38:56.881Z', email: 'x@y.z' })

describe('parseAuthStatus', () => {
  it('reads loggedIn, method and the login expiry', () => {
    expect(parseAuthStatus(STATUS)).toEqual({ loggedIn: true, method: 'claude.ai', expiresAt: Date.parse('2027-01-05T05:38:56.881Z') })
  })

  it('tolerates noise around the JSON and a missing expiry', () => {
    expect(parseAuthStatus('warning\n{"loggedIn": false}\n')).toEqual({ loggedIn: false })
  })

  it('returns null for anything else', () => {
    expect(parseAuthStatus('command not found')).toBeNull()
    expect(parseAuthStatus('{"foo": 1}')).toBeNull()
    expect(parseAuthStatus('{broken')).toBeNull()
  })
})

function fakeRun(results: Record<string, CliRun | (() => Promise<CliRun>)>) {
  const calls: string[] = []
  const run: RunCli = async (args) => {
    const key = args.join(' ')
    calls.push(key)
    const r = results[key]
    if (!r) throw new Error(`unexpected ${key}`)
    return typeof r === 'function' ? r() : r
  }
  return { run, calls }
}

const ok = (output: string): CliRun => ({ code: 0, output, timedOut: false })

describe('createClaudeAuth', () => {
  it('status falls back to logged out when the CLI output is unreadable', async () => {
    const { run } = fakeRun({ 'auth status': { code: 1, output: 'boom', timedOut: false } })
    expect(await createClaudeAuth(run).status()).toEqual({ loggedIn: false })
  })

  it('login runs the subscription login and confirms with status', async () => {
    const { run, calls } = fakeRun({ 'auth login --claudeai': ok('Login successful.'), 'auth status': ok(STATUS) })
    expect(await createClaudeAuth(run).login()).toEqual({ ok: true, value: null })
    expect(calls).toEqual(['auth login --claudeai', 'auth status'])
  })

  it('reports a failed login with the last line the CLI printed, without escape codes', async () => {
    const out = 'Opening browser…\n\u001b]8;;https://x\u0007https://x\u001b]8;;\u0007\nOAuth error: denied\n'
    const { run } = fakeRun({ 'auth login --claudeai': { code: 1, output: out, timedOut: false } })
    expect(await createClaudeAuth(run).login()).toEqual({ ok: false, message: 'OAuth error: denied' })
  })

  it('reports a timeout', async () => {
    const { run } = fakeRun({ 'auth login --claudeai': { code: null, output: '', timedOut: true } })
    const r = await createClaudeAuth(run).login()
    expect(r.ok).toBe(false)
  })

  it('fails when the CLI exits fine but status still says logged out', async () => {
    const { run } = fakeRun({ 'auth login --claudeai': ok(''), 'auth status': ok('{"loggedIn": false}') })
    expect(await createClaudeAuth(run).login()).toEqual({ ok: false, message: 'O login não foi concluído.' })
  })

  it('shares one browser round trip between concurrent logins', async () => {
    let finish: (r: CliRun) => void = () => undefined
    const { run, calls } = fakeRun({
      'auth login --claudeai': () => new Promise<CliRun>((res) => (finish = res)),
      'auth status': ok(STATUS),
    })
    const auth = createClaudeAuth(run)
    const a = auth.login()
    const b = auth.login()
    await Promise.resolve()
    finish(ok('Login successful.'))
    expect(await a).toEqual({ ok: true, value: null })
    expect(await b).toEqual({ ok: true, value: null })
    expect(calls.filter((c) => c.startsWith('auth login'))).toHaveLength(1)
    // Once settled, a later login starts a new round trip.
    const c = auth.login()
    await Promise.resolve()
    finish(ok(''))
    await c
    expect(calls.filter((c) => c.startsWith('auth login'))).toHaveLength(2)
  })
})
