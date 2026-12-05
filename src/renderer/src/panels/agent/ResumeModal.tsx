import { useEffect, useState } from 'react'
import type { SessionSummary } from '@shared/agent'
import type { PanelParams } from '@shared/models'
import { useDock } from '../../dock/dockStore'
import { useAgents } from '../../stores/agentStore'
import { DIALOG, OVERLAY } from './dialogStyle'
import { TrashIcon } from './icons'
import { useDialogKeys } from './useDialogKeys'

const when = (ms: number) => new Date(ms).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

/** Sessions some panel still has open (live or waiting to resume): deleting them would pull the transcript from under it. */
function openSessionIds(): Set<string> {
  const ids = new Set<string>()
  for (const chat of Object.values(useAgents.getState().chats)) if (chat.sessionId) ids.add(chat.sessionId)
  for (const panel of useDock.getState().api?.panels ?? []) {
    const params = panel.params as PanelParams | undefined
    if (params?.type === 'agent' && params.sessionId) ids.add(params.sessionId)
  }
  return ids
}

/** The panel already showing this session (live or waiting to resume), if any. */
export function panelForSession(sessionId: string): string | null {
  for (const [panelId, chat] of Object.entries(useAgents.getState().chats)) if (chat.sessionId === sessionId) return panelId
  for (const panel of useDock.getState().api?.panels ?? []) {
    const params = panel.params as PanelParams | undefined
    if (params?.type === 'agent' && params.sessionId === sessionId) return panel.id
  }
  return null
}

export function ResumeModal({ projectPath, onPick, onClose }: { projectPath: string; onPick(sessionId: string): void; onClose(): void }) {
  const [sessions, setSessions] = useState<SessionSummary[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [open] = useState(openSessionIds)
  useEffect(() => {
    window.api
      .invoke('agent:listSessions', projectPath)
      .then(setSessions)
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
  }, [projectPath])
  const dialog = useDialogKeys(onClose)
  const remove = (s: SessionSummary) => {
    if (!window.confirm(`Apagar a conversa "${s.title}"?\n\nO histórico é removido do disco (também some do /resume do Claude Code) e não dá para desfazer.`)) return
    setError(null)
    void window.api
      .invoke('agent:deleteSession', projectPath, s.sessionId)
      .then((r) => (r.ok ? setSessions((list) => list?.filter((x) => x.sessionId !== s.sessionId) ?? null) : setError(r.message)))
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
  }
  return (
    <div className={OVERLAY} onMouseDown={onClose}>
      <div role="dialog" aria-label="Retomar sessão" {...dialog} className={`max-h-[min(720px,100%)] min-h-[min(360px,100%)] w-[min(820px,100%)] ${DIALOG}`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <div className="text-base font-medium text-neutral-100">Retomar sessão</div>
          {sessions && sessions.length > 0 && <div className="text-xs text-neutral-500">{sessions.length === 1 ? '1 conversa' : `${sessions.length} conversas`}</div>}
        </div>
        {error && <div className="mb-2 text-red-400">{error}</div>}
        {!sessions && !error && <div className="text-neutral-500">Carregando…</div>}
        {sessions?.length === 0 && <div className="text-neutral-500">Nenhuma sessão anterior neste projeto.</div>}
        <div className="-mx-2 min-h-0 flex-1 space-y-0.5 overflow-auto">
          {sessions?.map((s) => {
            const busy = open.has(s.sessionId)
            return (
              <div key={s.sessionId} data-testid="resume-row" className="group flex items-center gap-1 rounded-xl transition-colors hover:bg-white/5">
                <button className="min-w-0 flex-1 rounded-xl px-3 py-2.5 text-left outline-none focus-visible:ring-1 focus-visible:ring-neutral-600" onClick={() => onPick(s.sessionId)}>
                  <div className="truncate text-neutral-100">{s.title}</div>
                  <div className="mt-0.5 text-xs text-neutral-500">
                    {when(s.lastModified)}
                    {busy && <span className="ml-2 text-neutral-400">· aberta</span>}
                  </div>
                </button>
                <button
                  aria-label="Apagar conversa"
                  title={busy ? 'Aberta em um painel: feche-o para apagar' : 'Apagar conversa'}
                  disabled={busy}
                  className="mr-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-neutral-500 opacity-0 group-hover:opacity-100 hover:bg-white/10 hover:text-red-400 focus:opacity-100 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-neutral-500"
                  onClick={() => remove(s)}
                >
                  <TrashIcon className="h-4 w-4" />
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
