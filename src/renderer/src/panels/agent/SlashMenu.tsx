import type { SlashItem } from '../../agent/slash'

export function SlashMenu({ items, activeIndex, onPick }: { items: SlashItem[]; activeIndex: number; onPick(item: SlashItem): void }) {
  if (items.length === 0) return null
  return (
    <ul role="listbox" aria-label="Comandos" className="mb-2 max-h-60 overflow-auto rounded-xl border border-white/10 bg-neutral-900 p-1 text-xs shadow-xl shadow-black/40">
      {items.map((item, i) => (
        <li
          key={item.name}
          role="option"
          aria-selected={i === activeIndex}
          className={`flex cursor-pointer gap-2 rounded-lg px-3 py-1.5 ${i === activeIndex ? 'bg-neutral-800' : ''}`}
          onMouseDown={(e) => {
            e.preventDefault()
            onPick(item)
          }}
        >
          <span className="text-neutral-100">/{item.name}</span>
          {item.argumentHint && <span className="text-neutral-500">{item.argumentHint}</span>}
          <span className="truncate text-neutral-500">{item.description}</span>
          {item.local && <span className="ml-auto text-neutral-600">ide</span>}
        </li>
      ))}
    </ul>
  )
}
