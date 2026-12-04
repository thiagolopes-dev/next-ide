import { useState } from 'react'
import type { ImageAttachment } from '@shared/agent'
import { ImageViewer } from '../ImageViewer'

export function UserBubble({ text, images }: { text: string; images: ImageAttachment[] }) {
  /** Index of the image shown full-window, or null when the viewer is closed. */
  const [viewing, setViewing] = useState<number | null>(null)
  return (
    <div data-testid="user-bubble" className="ml-auto max-w-[85%] rounded-lg bg-neutral-800 px-3 py-2 text-sm whitespace-pre-wrap text-neutral-200">
      {images.length > 0 && (
        <div className={`flex flex-wrap gap-2 ${text ? 'mb-2' : ''}`}>
          {images.map((img, i) => (
            <button
              key={`${img.name}-${i}`}
              aria-label={`Ampliar imagem ${img.name}`}
              title="Clique para ampliar"
              className="block cursor-zoom-in rounded transition hover:ring-2 hover:ring-neutral-500"
              onClick={() => setViewing(i)}
            >
              <img alt={img.name} src={`data:${img.mediaType};base64,${img.data}`} className="h-20 max-w-40 rounded border border-neutral-700 object-cover" />
            </button>
          ))}
        </div>
      )}
      {text}
      {viewing !== null && images[viewing] && <ImageViewer images={images} index={viewing} onIndex={setViewing} onClose={() => setViewing(null)} />}
    </div>
  )
}
