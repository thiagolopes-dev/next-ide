import type { ReactNode } from 'react'
import type { ToolItem } from '../../../agent/chatReducer'
import { parseToolOutputLine, toolFileTarget } from '../../../agent/toolLinks'
import { Chevron } from './Chevron'
import { FilePathLink } from './FilePathLink'

const LINKED_OUTPUT = new Set(['Grep', 'Glob'])

export function toolSummary(input: unknown): string {
  if (typeof input !== 'object' || input === null) return ''
  const rec = input as Record<string, unknown>
  const first = rec.file_path ?? rec.path ?? rec.pattern ?? rec.command ?? rec.url ?? rec.description
  return typeof first === 'string' ? first : ''
}

export function ToolStatus({ item }: { item: ToolItem }) {
  if (item.output === undefined) return <span className="text-neutral-500">…</span>
  return item.isError ? <span className="text-red-400">✗</span> : <span className="text-emerald-400">✓</span>
}

function OutputLines({ output }: { output: string }) {
  return (
    <>
      {output.split('\n').map((line, i) => {
        const target = parseToolOutputLine(line)
        if (!target) return <div key={i}>{line}</div>
        const rest = target.line ? line.slice(line.indexOf(`:${target.line}:`) + `:${target.line}:`.length) : ''
        return (
          <div key={i} className="flex gap-1">
            <FilePathLink path={target.path} line={target.line} className="shrink-0 text-sky-300" />
            {rest && <span className="truncate">{rest}</span>}
          </div>
        )
      })}
    </>
  )
}

/**
 * One tool call as a compact row, closed by default like Claude Desktop: name, target and status;
 * the output opens below in a box on click.
 */
export function ToolRow({
  item,
  testId,
  label,
  target,
  extra,
  children,
}: {
  item: ToolItem
  testId: string
  label?: string
  target: ReactNode
  extra?: ReactNode
  children?: ReactNode
}) {
  return (
    <details className="group/tool text-xs" data-testid={testId}>
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-md px-1.5 py-1 transition-colors hover:bg-neutral-800/40 [&::-webkit-details-marker]:hidden">
        <Chevron group="tool" />
        <span className="shrink-0 font-medium text-neutral-300">{label ?? item.name}</span>
        <span className="min-w-0 truncate text-neutral-500">{target}</span>
        {extra}
        <span className="ml-auto shrink-0 pl-2">
          <ToolStatus item={item} />
        </span>
      </summary>
      {children && <div className="mx-1.5 mt-1 mb-2 overflow-hidden rounded-lg border border-neutral-800 bg-black/30">{children}</div>}
    </details>
  )
}

export function GenericToolCard({ item }: { item: ToolItem }) {
  const target = toolFileTarget(item.name, item.input)
  return (
    <ToolRow
      item={item}
      testId="tool-card"
      target={target ? <FilePathLink path={target.path} line={target.line} className="text-neutral-500" /> : toolSummary(item.input)}
    >
      {item.output !== undefined && (
        <pre className="max-h-64 overflow-auto p-2.5 font-mono whitespace-pre-wrap text-neutral-400">
          {LINKED_OUTPUT.has(item.name) && !item.isError ? <OutputLines output={item.output} /> : item.output || '(sem saída)'}
        </pre>
      )}
    </ToolRow>
  )
}
