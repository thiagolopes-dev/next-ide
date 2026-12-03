/** Chevron that turns when its <details> (named group) opens. */
export function Chevron({ group }: { group: 'tg' | 'tool' }) {
  const turn = group === 'tg' ? 'group-open/tg:rotate-90' : 'group-open/tool:rotate-90'
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true" className={`h-3 w-3 shrink-0 text-neutral-500 transition-transform ${turn}`}>
      <path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
