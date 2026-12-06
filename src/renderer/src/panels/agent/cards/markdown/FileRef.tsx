import { useContext, useEffect, useState, type MouseEvent, type ReactNode } from 'react'
import { externalUrl, fileLinkTarget, localPathRef } from '../../../../agent/textLinks'
import { useFiles } from '../../../../stores/filesStore'
import { AgentPanelContext } from '../../agentPanelContext'
import { openFileTarget } from '../FilePathLink'

const INLINE_CODE = 'rounded border border-neutral-700/60 bg-neutral-800/60 px-1 py-px font-mono text-[0.85em]'
const LINK_CODE = `${INLINE_CODE} text-sky-300 underline-offset-2 hover:underline`
// A URL scheme (`https:`, `mailto:`…): those links open in the browser, never as a file.
const HAS_SCHEME = /^[a-z][a-z\d+.-]*:/i

/** The project file `text` names, if it is in the index. Loads the index on first use, and again when files changed. */
function useFileTarget(text: string | null) {
  const { projectPath } = useContext(AgentPanelContext)
  const index = useFiles((s) => s.indexes[projectPath])
  const stale = useFiles((s) => Boolean(s.staleIndexes[projectPath]))
  const target = text ? fileLinkTarget(text, projectPath, index) : null
  // A miss on an outdated index may be a file the agent just created: refetch (single-flight in the store).
  const refetch = Boolean(text && projectPath && !target && (!index || stale))
  useEffect(() => {
    if (refetch) void useFiles.getState().ensureIndex(projectPath)
  }, [refetch, projectPath])
  return { projectPath, target }
}

// One stat per path while it exists; a miss is asked again next time (the file may show up later).
const kinds = new Map<string, Promise<'file' | 'dir' | null>>()
function pathKind(path: string): Promise<'file' | 'dir' | null> {
  let pending = kinds.get(path)
  if (!pending) {
    pending = window.api.invoke('fs:pathKind', path).catch(() => null)
    kinds.set(path, pending)
    void pending.then((kind) => kind === null && kinds.delete(path))
  }
  return pending
}

/** Whether a path outside the project exists on this Mac (null while unknown or missing). */
function useLocalKind(path: string | null): 'file' | 'dir' | null {
  const [kind, setKind] = useState<{ path: string; kind: 'file' | 'dir' | null } | null>(null)
  useEffect(() => {
    if (!path) return
    let alive = true
    void pathKind(path).then((k) => alive && setKind({ path, kind: k }))
    return () => {
      alive = false
    }
  }, [path])
  return path && kind?.path === path ? kind.kind : null
}

const stop = (e: MouseEvent) => {
  e.preventDefault()
  e.stopPropagation()
}

function revealInFinder(path: string) {
  void window.api
    .invoke('fs:reveal', path)
    .then((r) => !r.ok && console.warn('[next-ide] reveal:', r.message))
    .catch((err) => console.error('[next-ide] reveal failed', err))
}

/** Click opens the project file in a tab (at the line); ⌘-click shows it in Finder instead. */
const openProjectFile = (projectPath: string, path: string, line: number | undefined) => (e: MouseEvent) => {
  stop(e)
  if (e.metaKey) revealInFinder(path)
  else openFileTarget(projectPath, path, line)
}

/**
 * `inline code` in the agent's reply becomes a link when it is a web address (browser), a project file
 * (tab; ⌘-click: Finder) or a path that exists elsewhere on this Mac (Finder).
 */
export function InlineCode({ children }: { children?: ReactNode }) {
  const text = typeof children === 'string' ? children : null
  const url = text ? externalUrl(text) : null
  const { projectPath, target } = useFileTarget(url ? null : text)
  const local = !url && !target && text ? localPathRef(text) : null
  const kind = useLocalKind(local?.path ?? null)

  if (url)
    return (
      <a href={url} target="_blank" rel="noreferrer" title={`Abrir ${url} no navegador`} data-testid="text-url-link" className="align-baseline">
        <code className={LINK_CODE}>{children}</code>
      </a>
    )
  if (target)
    return (
      <button
        type="button"
        data-testid="text-file-link"
        title={`${target.line ? `${target.path}:${target.line}` : target.path}\n⌘-clique: mostrar no Finder`}
        className="cursor-pointer align-baseline"
        onClick={openProjectFile(projectPath, target.path, target.line)}
      >
        <code className={LINK_CODE}>{children}</code>
      </button>
    )
  if (local && kind)
    return (
      <button
        type="button"
        data-testid="text-finder-link"
        title={kind === 'dir' ? 'Abrir a pasta no Finder' : 'Mostrar no Finder'}
        className="cursor-pointer align-baseline"
        onClick={(e) => {
          stop(e)
          revealInFinder(local.path)
        }}
      >
        <code className={LINK_CODE}>{children}</code>
      </button>
    )
  return <code className={`${INLINE_CODE} text-[#e0ddd3]`}>{children}</code>
}

/**
 * Markdown link: `[AgentPanel.tsx:12](src/…/AgentPanel.tsx#L12)` opens the project file, `[log](/Users/…)` or
 * `file:///…` shows it in Finder, web URLs open in the browser.
 */
export function MarkdownLink({ href, children }: { href?: string | undefined; children?: ReactNode }) {
  const isFileUrl = Boolean(href && /^file:\/\//i.test(href))
  const fileHref = href && (isFileUrl || (!HAS_SCHEME.test(href) && !href.startsWith('#'))) ? safeDecode(href) : null
  const { projectPath, target } = useFileTarget(fileHref && !isFileUrl ? fileHref : null)
  const local = !target && fileHref ? localPathRef(fileHref) : null
  const kind = useLocalKind(local?.path ?? null)
  if (target)
    return (
      <a href={href} data-testid="text-file-link" title={target.path} className="cursor-pointer text-sky-400 underline" onClick={openProjectFile(projectPath, target.path, target.line)}>
        {children}
      </a>
    )
  if (local && kind)
    return (
      <a
        href={href}
        data-testid="text-finder-link"
        title="Mostrar no Finder"
        className="cursor-pointer text-sky-400 underline"
        onClick={(e) => {
          stop(e)
          revealInFinder(local.path)
        }}
      >
        {children}
      </a>
    )
  return (
    <a href={href} target="_blank" rel="noreferrer" className="text-sky-400 underline">
      {children}
    </a>
  )
}

function safeDecode(s: string): string {
  try {
    return decodeURI(s)
  } catch {
    return s
  }
}
