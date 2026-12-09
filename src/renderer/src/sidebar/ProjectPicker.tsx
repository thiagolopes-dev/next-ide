import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useDock } from '../dock/dockStore'
import { useSettings } from '../stores/settingsStore'
import { useWorkspaces } from '../stores/workspaceStore'
import { pickerRows } from './projectPickerRows'

type Props = {
  /** Project of the chat the picker was opened from: marked with a check and offered first. */
  currentPath?: string
  onClose(): void
  className?: string
  style?: CSSProperties
}

/** "New conversation in…" list, like Claude Desktop's folder picker: choosing a project opens a new Claude chat there. */
export function ProjectPicker({ currentPath, onClose, className = '', style }: Props) {
  const workspaces = useWorkspaces((s) => s.workspaces)
  const recents = useSettings((s) => s.settings.recentProjects)
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!useWorkspaces.getState().loaded) void useWorkspaces.getState().load()
  }, [])

  const rows = useMemo(() => pickerRows(workspaces, recents ?? [], query), [workspaces, recents, query])
  const active = Math.min(index, Math.max(rows.length - 1, 0))

  // Click outside closes, like a menu.
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const target = e.target as Element
      // The button that opened it toggles it itself: closing here would make its click reopen it.
      if (root.current && !root.current.contains(target) && !target.closest?.('[data-picker-toggle]')) onClose()
    }
    window.addEventListener('pointerdown', onDown, true)
    return () => window.removeEventListener('pointerdown', onDown, true)
  }, [onClose])

  useEffect(() => {
    list.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const choose = (path: string) => {
    useDock.getState().open({ type: 'agent', projectPath: path })
    onClose()
  }

  return (
    <div
      ref={root}
      role="dialog"
      aria-label="Nova conversa em um projeto"
      data-testid="project-picker"
      style={style}
      className={`z-50 flex w-80 flex-col overflow-hidden rounded-2xl border border-white/10 bg-neutral-900/98 text-sm shadow-2xl shadow-black/50 backdrop-blur ${className}`}
    >
      <input
        autoFocus
        aria-label="Pesquisar projetos"
        placeholder="Pesquisar projetos…"
        className="border-b border-white/10 bg-transparent px-3.5 py-2.5 text-sm text-neutral-100 outline-none placeholder:text-neutral-500"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setIndex(0)
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.preventDefault()
            e.stopPropagation()
            onClose()
          } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            if (rows.length) setIndex((active + (e.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length)
          } else if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
            e.preventDefault()
            const row = rows[active]
            if (row) choose(row.project.path)
          }
        }}
      />
      <div ref={list} role="listbox" className="max-h-80 overflow-y-auto p-1.5">
        {currentPath && !query.trim() && (
          <button
            data-testid="picker-current"
            className="mb-1 flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-neutral-200 hover:bg-white/8"
            onClick={() => choose(currentPath)}
          >
            <span className="text-[#d97757]">+</span>
            <span className="min-w-0 flex-1 truncate">Nova conversa neste projeto</span>
          </button>
        )}
        {rows.length === 0 && <div className="px-2.5 py-3 text-center text-xs text-neutral-500">Nenhum projeto encontrado</div>}
        {rows.map((row, i) => (
          <div key={row.project.path}>
            {(i === 0 || rows[i - 1]!.group !== row.group) && (
              <div className="px-2.5 pt-2 pb-1 text-[10px] font-semibold tracking-wider text-neutral-500 uppercase">{row.group}</div>
            )}
            <button
              role="option"
              aria-selected={i === active}
              data-index={i}
              data-testid="picker-project"
              title={row.project.path}
              className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left ${i === active ? 'bg-white/10 text-neutral-50' : 'text-neutral-300 hover:bg-white/5'}`}
              onMouseEnter={() => setIndex(i)}
              onClick={() => choose(row.project.path)}
            >
              <FolderIcon className="h-4 w-4 shrink-0 text-neutral-500" />
              <span className="min-w-0 flex-1 truncate">{row.project.name}</span>
              {row.project.path === currentPath && <span className="text-xs text-[#d97757]">✓</span>}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

export function FolderIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round">
      <path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h3.6l2 2h7.4A2.5 2.5 0 0 1 21 9.5v8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5z" />
    </svg>
  )
}

export function PlusIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}
