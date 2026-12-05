import { useContext, useEffect, type MouseEvent, type ReactNode } from 'react'
import { fileLinkTarget } from '../../../../agent/textLinks'
import { useFiles } from '../../../../stores/filesStore'
import { AgentPanelContext } from '../../agentPanelContext'
import { openFileTarget } from '../FilePathLink'

const INLINE_CODE = 'rounded border border-neutral-700/60 bg-neutral-800/60 px-1 py-px font-mono text-[0.85em]'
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

const openOnClick = (projectPath: string, path: string, line: number | undefined) => (e: MouseEvent) => {
  e.preventDefault()
  e.stopPropagation()
  openFileTarget(projectPath, path, line)
}

/** `inline code` in the agent's reply: a file path in it opens the file (at the line, when given). */
export function InlineCode({ children }: { children?: ReactNode }) {
  const { projectPath, target } = useFileTarget(typeof children === 'string' ? children : null)
  if (!target) return <code className={`${INLINE_CODE} text-[#e0ddd3]`}>{children}</code>
  return (
    <button
      type="button"
      data-testid="text-file-link"
      title={target.line ? `${target.path}:${target.line}` : target.path}
      className="cursor-pointer align-baseline"
      onClick={openOnClick(projectPath, target.path, target.line)}
    >
      <code className={`${INLINE_CODE} text-sky-300 underline-offset-2 hover:underline`}>{children}</code>
    </button>
  )
}

/** Markdown link: `[AgentPanel.tsx:12](src/…/AgentPanel.tsx#L12)` opens the file; URLs open in the browser. */
export function MarkdownLink({ href, children }: { href?: string | undefined; children?: ReactNode }) {
  const fileHref = href && !HAS_SCHEME.test(href) && !href.startsWith('#') ? safeDecode(href) : null
  const { projectPath, target } = useFileTarget(fileHref)
  if (target)
    return (
      <a href={href} data-testid="text-file-link" title={target.path} className="cursor-pointer text-sky-400 underline" onClick={openOnClick(projectPath, target.path, target.line)}>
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
