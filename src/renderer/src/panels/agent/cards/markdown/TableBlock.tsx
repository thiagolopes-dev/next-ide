import { useContext, type ReactNode } from 'react'
import { BlockCard, CopyButton, MarkdownSourceContext } from './BlockCard'

type Position = { start?: { offset?: number }; end?: { offset?: number } }

/** GFM table as a card; Copiar gives back the table's own markdown. */
export function TableBlock({ children, position }: { children: ReactNode; position: Position | undefined }) {
  const { source } = useContext(MarkdownSourceContext)
  const start = position?.start?.offset
  const end = position?.end?.offset
  const markdown = start !== undefined && end !== undefined ? source.slice(start, end) : ''
  return (
    <BlockCard label="Tabela" actions={markdown ? <CopyButton text={markdown} /> : undefined} testId="table-card" bodyClassName="overflow-x-auto">
      <table className="w-full border-collapse text-[13px]">{children}</table>
    </BlockCard>
  )
}

export const tableParts = {
  thead: ({ children }: { children?: ReactNode }) => <thead className="border-b border-[#a8834a]/50">{children}</thead>,
  tbody: ({ children }: { children?: ReactNode }) => <tbody className="divide-y divide-neutral-800/80">{children}</tbody>,
  tr: ({ children }: { children?: ReactNode }) => <tr className="transition-colors hover:bg-neutral-800/30">{children}</tr>,
  th: ({ children }: { children?: ReactNode }) => (
    <th className="px-3.5 py-2.5 text-left align-bottom text-[10px] font-medium tracking-[0.12em] whitespace-nowrap text-neutral-400 uppercase">{children}</th>
  ),
  td: ({ children }: { children?: ReactNode }) => <td className="px-3.5 py-2.5 align-top leading-relaxed text-[#c2c0b6]">{children}</td>,
}
