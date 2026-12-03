import { createPortal } from 'react-dom'
import type { ImageAttachment } from '@shared/agent'
import { useDialogKeys } from './useDialogKeys'

const NAV_BUTTON =
  'absolute top-1/2 -translate-y-1/2 rounded-full bg-neutral-900/80 px-3 py-2 text-xl text-neutral-200 ring-1 ring-neutral-700 hover:bg-neutral-800 disabled:opacity-30'

/**
 * Full-window preview of the images attached to the composer. Portaled to <body> so it covers the
 * whole app, not just the panel. Escape or a click outside the image closes it; ←/→ step through
 * the attachments when there is more than one.
 */
export function ImageViewer({ images, index, onIndex, onClose }: { images: ImageAttachment[]; index: number; onIndex(i: number): void; onClose(): void }) {
  const dialog = useDialogKeys(onClose)
  const img = images[index]
  if (!img) return null
  const many = images.length > 1
  const go = (step: number) => onIndex((index + step + images.length) % images.length)
  return createPortal(
    <div
      role="dialog"
      aria-label={`Imagem ${img.name}`}
      data-testid="image-viewer"
      {...dialog}
      onKeyDown={(e) => {
        if (many && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
          e.preventDefault()
          e.stopPropagation()
          go(e.key === 'ArrowLeft' ? -1 : 1)
          return
        }
        dialog.onKeyDown(e)
      }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/90 p-8 outline-none"
      onMouseDown={onClose}
    >
      <img
        alt={`${img.name} (ampliada)`}
        src={`data:${img.mediaType};base64,${img.data}`}
        className="max-h-[calc(100%-2.5rem)] max-w-full rounded object-contain shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      />
      <div className="mt-3 text-xs text-neutral-400">
        {img.name}
        {many && ` · ${index + 1}/${images.length}`}
        <span className="ml-2 text-neutral-600">Esc fecha</span>
      </div>
      <button
        aria-label="Fechar imagem"
        className="absolute top-4 right-4 rounded-full bg-neutral-900/80 px-3 py-1 text-lg text-neutral-200 ring-1 ring-neutral-700 hover:bg-neutral-800"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={onClose}
      >
        ×
      </button>
      {many && (
        <>
          <button aria-label="Imagem anterior" className={`${NAV_BUTTON} left-4`} onMouseDown={(e) => e.stopPropagation()} onClick={() => go(-1)}>
            ‹
          </button>
          <button aria-label="Próxima imagem" className={`${NAV_BUTTON} right-4`} onMouseDown={(e) => e.stopPropagation()} onClick={() => go(1)}>
            ›
          </button>
        </>
      )}
    </div>,
    document.body,
  )
}
