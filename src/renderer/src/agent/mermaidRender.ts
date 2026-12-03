// Mermaid is big: load it only when the first diagram shows up in a chat.
// Same base as Claude Desktop (mermaid 11, theme 'base', securityLevel 'strict'), tuned for the IDE's dark surface.
type Mermaid = typeof import('mermaid').default

let loading: Promise<Mermaid> | null = null
let queue: Promise<unknown> = Promise.resolve()
let seq = 0

const FONT = 'ui-sans-serif, system-ui, -apple-system, sans-serif'

function load(): Promise<Mermaid> {
  loading ??= import('mermaid').then(({ default: mermaid }) => {
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      // A diagram's own %%{init}%% or front-matter config cannot change these: no injected CSS
      // (url()/@import) or fonts from model output. The renderer CSP blocks remote loads as well.
      secure: [
        'secure',
        'securityLevel',
        'startOnLoad',
        'maxTextSize',
        'suppressErrorRendering',
        'maxEdges',
        'theme',
        'themeCSS',
        'themeVariables',
        'fontFamily',
        'altFontFamily',
        'darkMode',
      ],
      theme: 'base',
      fontFamily: FONT,
      flowchart: {
        curve: 'basis',
        padding: 12,
        nodeSpacing: 36,
        rankSpacing: 48,
      },
      themeVariables: {
        darkMode: true,
        fontFamily: FONT,
        fontSize: '13px',
        background: '#1a1a19',
        primaryColor: '#2e271d',
        primaryBorderColor: '#a8834a',
        primaryTextColor: '#e8e6dc',
        secondaryColor: '#24231f',
        secondaryBorderColor: '#5c5a53',
        secondaryTextColor: '#c2c0b6',
        tertiaryColor: '#1f1e1b',
        tertiaryBorderColor: '#3d3b36',
        tertiaryTextColor: '#c2c0b6',
        lineColor: '#9c9a92',
        textColor: '#c2c0b6',
        mainBkg: '#2e271d',
        nodeBorder: '#a8834a',
        clusterBkg: '#1f1e1b',
        clusterBorder: '#3d3b36',
        edgeLabelBackground: '#1a1a19',
        titleColor: '#e8e6dc',
        noteBkgColor: '#2a2824',
        noteTextColor: '#c2c0b6',
        noteBorderColor: '#5c5a53',
        actorBkg: '#2e271d',
        actorBorder: '#a8834a',
        actorTextColor: '#e8e6dc',
        signalColor: '#9c9a92',
        signalTextColor: '#c2c0b6',
      },
      themeCSS: [
        '.node rect, .node polygon, .actor, .note { rx: 6px; ry: 6px; }',
        '.edgeLabel, .edgeLabel p, .edgeLabel rect { background-color: #1a1a19 !important; fill: #1a1a19 !important; color: #9c9a92; font-size: 11px; }',
        '.flowchart-link { stroke-width: 1.2px; }',
      ].join('\n'),
    })
    return mermaid
  })
  return loading
}

export type MermaidResult = { svg: string; nodes: number }

/** Renders one diagram. Calls run one at a time: mermaid keeps global state while it lays out. */
export function renderMermaid(source: string): Promise<MermaidResult> {
  const job = queue.then(async () => {
    const mermaid = await load()
    const id = `mmd-${++seq}`
    try {
      const { svg } = await mermaid.render(id, source)
      const nodes = (svg.match(/class="[^"]*\bnode\b/g) ?? []).length
      return { svg, nodes }
    } finally {
      // A failed render leaves its scratch element behind.
      document.getElementById(id)?.remove()
      document.getElementById(`d${id}`)?.remove()
    }
  })
  queue = job.catch(() => undefined)
  return job
}
