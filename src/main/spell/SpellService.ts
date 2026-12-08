import { StringDecoder } from 'node:string_decoder'

export interface SpellChild {
  stdin: { write(chunk: string): unknown } | null
  stdout: { on(event: 'data', cb: (chunk: Buffer | string) => void): unknown } | null
  on(event: 'close', cb: () => void): unknown
  on(event: 'error', cb: (err: Error) => void): unknown
  kill(signal?: NodeJS.Signals): boolean
}

export type SpellDeps = {
  spawn: () => SpellChild
  exists: () => boolean
  /** A reply slower than this is dropped (the words stay unchecked, so a later call asks again). */
  timeoutMs?: number
}

/** misspelled word → its guesses (possibly none). Words spelled right are left out. */
export type SpellResult = Record<string, string[]>

type Pending = { words: string[]; resolve: (r: SpellResult) => void; timer: ReturnType<typeof setTimeout> }

const MAX_CACHE = 5000
/** After this many crashes the helper is left alone: spelling hints are a nicety, not worth a respawn loop. */
const MAX_FAILURES = 3

/**
 * Talks to the Swift spelling helper (one long-lived process, started on first use). Answers are
 * cached per word, so retyping a draft only ever asks about words not seen before.
 */
export class SpellService {
  private child: SpellChild | null = null
  private failures = 0
  private nextId = 1
  private readonly pending = new Map<number, Pending>()
  /** word → guesses when misspelled, null when spelled right. */
  private readonly cache = new Map<string, string[] | null>()

  constructor(private readonly deps: SpellDeps) {}

  async check(words: string[]): Promise<SpellResult> {
    const result: SpellResult = {}
    const unknown: string[] = []
    for (const word of new Set(words)) {
      const cached = this.cache.get(word)
      if (cached === undefined) unknown.push(word)
      else if (cached) result[word] = cached
    }
    if (unknown.length === 0) return result
    const fresh = await this.ask(unknown)
    return { ...result, ...fresh }
  }

  /** The user added the word to the dictionary: never flag it again this run. */
  learn(word: string): void {
    this.cache.set(word, null)
  }

  dispose(): void {
    this.child?.kill()
    this.child = null
    for (const [id, p] of this.pending) this.settle(id, p, {})
  }

  private ask(words: string[]): Promise<SpellResult> {
    const child = this.ensureChild()
    if (!child?.stdin) return Promise.resolve({})
    const id = this.nextId++
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        const p = this.pending.get(id)
        if (p) this.settle(id, p, {})
      }, this.deps.timeoutMs ?? 2000)
      this.pending.set(id, { words, resolve, timer })
      try {
        child.stdin!.write(`${JSON.stringify({ id, words })}\n`)
      } catch {
        this.settle(id, this.pending.get(id)!, {})
      }
    })
  }

  private ensureChild(): SpellChild | null {
    if (this.child) return this.child
    if (this.failures >= MAX_FAILURES || !this.deps.exists()) return null
    let child: SpellChild
    try {
      child = this.deps.spawn()
    } catch (err) {
      this.failures++
      console.error('[next-ide] spell helper failed to start', err)
      return null
    }
    this.child = child
    let buffer = ''
    // Keeps a multi-byte character (ã, ç) split across chunks intact.
    const decoder = new StringDecoder('utf8')
    child.stdout?.on('data', (chunk) => {
      buffer += typeof chunk === 'string' ? chunk : decoder.write(chunk)
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''
      for (const line of lines) if (line.trim()) this.onLine(line)
    })
    const gone = () => {
      if (this.child !== child) return
      this.child = null
      this.failures++
      for (const [id, p] of this.pending) this.settle(id, p, {})
    }
    child.on('close', gone)
    child.on('error', (err) => {
      console.error('[next-ide] spell helper error', err)
      gone()
    })
    return child
  }

  private onLine(line: string): void {
    let reply: { id?: unknown; misspelled?: unknown }
    try {
      reply = JSON.parse(line)
    } catch {
      console.error('[next-ide] spell: ignoring line', line)
      return
    }
    const p = typeof reply.id === 'number' ? this.pending.get(reply.id) : undefined
    if (!p || typeof reply.misspelled !== 'object' || reply.misspelled === null) return
    const raw = reply.misspelled as Record<string, unknown>
    const result: SpellResult = {}
    if (this.cache.size > MAX_CACHE) this.cache.clear()
    for (const word of p.words) {
      const guesses = raw[word]
      const list = Array.isArray(guesses) ? guesses.filter((g): g is string => typeof g === 'string') : null
      // Learned while this request was in flight: the user's word wins.
      if (this.cache.get(word) === null) continue
      this.cache.set(word, list)
      if (list) result[word] = list
    }
    this.settle(reply.id as number, p, result)
  }

  private settle(id: number, p: Pending, result: SpellResult): void {
    clearTimeout(p.timer)
    this.pending.delete(id)
    p.resolve(result)
  }
}
