import { useEffect, useRef, useState } from 'react'
import type { SessionState } from '@shared/models'
import { useDock } from '../dock/dockStore'
import { stateDotClass } from '../dock/stateStyle'
import { useSessions } from '../stores/sessionsStore'
import { useWorkspaces } from '../stores/workspaceStore'
import { Tooltip } from '../ui/Tooltip'
import { ClaudeIcon, TerminalIcon } from './icons'
import { PlusIcon, ProjectPicker } from './ProjectPicker'

export const RAIL_WIDTH = 52

const STATE_LABEL: Record<SessionState, string> = {
  starting: 'iniciando',
  idle: 'pronto',
  running: 'trabalhando',
  awaiting_permission: 'aguardando você',
  error: 'erro',
  exited: 'encerrado',
}

const baseName = (path: string) => path.split('/').filter(Boolean).pop() ?? path

/** Short label under each session icon (last word of the name: "papersystem-api" → "api"); the tooltip has the full name. */
export const shortLabel = (name: string) =>
  (
    name
      .split(/[-_.\s]/)
      .filter(Boolean)
      .pop() ?? name
  ).slice(0, 6)

/** Collapsed sidebar, like Claude Desktop: a narrow rail with "new chat" and one icon per open session. */
export function SidebarRail() {
  const order = useSessions((s) => s.order)
  const byId = useSessions((s) => s.byId)
  const workspaces = useWorkspaces((s) => s.workspaces)
  const [picker, setPicker] = useState<{ top: number } | null>(null)
  const plus = useRef<HTMLButtonElement>(null)

  // The full sidebar loads the workspaces on mount; when the app starts collapsed only the rail is there.
  useEffect(() => {
    if (!useWorkspaces.getState().loaded) void useWorkspaces.getState().load()
  }, [])

  const projectName = (path: string) => {
    for (const w of workspaces) for (const p of w.projects) if (p.path === path) return p.name
    return baseName(path)
  }

  return (
    <div className="flex h-full flex-col items-center">
      <div className="h-9 w-full shrink-0 [-webkit-app-region:drag]" />
      <Tooltip content="Nova conversa">
        <button
          ref={plus}
          aria-label="Nova conversa"
          data-testid="rail-new-chat"
          data-picker-toggle
          className="flex h-9 w-9 items-center justify-center rounded-xl text-neutral-400 transition hover:bg-white/10 hover:text-neutral-100"
          onClick={() => {
            const r = plus.current?.getBoundingClientRect()
            setPicker((open) => (open ? null : { top: r?.top ?? 48 }))
          }}
        >
          <PlusIcon className="h-[18px] w-[18px]" />
        </button>
      </Tooltip>
      <div className="my-2 h-px w-7 bg-white/10" />
      <nav aria-label="Sessões abertas" className="flex min-h-0 w-full flex-1 flex-col items-center gap-1 overflow-y-auto pb-3">
        {order.map((id) => {
          const s = byId[id]!
          const name = projectName(s.projectPath)
          return (
            <Tooltip
              key={id}
              content={
                <div className="flex flex-col gap-0.5">
                  <span className="font-medium text-neutral-50">{name}</span>
                  <span className="text-neutral-400">{s.title}</span>
                  <span className="text-[10.5px] text-neutral-500">
                    {s.type === 'agent' ? 'Claude' : 'Terminal'} · {STATE_LABEL[s.state]}
                  </span>
                </div>
              }
            >
              <button
                aria-label={`${name} · ${s.title}`}
                data-testid="rail-session"
                className="relative flex w-10 flex-col items-center gap-0.5 rounded-xl py-1.5 text-neutral-400 transition hover:bg-white/10 hover:text-neutral-100"
                onClick={() => useDock.getState().focus(id)}
              >
                {s.type === 'agent' ? <ClaudeIcon className="h-3.5 w-4" /> : <TerminalIcon className="h-4 w-4" />}
                <span className="max-w-full truncate text-[9px] leading-none text-neutral-500">{shortLabel(name)}</span>
                <span className={`absolute top-1 right-1 ${stateDotClass(s.state).replace('h-2 w-2', 'h-1.5 w-1.5')}`} />
              </button>
            </Tooltip>
          )
        })}
      </nav>
      {picker && <ProjectPicker onClose={() => setPicker(null)} className="fixed" style={{ left: RAIL_WIDTH + 6, top: picker.top }} />}
    </div>
  )
}
