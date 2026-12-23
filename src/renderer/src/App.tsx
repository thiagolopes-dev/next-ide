import { useCallback, useEffect, useState } from 'react'
import { subscribeAgentEvents } from './stores/agentStore'
import { watchAuth } from './stores/authStore'
import { watchCliVersion } from './stores/cliVersionStore'
import { subscribeDictationEvents } from './stores/dictationStore'
import { subscribeFileEvents } from './stores/filesStore'
import { clampTransparency } from '@shared/models'
import { useSettings } from './stores/settingsStore'
import { Dock } from './dock/Dock'
import { useDockShortcuts } from './dock/useDockShortcuts'
import { SidebarResizer } from './layout/SidebarResizer'
import { SidebarToggle } from './layout/SidebarToggle'
import { clampSidebarWidth, DEFAULT_SIDEBAR } from './layout/sidebarWidth'
import { QuickOpen } from './quickopen/QuickOpen'
import { Sidebar } from './sidebar/Sidebar'
import { RAIL_WIDTH, SidebarRail } from './sidebar/SidebarRail'

export function App() {
  useDockShortcuts()
  const storedWidth = useSettings((s) => s.settings.sidebarWidth)
  const [width, setWidth] = useState(DEFAULT_SIDEBAR)
  const collapsed = useSettings((s) => s.settings.sidebarCollapsed === true)
  const transparency = useSettings((s) => s.settings.windowTransparency)
  useEffect(() => {
    const apply = (percent: number) => document.documentElement.style.setProperty('--surface-alpha', String(1 - clampTransparency(percent) / 100))
    apply(transparency ?? 0)
    return window.api.on('window:transparency', apply)
  }, [transparency])
  useEffect(() => subscribeAgentEvents(), [])
  useEffect(() => subscribeDictationEvents(), [])
  useEffect(() => subscribeFileEvents(), [])
  useEffect(() => watchAuth(), [])
  useEffect(() => watchCliVersion(), [])
  useEffect(() => void useSettings.getState().load(), [])
  // Adopt the saved width once the settings arrive (and whenever another panel changes it).
  useEffect(() => {
    if (storedWidth) setWidth(clampSidebarWidth(storedWidth, window.innerWidth))
  }, [storedWidth])

  const commit = useCallback((next: number) => useSettings.getState().update({ sidebarWidth: next }), [])

  return (
    <div
      className="app-surface grid h-full grid-rows-[minmax(0,1fr)] text-neutral-300"
      // Collapsed keeps a narrow icon rail (like Claude Desktop) instead of the full sidebar.
      style={{ gridTemplateColumns: collapsed ? `${RAIL_WIDTH}px 1fr` : `${width}px auto 1fr` }}
    >
      {collapsed ? (
        <aside className="overflow-hidden" data-testid="sidebar-rail" aria-label="Barra lateral recolhida">
          <SidebarRail />
        </aside>
      ) : (
        <aside className="overflow-hidden" data-testid="sidebar">
          <Sidebar />
        </aside>
      )}
      {!collapsed && <SidebarResizer width={width} onResize={setWidth} onCommit={commit} />}
      <main className="flex min-h-0 min-w-0 flex-col">
        {/* With the sidebar gone the traffic lights and the toggle sit over the dock: give them a title strip. */}
        {collapsed && <div className="h-9 shrink-0 [-webkit-app-region:drag]" data-testid="collapsed-titlebar" />}
        <div className="min-h-0 flex-1 overflow-hidden pr-1.5 pb-1.5">
          <Dock />
        </div>
      </main>
      <SidebarToggle collapsed={collapsed} />
      <QuickOpen />
    </div>
  )
}
