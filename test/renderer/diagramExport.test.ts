import { describe, expect, it } from 'vitest'
import { diagramHtml, exportName, sizedSvg, svgSize } from '@renderer/agent/diagramExport'

const SVG = '<svg id="mmd-1" width="100%" xmlns="http://www.w3.org/2000/svg" style="max-width: 812.5px;" viewBox="-8 -8 812.5 340"><g/></svg>'

describe('diagramExport', () => {
  it('svgSize reads the viewBox', () => {
    expect(svgSize(SVG)).toEqual({ width: 812.5, height: 340 })
    expect(svgSize('<svg viewBox="0,0,10,20"></svg>')).toEqual({ width: 10, height: 20 })
    expect(svgSize('<svg width="10"></svg>')).toBeNull()
    expect(svgSize('<svg viewBox="0 0 0 20"></svg>')).toBeNull()
  })

  it('sizedSvg swaps the fluid size for a fixed one and keeps the rest', () => {
    const out = sizedSvg(SVG, { width: 812.5, height: 340 })
    expect(out).toBe('<svg id="mmd-1" xmlns="http://www.w3.org/2000/svg" viewBox="-8 -8 812.5 340" width="812.5" height="340"><g/></svg>')
    expect(sizedSvg('<svg viewBox="0 0 1 1"></svg>', { width: 1, height: 1 })).toContain('xmlns="http://www.w3.org/2000/svg"')
  })

  it('diagramHtml is a standalone page with the drawing and an escaped title', () => {
    const html = diagramHtml(SVG, 'Fluxo <A & B>')
    expect(html.startsWith('<!DOCTYPE html>')).toBe(true)
    expect(html).toContain('<title>Fluxo &lt;A &amp; B&gt;</title>')
    expect(html).toContain(SVG)
    expect(html).not.toMatch(/<script|https?:\/\/(?!www\.w3\.org)/)
  })

  it('exportName is a safe slug plus a timestamp', () => {
    const at = new Date(2026, 11, 5, 9, 7)
    expect(exportName('Fluxograma', 'png', at)).toBe('fluxograma-2026-12-05-0907.png')
    expect(exportName('Diagrama de sequência', 'html', at)).toBe('diagrama-de-sequencia-2026-12-05-0907.html')
    expect(exportName('***', 'png', at)).toBe('diagrama-2026-12-05-0907.png')
  })
})
