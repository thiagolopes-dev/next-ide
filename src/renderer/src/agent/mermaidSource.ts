/** Pure helpers for mermaid fences: no mermaid import here, so they run in node tests. */

const KIND_LABELS: Record<string, string> = {
  flowchart: 'Fluxograma',
  graph: 'Fluxograma',
  sequencediagram: 'Sequência',
  classdiagram: 'Classes',
  'classdiagram-v2': 'Classes',
  statediagram: 'Estados',
  'statediagram-v2': 'Estados',
  erdiagram: 'Diagrama ER',
  gantt: 'Gantt',
  pie: 'Pizza',
  journey: 'Jornada',
  gitgraph: 'Git graph',
  mindmap: 'Mindmap',
  timeline: 'Timeline',
  quadrantchart: 'Quadrantes',
  'xychart-beta': 'Gráfico',
  xychart: 'Gráfico',
  'sankey-beta': 'Sankey',
  sankey: 'Sankey',
  'block-beta': 'Blocos',
  'packet-beta': 'Pacote',
  'architecture-beta': 'Arquitetura',
  kanban: 'Kanban',
  'radar-beta': 'Radar',
  'treemap-beta': 'Treemap',
  c4context: 'C4',
  requirementdiagram: 'Requisitos',
}

export function isMermaidLang(lang: string | undefined): boolean {
  return (lang ?? '').toLowerCase() === 'mermaid'
}

/** First meaningful keyword of the diagram (skips front matter, %% comments and blank lines). */
export function mermaidKind(source: string): string {
  let inFrontMatter = false
  for (const raw of source.split('\n')) {
    const line = raw.trim()
    if (line === '---') {
      inFrontMatter = !inFrontMatter
      continue
    }
    if (inFrontMatter || line === '' || line.startsWith('%%')) continue
    const word = line.split(/[\s{;]/)[0]?.toLowerCase() ?? ''
    return KIND_LABELS[word] ?? 'Diagrama'
  }
  return 'Diagrama'
}
