import { memo } from 'react'
import type { ChatItem, ToolItem } from '../../../agent/chatReducer'
import { sameItems } from '../../../agent/chatTree'
import { groupChatRows, summarizeTools, type GroupMember } from '../../../agent/toolGroups'
import { ChatItemView, itemKey } from './ChatItemView'
import { Chevron } from './Chevron'

function Spinner() {
  return <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 animate-spin rounded-full border-[1.5px] border-[#d97757]/30 border-t-[#d97757]" />
}

/** A run of tool calls as one line, like Claude Desktop ("Executou 7 comandos (2 falhas) ›"); click to list them. */
export const ToolGroup = memo(
  function ToolGroup({ items, panelId }: { items: GroupMember[]; panelId: string }) {
    const tools = items.filter((m): m is ToolItem => m.type === 'tool')
    const only = tools[0]
    // One call on its own needs no summary line: its own row already is one.
    if (tools.length === 1 && items.length === 1 && only) return <ChatItemView item={only} panelId={panelId} />
    const s = summarizeTools(items)
    return (
      <details className="group/tg" data-testid="tool-group">
        <summary
          className="inline-flex max-w-full cursor-pointer list-none items-center gap-2 rounded-lg border border-neutral-800 px-2.5 py-1 text-[13px] text-neutral-400 transition-colors select-none hover:border-neutral-700 hover:text-neutral-200 [&::-webkit-details-marker]:hidden"
          data-testid="tool-group-summary"
        >
          {s.running && <Spinner />}
          <span className="truncate">
            {s.running ?? s.label}
            {s.running && s.label && <span className="text-neutral-600"> · {s.label}</span>}
          </span>
          <Chevron group="tg" />
        </summary>
        <div className="mt-1.5 ml-2 space-y-0.5 border-l border-neutral-800 pl-2.5">
          {items.map((item) => (
            <ChatItemView key={itemKey(item)} item={item} panelId={panelId} />
          ))}
        </div>
      </details>
    )
  },
  (prev, next) => prev.panelId === next.panelId && sameItems(prev.items, next.items),
)

/** Renders a list of chat items with tool runs collapsed (used by the chat and inside subagent cards). */
export function ChatRows({ items, descendantsOf, panelId }: { items: ChatItem[]; descendantsOf: (item: ToolItem) => ChatItem[] | undefined; panelId: string }) {
  return (
    <>
      {groupChatRows(items, itemKey).map((row) =>
        row.kind === 'tools' ? (
          <ToolGroup key={row.key} items={row.items} panelId={panelId} />
        ) : (
          <ChatItemView
            key={itemKey(row.item)}
            item={row.item}
            descendants={row.item.type === 'tool' ? descendantsOf(row.item) : undefined}
            panelId={panelId}
          />
        ),
      )}
    </>
  )
}
