import type { ChatState } from '../../agent/chatReducer'
import { isNewerVersion, restartBlocker } from '../../agent/cliUpdate'
import { useCliVersion } from '../../stores/cliVersionStore'

/** Shown when Claude Code updated itself after this chat's process started: new models only reach a new process. */
export function CliUpdateBar({ chat, disabled, onRestart }: { chat: ChatState; disabled: boolean; onRestart(): void }) {
  const installed = useCliVersion((s) => s.installed)
  if (!isNewerVersion(installed, chat.version)) return null
  const blocker = restartBlocker(chat)
  return (
    <div
      data-testid="cli-update-bar"
      role="status"
      className="mx-auto mb-2 flex w-[calc(100%-2rem)] max-w-3xl items-center justify-between gap-2 rounded-xl border border-white/10 bg-neutral-900/60 px-3 py-1.5 text-xs text-neutral-300"
    >
      <span className="min-w-0">
        Claude atualizou para {installed}. Este chat ainda usa {chat.version}.
      </span>
      <button
        type="button"
        onClick={onRestart}
        disabled={disabled || blocker !== null}
        title={blocker ?? 'Reinicia na versão nova e mantém a conversa'}
        className="shrink-0 rounded-md bg-neutral-800 px-2 py-0.5 text-neutral-100 hover:bg-neutral-700 disabled:opacity-50"
      >
        Reiniciar chat
      </button>
    </div>
  )
}
