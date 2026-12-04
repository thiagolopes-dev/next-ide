import { useEffect, useState } from 'react'
import type { AgentInfo } from '@shared/agent'
import { useDock } from '../../dock/dockStore'
import { DIALOG, DIALOG_TITLE, OVERLAY } from './dialogStyle'
import { useDialogKeys } from './useDialogKeys'

export function AgentsModal({ panelId, projectPath, onClose }: { panelId: string; projectPath: string; onClose(): void }) {
  const dialog = useDialogKeys(onClose)
  const [agents, setAgents] = useState<AgentInfo[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    window.api
      .invoke('agent:agents', panelId)
      .then((r) => (r.ok ? setAgents(r.value) : setError(r.message)))
      .catch((err) => setError(err instanceof Error ? err.message : String(err)))
  }, [panelId])
  const openTerminal = () => {
    useDock.getState().open({ type: 'terminal', projectPath, initialCommand: 'claude /agents' })
    onClose()
  }
  return (
    <div className={OVERLAY} onMouseDown={onClose}>
      <div role="dialog" aria-label="Subagentes" {...dialog} className={`w-[min(620px,92%)] ${DIALOG}`} onMouseDown={(e) => e.stopPropagation()}>
        <div className={DIALOG_TITLE}>Subagentes</div>
        {error && <div className="mb-2 text-amber-300">{error}</div>}
        {!agents && !error && <div className="text-neutral-500">Carregando…</div>}
        {agents?.length === 0 && <div className="text-neutral-500">Nenhum subagente disponível.</div>}
        <ul className="mb-3 space-y-1">
          {agents?.map((a) => (
            <li key={a.name} className="rounded-lg px-2 py-1 hover:bg-neutral-800/60">
              <div>
                <span className="font-medium text-neutral-100">{a.name}</span>
                {a.model && <span className="ml-2 text-xs text-neutral-500">{a.model}</span>}
              </div>
              {a.description && <div className="text-xs text-neutral-400">{a.description}</div>}
            </li>
          ))}
        </ul>
        <div className="flex justify-end">
          <button className="rounded-lg bg-neutral-800 px-2 py-1 text-xs hover:bg-neutral-700" onClick={openTerminal}>
            Gerenciar no terminal
          </button>
        </div>
      </div>
    </div>
  )
}
