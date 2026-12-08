import { EventEmitter } from 'node:events'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SpellService, type SpellChild } from '../../src/main/spell/SpellService'

class FakeChild extends EventEmitter {
  stdout = new EventEmitter()
  written: Array<{ id: number; words: string[] }> = []
  killed = false
  stdin = { write: (chunk: string) => void this.written.push(JSON.parse(chunk)) }
  kill() {
    this.killed = true
    return true
  }
  reply(id: number, misspelled: Record<string, string[]>) {
    this.stdout.emit('data', Buffer.from(`${JSON.stringify({ id, misspelled })}\n`))
  }
}

function setup(over: { exists?: boolean } = {}) {
  const children: FakeChild[] = []
  const svc = new SpellService({
    exists: () => over.exists ?? true,
    spawn: () => {
      const c = new FakeChild()
      children.push(c)
      return c as unknown as SpellChild
    },
    timeoutMs: 100,
  })
  return { svc, children }
}

describe('SpellService', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('starts the helper on first use and returns only misspelled words', async () => {
    const { svc, children } = setup()
    const pending = svc.check(['nao', 'casa', 'nao'])
    expect(children).toHaveLength(1)
    expect(children[0]!.written).toEqual([{ id: 1, words: ['nao', 'casa'] }])
    children[0]!.reply(1, { nao: ['não', 'ano'] })
    expect(await pending).toEqual({ nao: ['não', 'ano'] })
  })

  it('caches answers: known words never go back to the helper', async () => {
    const { svc, children } = setup()
    const first = svc.check(['nao', 'casa'])
    children[0]!.reply(1, { nao: ['não'] })
    await first
    expect(await svc.check(['casa', 'nao'])).toEqual({ nao: ['não'] })
    const second = svc.check(['nao', 'tambem'])
    expect(children[0]!.written.at(-1)).toEqual({ id: 2, words: ['tambem'] })
    children[0]!.reply(2, { tambem: ['também'] })
    expect(await second).toEqual({ nao: ['não'], tambem: ['também'] })
  })

  it('a reply split across chunks (mid "ã") still parses', async () => {
    const { svc, children } = setup()
    const pending = svc.check(['nao'])
    const bytes = Buffer.from(`${JSON.stringify({ id: 1, misspelled: { nao: ['não'] } })}\n`)
    const cut = bytes.indexOf(Buffer.from('ã')) + 1
    children[0]!.stdout.emit('data', bytes.subarray(0, cut))
    children[0]!.stdout.emit('data', bytes.subarray(cut))
    expect(await pending).toEqual({ nao: ['não'] })
  })

  it('a learned word is never flagged again', async () => {
    const { svc, children } = setup()
    const pending = svc.check(['papersystem'])
    svc.learn('papersystem')
    children[0]!.reply(1, { papersystem: [] })
    expect(await pending).toEqual({})
    expect(await svc.check(['papersystem'])).toEqual({})
    expect(children[0]!.written).toHaveLength(1)
  })

  it('no helper binary: no suggestions, no spawn', async () => {
    const { svc, children } = setup({ exists: false })
    expect(await svc.check(['nao'])).toEqual({})
    expect(children).toHaveLength(0)
  })

  it('a slow reply times out empty and is asked again next time', async () => {
    const { svc, children } = setup()
    const pending = svc.check(['nao'])
    vi.advanceTimersByTime(100)
    expect(await pending).toEqual({})
    void svc.check(['nao'])
    expect(children[0]!.written).toHaveLength(2)
  })

  it('a crash settles pending calls, respawns, and gives up after 3 crashes', async () => {
    const { svc, children } = setup()
    for (let i = 0; i < 3; i++) {
      const pending = svc.check([`w${i}`])
      children[i]!.emit('close')
      expect(await pending).toEqual({})
    }
    expect(children).toHaveLength(3)
    expect(await svc.check(['nao'])).toEqual({})
    expect(children).toHaveLength(3)
  })

  it('dispose kills the helper and settles what is pending', async () => {
    const { svc, children } = setup()
    const pending = svc.check(['nao'])
    svc.dispose()
    expect(children[0]!.killed).toBe(true)
    expect(await pending).toEqual({})
  })
})
