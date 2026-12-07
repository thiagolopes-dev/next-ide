import { spawn } from 'node:child_process'
import type { AuthStatus, Outcome } from '@shared/agent'

export type CliRun = { code: number | null; output: string; timedOut: boolean }
/** Runs the `claude` CLI with these arguments and resolves once it exits (or is killed at the timeout). */
export type RunCli = (args: string[], timeoutMs: number) => Promise<CliRun>

const STATUS_TIMEOUT_MS = 15_000
/** The user has to finish the OAuth page in the browser; give up after this. */
export const LOGIN_TIMEOUT_MS = 5 * 60_000

/** Parses `claude auth status` (JSON). Null when the output isn't the expected JSON. */
export function parseAuthStatus(output: string): AuthStatus | null {
  const start = output.indexOf('{')
  const end = output.lastIndexOf('}')
  if (start < 0 || end < start) return null
  let raw: unknown
  try {
    raw = JSON.parse(output.slice(start, end + 1))
  } catch {
    return null
  }
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (typeof r.loggedIn !== 'boolean') return null
  const expiresAt = typeof r.loginExpiresAt === 'string' ? Date.parse(r.loginExpiresAt) : NaN
  return {
    loggedIn: r.loggedIn,
    ...(Number.isFinite(expiresAt) ? { expiresAt } : {}),
    ...(typeof r.authMethod === 'string' ? { method: r.authMethod } : {}),
  }
}

const lastLine = (output: string): string =>
  output
    // OSC 8 hyperlinks and other escape sequences the CLI prints around the login URL.
    .replace(/\u001b\]8;;[^\u0007\u001b]*(\u0007|\u001b\\)/g, '')
    .replace(/\u001b\[[0-9;]*[A-Za-z]/g, '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .pop() ?? ''

export type ClaudeAuth = {
  status(): Promise<AuthStatus>
  /** `claude auth login --claudeai`: opens the browser and resolves when the user finishes (or it fails). */
  login(): Promise<Outcome<null>>
}

export function createClaudeAuth(run: RunCli): ClaudeAuth {
  let inFlight: Promise<Outcome<null>> | null = null

  const status = async (): Promise<AuthStatus> => {
    const r = await run(['auth', 'status'], STATUS_TIMEOUT_MS)
    return parseAuthStatus(r.output) ?? { loggedIn: false }
  }

  const doLogin = async (): Promise<Outcome<null>> => {
    const r = await run(['auth', 'login', '--claudeai'], LOGIN_TIMEOUT_MS)
    if (r.timedOut) return { ok: false, message: 'Tempo esgotado esperando o login no navegador.' }
    if (r.code !== 0) return { ok: false, message: lastLine(r.output) || `claude auth login saiu com código ${r.code}` }
    const after = await status().catch(() => null)
    if (after && !after.loggedIn) return { ok: false, message: 'O login não foi concluído.' }
    return { ok: true, value: null }
  }

  return {
    status,
    // Several panels can hit the expired login at once: they all share one browser round trip.
    login: () => {
      inFlight ??= doLogin()
        .catch((err: unknown) => ({ ok: false as const, message: err instanceof Error ? err.message : String(err) }))
        .finally(() => {
          inFlight = null
        })
      return inFlight
    },
  }
}

/** RunCli backed by a real `claude` process (stdin closed: the CLI opens the browser and waits for its callback). */
export function spawnCli(command: () => string, env: () => NodeJS.ProcessEnv): RunCli {
  return (args, timeoutMs) =>
    new Promise((resolve) => {
      let output = ''
      let timedOut = false
      let child: ReturnType<typeof spawn>
      try {
        child = spawn(command(), args, { env: env(), stdio: ['ignore', 'pipe', 'pipe'] })
      } catch (err) {
        resolve({ code: null, output: err instanceof Error ? err.message : String(err), timedOut: false })
        return
      }
      const timer = setTimeout(() => {
        timedOut = true
        child.kill()
      }, timeoutMs)
      const collect = (chunk: Buffer) => {
        output += chunk.toString('utf8')
      }
      child.stdout?.on('data', collect)
      child.stderr?.on('data', collect)
      child.on('error', (err) => {
        clearTimeout(timer)
        resolve({ code: null, output: output + err.message, timedOut })
      })
      child.on('close', (code) => {
        clearTimeout(timer)
        resolve({ code, output, timedOut })
      })
    })
}
