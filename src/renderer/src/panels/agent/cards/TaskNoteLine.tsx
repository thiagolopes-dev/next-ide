import type { TaskNote } from '@shared/agent'
import { noteMeta, noteTitle } from '../../../agent/taskNote'

const TONE: Record<TaskNote['status'], string> = {
  completed: 'text-emerald-400/90',
  failed: 'text-red-400/90',
  stopped: 'text-neutral-500',
}

function StatusIcon({ status }: { status: TaskNote['status'] }) {
  const paths = {
    completed: <path d="M5 12.5l4.5 4.5L19 7.5" />,
    failed: <path d="M7 7l10 10M17 7L7 17" />,
    stopped: <rect x="7.5" y="7.5" width="9" height="9" rx="1.5" />,
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={`h-3.5 w-3.5 shrink-0 ${TONE[status]}`} fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
      {paths[status]}
    </svg>
  )
}

/**
 * A background agent/command finished: one quiet, centred line between the messages (like the
 * system events in Claude Desktop) instead of the raw <task-notification> the CLI writes for the model.
 * Click to see the CLI's own summary and ids.
 */
export function TaskNoteLine({ note }: { note: TaskNote }) {
  const meta = noteMeta(note)
  return (
    <details data-testid="task-note" className="group/note my-1 text-xs">
      <summary className="flex cursor-pointer list-none items-center gap-3 text-neutral-500 select-none [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="h-px flex-1 bg-gradient-to-r from-transparent to-white/10" />
        <span className="flex max-w-[85%] min-w-0 items-center gap-1.5 rounded-full border border-white/[0.07] bg-neutral-900/70 px-3 py-1 transition-colors group-open/note:border-white/15 hover:border-white/15 hover:text-neutral-300">
          <StatusIcon status={note.status} />
          <span className="shrink-0 text-neutral-400">{noteTitle(note)}</span>
          <span className="min-w-0 truncate text-neutral-300" title={note.description}>
            {note.description}
          </span>
          {meta.map((m) => (
            <span key={m} className="shrink-0 text-neutral-500 tabular-nums">
              <span aria-hidden className="mr-1.5 text-neutral-700">
                ·
              </span>
              {m}
            </span>
          ))}
        </span>
        <span aria-hidden className="h-px flex-1 bg-gradient-to-l from-transparent to-white/10" />
      </summary>
      <dl className="mx-auto mt-2 grid max-w-xl grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-xl border border-white/[0.07] bg-neutral-900/50 px-3 py-2 text-neutral-400">
        {note.summary && (
          <>
            <dt className="text-neutral-600">Resumo</dt>
            <dd className="break-words text-neutral-300">{note.summary}</dd>
          </>
        )}
        {note.outputFile && (
          <>
            <dt className="text-neutral-600">Saída</dt>
            <dd className="truncate font-mono text-[11px] select-all" title={note.outputFile}>
              {note.outputFile}
            </dd>
          </>
        )}
        <dt className="text-neutral-600">Tarefa</dt>
        <dd className="font-mono text-[11px] select-all">{note.taskId}</dd>
      </dl>
    </details>
  )
}
