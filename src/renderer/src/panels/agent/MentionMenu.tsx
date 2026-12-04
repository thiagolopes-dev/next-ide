export function MentionMenu({ items, activeIndex, onPick }: { items: string[]; activeIndex: number; onPick(rel: string): void }) {
  if (items.length === 0) return null
  return (
    <ul role="listbox" aria-label="Menções" className="mb-2 max-h-60 overflow-auto rounded-xl border border-white/10 bg-neutral-900 p-1 text-xs shadow-xl shadow-black/40">
      {items.map((rel, i) => (
        <li
          key={rel}
          role="option"
          aria-selected={i === activeIndex}
          className={`cursor-pointer truncate rounded-lg px-3 py-1.5 text-neutral-200 ${i === activeIndex ? 'bg-neutral-800' : ''}`}
          onMouseDown={(e) => {
            e.preventDefault()
            onPick(rel)
          }}
        >
          @{rel}
        </li>
      ))}
    </ul>
  )
}
