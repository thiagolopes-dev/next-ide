import { useEffect, useMemo, useRef } from 'react'
import type { ChatItem } from '../../agent/chatReducer'
import { descendantsByTask, isChildItem } from '../../agent/chatTree'
import { ChatRows } from './cards/ToolGroup'

export function ChatView({ items, panelId, running }: { items: ChatItem[]; panelId: string; running: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const stickToBottom = useRef(true)

  useEffect(() => {
    const el = ref.current
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight
  }, [items, running])

  const topLevel = useMemo(() => items.filter((item) => !isChildItem(item)), [items])
  const descendants = useMemo(() => descendantsByTask(items), [items])

  return (
    <div
      ref={ref}
      data-testid="chat-view"
      className="flex-1 overflow-x-hidden overflow-y-auto px-4 py-3 outline-none"
      onScroll={() => {
        const el = ref.current
        if (el) stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40
      }}
    >
      {/* Reading column like Claude Desktop: long lines and wide tables are hard to follow in a wide panel. */}
      {/* Long URLs, paths and inline code break instead of widening the column (wide code and tables scroll inside their card). */}
      <div className="mx-auto max-w-3xl min-w-0 space-y-3 [overflow-wrap:anywhere]">
        {topLevel.length === 0 && <div className="pt-10 text-center text-sm text-neutral-600">Pergunte algo ao Claude sobre este projeto.</div>}
        <ChatRows items={topLevel} descendantsOf={(tool) => descendants.get(tool.id)} panelId={panelId} />
        {running && (
          <div data-testid="thinking-indicator" role="status" aria-label="Claude está pensando" className="flex items-center gap-2 text-xs text-[#d97757]">
            <span>Pensando</span>
            <span className="thinking-dots" aria-hidden="true">
              <span />
              <span />
              <span />
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
