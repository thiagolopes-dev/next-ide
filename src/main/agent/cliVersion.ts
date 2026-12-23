import { readFileSync } from 'node:fs'
import { realpath, stat } from 'node:fs/promises'
import type { RunCli } from '../auth/claudeAuth'

const VERSION_TIMEOUT_MS = 10_000

/** `claude --version` prints "2.1.357 (Claude Code)". */
export function parseCliVersion(output: string): string | null {
  return /^\s*(\d+\.\d+\.\d+\S*)/.exec(output)?.[1] ?? null
}

/** Identity of the binary behind a path: the CLI updates itself by repointing its symlink. Null when it is missing. */
export async function binaryIdentity(path: string | undefined): Promise<string | null> {
  if (!path) return null
  try {
    const real = await realpath(path)
    return `${real}:${(await stat(real)).mtimeMs}`
  } catch {
    return null
  }
}

/**
 * Version of the installed CLI, which updates itself while the app is open. Callers can poll this:
 * the CLI only runs again when the binary changed.
 */
export function createCliVersion(run: RunCli, identify: () => Promise<string | null>): () => Promise<string | null> {
  let known: { binary: string; version: string } | null = null
  return async () => {
    const binary = await identify()
    if (!binary) return null
    if (known?.binary === binary) return known.version
    const version = parseCliVersion((await run(['--version'], VERSION_TIMEOUT_MS)).output)
    if (version) known = { binary, version }
    return version
  }
}

/** E2E stand-in for the installed CLI: the spec "updates" it by rewriting the file. */
export function fakeCliVersion(): string | null {
  const file = process.env.NEXT_IDE_E2E_CLI_VERSION_FILE
  return file ? parseCliVersion(readFileSync(file, 'utf8')) : null
}
