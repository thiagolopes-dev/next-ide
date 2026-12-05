import { useEffect, useRef, useState } from 'react'
import { diagramHtml, exportName, svgToPngBase64 } from '../../../../agent/diagramExport'

export type DiagramFormat = 'png' | 'html'

/** Saves a rendered diagram as PNG (2×) or a standalone HTML page, through the native Save dialog. */
export function useDiagramDownload(svg: string, kind: string) {
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  const show = (text: string) => {
    setNotice(text)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setNotice(null), 4000)
  }

  const save = (format: DiagramFormat) => {
    if (busy) return
    setBusy(true)
    void (async () => {
      const name = exportName(kind, format)
      const data = format === 'png' ? await svgToPngBase64(svg) : diagramHtml(svg, kind)
      const r = await window.api.invoke('fs:saveAs', name, data, format === 'png' ? 'base64' : 'utf8')
      if (!r.ok) show(`Não foi possível salvar: ${r.message}`)
      else if (r.value) show(`Salvo em ${r.value}`)
    })()
      .catch((err: unknown) => show(`Não foi possível salvar: ${err instanceof Error ? err.message : String(err)}`))
      .finally(() => setBusy(false))
  }

  return { save, busy, notice }
}
