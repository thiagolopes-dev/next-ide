/** Turning a rendered mermaid SVG into files the user can keep: a standalone HTML page and a PNG. */

export const DIAGRAM_BACKGROUND = '#1c1c1b'

export type Size = { width: number; height: number }

/** The drawing's own size, from its viewBox (mermaid always sets one). */
export function svgSize(svg: string): Size | null {
  const m = /viewBox="\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)\s*"/.exec(svg)
  if (!m) return null
  const width = Number(m[1])
  const height = Number(m[2])
  return width > 0 && height > 0 ? { width, height } : null
}

/** The SVG with a fixed pixel size (mermaid's is `width="100%"` + max-width) so it draws the same anywhere. */
export function sizedSvg(svg: string, size: Size): string {
  return svg.replace(/<svg\b([^>]*)>/, (_, attrs: string) => {
    const rest = attrs
      .replace(/\s(width|height)="[^"]*"/g, '')
      .replace(/\sstyle="[^"]*"/, '')
    const ns = /\sxmlns=/.test(rest) ? '' : ' xmlns="http://www.w3.org/2000/svg"'
    return `<svg${rest}${ns} width="${size.width}" height="${size.height}">`
  })
}

const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** A page that shows the diagram on its own, no app needed (open it in any browser). */
export function diagramHtml(svg: string, title: string): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(title)}</title>
<style>
  html, body { margin: 0; min-height: 100%; background: ${DIAGRAM_BACKGROUND}; color: #c2c0b6; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; }
  main { min-height: 100vh; box-sizing: border-box; display: flex; align-items: center; justify-content: center; padding: 32px; }
  main svg { max-width: 100%; height: auto; }
</style>
</head>
<body>
<main>
${svg}
</main>
</body>
</html>
`
}

/** File name for an export: the kind of diagram plus a timestamp, safe on every OS. */
export function exportName(kind: string, ext: 'png' | 'html', now = new Date()): string {
  const slug =
    kind
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'diagrama'
  const pad = (n: number) => String(n).padStart(2, '0')
  const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`
  return `${slug}-${stamp}.${ext}`
}

/**
 * PNG (base64, no data: prefix) of the diagram at `scale`× its size, on the chat's background.
 * Canvas is capped so a huge diagram still exports instead of failing.
 */
export async function svgToPngBase64(svg: string, scale = 2, maxSide = 16_000): Promise<string> {
  const size = svgSize(svg)
  if (!size) throw new Error('diagrama sem tamanho (viewBox)')
  const pad = 24
  const factor = Math.min(scale, maxSide / (size.width + pad * 2), maxSide / (size.height + pad * 2))
  const img = new Image()
  img.decoding = 'sync'
  const loaded = new Promise<void>((resolve, reject) => {
    img.onload = () => resolve()
    img.onerror = () => reject(new Error('não foi possível desenhar o diagrama'))
  })
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(sizedSvg(svg, size))}`
  await loaded
  const canvas = document.createElement('canvas')
  canvas.width = Math.round((size.width + pad * 2) * factor)
  canvas.height = Math.round((size.height + pad * 2) * factor)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas indisponível')
  ctx.fillStyle = DIAGRAM_BACKGROUND
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(img, pad * factor, pad * factor, size.width * factor, size.height * factor)
  return canvas.toDataURL('image/png').slice('data:image/png;base64,'.length)
}
