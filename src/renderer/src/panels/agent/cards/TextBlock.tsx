import { isValidElement, memo, useMemo, type ReactNode } from 'react'
import Markdown, { type Components } from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { markdownImageMode, markdownUrlTransform } from '../../../agent/markdownImage'
import { isMermaidLang } from '../../../agent/mermaidSource'
import { MarkdownSourceContext } from './markdown/BlockCard'
import { CodeBlock } from './markdown/CodeBlock'
import { MermaidBlock } from './markdown/MermaidBlock'
import { TableBlock, tableParts } from './markdown/TableBlock'

// Close to Claude Desktop: warm light-grey body, white headings, cards for code, tables and diagrams.
const HEADING = 'text-[#ecebe4]'

const components: Components = {
  img: ({ src, alt }) => {
    const url = typeof src === 'string' ? src : undefined
    if (markdownImageMode(url) === 'inline') return <img src={url} alt={alt ?? ''} className="my-2 max-w-full rounded" />
    const label = `🖼 ${alt || url || 'imagem'}`
    return url ? (
      <a href={url} target="_blank" rel="noreferrer" className="text-sky-400 underline" data-testid="markdown-image-link">
        {label}
      </a>
    ) : (
      <span className="text-neutral-400">{label}</span>
    )
  },
  p: ({ children }) => <p className="my-2 leading-relaxed">{children}</p>,
  a: ({ children, href }) => (
    <a href={href} target="_blank" rel="noreferrer" className="text-sky-400 underline">
      {children}
    </a>
  ),
  strong: ({ children }) => <strong className="font-semibold text-[#ecebe4]">{children}</strong>,
  em: ({ children }) => <em className="text-neutral-300 italic">{children}</em>,
  ul: ({ children }) => <ul className="my-2 list-disc space-y-1 pl-5 marker:text-neutral-500">{children}</ul>,
  ol: ({ children }) => <ol className="my-2 list-decimal space-y-1 pl-5 marker:text-neutral-500">{children}</ol>,
  li: ({ children }) => <li className="pl-1 leading-relaxed">{children}</li>,
  h1: ({ children }) => <h1 className={`mt-5 mb-2 text-lg font-semibold ${HEADING}`}>{children}</h1>,
  h2: ({ children }) => <h2 className={`mt-5 mb-2 text-[15px] font-semibold ${HEADING}`}>{children}</h2>,
  h3: ({ children }) => <h3 className={`mt-4 mb-1.5 font-semibold ${HEADING}`}>{children}</h3>,
  h4: ({ children }) => <h4 className={`mt-3 mb-1 font-semibold ${HEADING}`}>{children}</h4>,
  blockquote: ({ children }) => <blockquote className="my-2 border-l-2 border-[#d97757]/60 pl-3 text-neutral-400 italic">{children}</blockquote>,
  hr: () => <hr className="my-3 border-neutral-800" />,
  // Fenced blocks: the child is the <code> element with `language-xx`; highlight it with shiki.
  pre: ({ children }) => {
    const code = isValidElement<{ className?: string; children?: ReactNode }>(children) ? children.props : undefined
    const lang = /language-([\w+#-]+)/.exec(code?.className ?? '')?.[1]
    const text = String(code?.children ?? '').replace(/\n$/, '')
    return isMermaidLang(lang) ? <MermaidBlock text={text} /> : <CodeBlock lang={lang} text={text} />
  },
  code: ({ children, className }) =>
    className ? (
      <code className={className}>{children}</code>
    ) : (
      <code className="rounded border border-neutral-700/60 bg-neutral-800/60 px-1 py-px font-mono text-[0.85em] text-[#e0ddd3]">{children}</code>
    ),
  table: ({ children, node }) => <TableBlock position={node?.position}>{children}</TableBlock>,
  ...tableParts,
}

export const TextBlock = memo(function TextBlock({ text, streaming }: { text: string; streaming: boolean }) {
  const ctx = useMemo(() => ({ source: text, streaming }), [text, streaming])
  return (
    <div className="text-sm leading-relaxed text-[#c2c0b6]" data-testid="assistant-text">
      <MarkdownSourceContext.Provider value={ctx}>
        <Markdown remarkPlugins={[remarkGfm]} components={components} urlTransform={markdownUrlTransform}>
          {text}
        </Markdown>
      </MarkdownSourceContext.Provider>
      {streaming && <span className="inline-block h-3 w-1.5 animate-pulse bg-neutral-400 align-middle" />}
    </div>
  )
})
