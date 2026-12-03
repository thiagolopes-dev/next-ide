import type { DiffLine } from '../../../agent/toolView'
import type { ToolItem } from '../../../agent/chatReducer'
import { FilePathLink } from './FilePathLink'
import { ToolRow } from './GenericToolCard'

const STYLE: Record<DiffLine['kind'], string> = {
  add: 'bg-emerald-950/60 text-emerald-300',
  del: 'bg-red-950/60 text-red-300',
  ctx: 'text-neutral-500',
}
const SIGN: Record<DiffLine['kind'], string> = { add: '+', del: '-', ctx: ' ' }

export function DiffCard({ item, filePath, lines }: { item: ToolItem; filePath: string; lines: DiffLine[] }) {
  const added = lines.filter((l) => l.kind === 'add').length
  const removed = lines.filter((l) => l.kind === 'del').length
  return (
    <ToolRow
      item={item}
      testId="diff-card"
      target={<FilePathLink path={filePath} className="text-neutral-400" />}
      extra={
        <span className="shrink-0 font-mono text-[11px]" data-testid="diff-stats">
          <span className="text-emerald-400">+{added}</span> <span className="text-red-400">−{removed}</span>
        </span>
      }
    >
      <div className="max-h-96 overflow-auto font-mono">
        {lines.map((line, i) => (
          <div key={i} data-kind={line.kind} className={`px-2 whitespace-pre ${STYLE[line.kind]}`}>
            {SIGN[line.kind]} {line.text}
          </div>
        ))}
      </div>
      {item.isError && item.output && <div className="border-t border-neutral-800 p-2 text-red-300">{item.output}</div>}
    </ToolRow>
  )
}
