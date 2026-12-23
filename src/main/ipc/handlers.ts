import { stat, realpath } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, isAbsolute, join, resolve } from 'node:path'
import type { StatusLineInput } from '@shared/agent'
import type { Handlers } from '@shared/ipc-contract'
import { sanitizeLayout } from '@shared/layout'
import { DEFAULT_SETTINGS, isEffortLevel, migrateSettings, sanitizeSegments, type GitInfo, type Workspace } from '@shared/models'
import type { AgentManager } from '../agent/AgentManager'
import type { ClaudeAuth } from '../auth/claudeAuth'
import { historyToEvents } from '../agent/normalize'
import { forkPointBefore } from '../agent/rewind'
import type { SessionStoreApi } from '../agent/sdk'
import type { DictationManager } from '../dictation/DictationManager'
import type { FilesService } from '../fs/FilesService'
import { localPathKind, resolveLocalPath } from '../fs/localPath'
import type { GitService } from '../git/GitService'
import type { PtyManager } from '../pty/PtyManager'
import { parseCodeWorkspace } from '../store/codeWorkspace'
import type { Stores } from '../store/stores'

export type HandlerDeps = {
  stores: Stores
  pty: Pick<PtyManager, 'create' | 'write' | 'resize' | 'kill'>
  pickFolders: () => Promise<string[]>
  pickWorkspaceFile: () => Promise<string | null>
  readTextFile: (path: string) => Promise<string>
  /** Save dialog for a file the renderer made (a diagram export); resolves the chosen path or null. */
  saveAs: (defaultName: string, data: Buffer) => Promise<string | null>
  /** Finder: select an item in its folder (Electron shell.showItemInFolder). */
  finder: { showItem: (path: string) => void }
  gitInfo: (cwd: string) => Promise<GitInfo>
  agents: Pick<AgentManager, 'create' | 'get' | 'close' | 'projectOf'>
  sessions: SessionStoreApi
  agentReady: () => Promise<void>
  runStatusLine: (input: StatusLineInput) => Promise<string | null>
  files: Pick<FilesService, 'list' | 'read' | 'write' | 'index' | 'status'>
  git: Pick<GitService, 'overview' | 'branches' | 'checkout' | 'diff' | 'commit' | 'sync'>
  onWorkspaces: (workspaces: Workspace[]) => void
  /** Main owns the notifications toggle (menu + settings), so `settings:save` never lets a stale renderer copy clobber it. */
  notificationsEnabled: () => boolean
  windowTransparency: () => number
  windowBlur: () => number
  dictation: Pick<DictationManager, 'start' | 'stop'>
  spell: { check: (words: string[]) => Promise<Record<string, string[]>>; learn: (word: string) => void }
  auth: ClaudeAuth
  /** Version of the installed `claude`; null when unknown. */
  cliVersion: () => Promise<string | null>
}

const MAX_SPELL_WORDS = 300
/** One word of letters (any script, accents included), as the renderer's tokenizer produces. */
const isSpellWord = (w: unknown): w is string => typeof w === 'string' && w.length <= 40 && /^\p{L}+$/u.test(w)

const failed = (err: unknown) => ({ ok: false as const, message: err instanceof Error ? err.message : String(err) })
const cleanTitle = (title: string): string => title.replace(/\s*[\r\n]+\s*/g, ' ').trim()

export function buildHandlers(d: HandlerDeps): Handlers {
  return {
    'workspace:get': () => d.stores.workspaces.read(),
    'workspace:save': (workspaces) => {
      d.onWorkspaces(workspaces)
      return d.stores.workspaces.schedule(workspaces)
    },
    'settings:get': async () => {
      const stored = await d.stores.settings.read()
      const statusline = { ...DEFAULT_SETTINGS.statusline, ...stored.statusline }
      const merged = { ...DEFAULT_SETTINGS, ...stored, statusline: { ...statusline, segments: sanitizeSegments(statusline.segments) } }
      // The stored version decides the upgrade; the defaults above always carry the current one.
      const settings = migrateSettings({ ...merged, settingsVersion: stored.settingsVersion })
      // Write it back so the upgrade happens once, not on every read.
      if (settings.settingsVersion !== stored.settingsVersion) await d.stores.settings.writeNow(settings)
      return settings
    },
    // `notifications`, `windowTransparency` and `windowBlur` are main's, not the renderer's: the renderer caches its whole
    // Settings snapshot once and re-sends it on every unrelated change (e.g. a sidebar resize), which would
    // otherwise overwrite a menu choice made after that snapshot was taken.
    'settings:save': (settings) =>
      d.stores.settings.writeNow({ ...settings, notifications: d.notificationsEnabled(), windowTransparency: d.windowTransparency(), windowBlur: d.windowBlur() }),
    'layout:get': async () => sanitizeLayout(await d.stores.layout.read()),
    'layout:save': (layout) => d.stores.layout.schedule(layout),
    'fs:pickFolder': () => d.pickFolders(),
    'fs:pathKind': async (p) => {
      const path = resolveLocalPath(p, homedir())
      return path ? localPathKind(path) : null
    },
    'fs:reveal': async (p) => {
      const path = resolveLocalPath(p, homedir())
      const kind = path ? await localPathKind(path) : null
      if (!path || !kind) return { ok: false as const, message: 'Arquivo não encontrado.' }
      // Reveal only, folders included: opening one through LaunchServices could launch a package (.app,
      // or a symlink to one) instead of showing it.
      d.finder.showItem(path)
      return { ok: true as const, value: null }
    },
    'fs:saveAs': async (defaultName, data, encoding) => {
      try {
        return { ok: true as const, value: await d.saveAs(basename(defaultName) || 'arquivo', Buffer.from(data, encoding)) }
      } catch (err) {
        return { ok: false as const, message: err instanceof Error ? err.message : String(err) }
      }
    },
    'fs:pickWorkspaceFile': async () => {
      const file = await d.pickWorkspaceFile()
      if (!file) return null
      return parseCodeWorkspace(await d.readTextFile(file), file)
    },
    'git:info': (projectPath) => d.gitInfo(projectPath),
    'fs:list': (projectPath, dir) => d.files.list(projectPath, dir),
    'fs:read': (path) => d.files.read(path),
    'fs:index': (projectPath) => d.files.index(projectPath),
    'fs:write': async (path, content) => {
      try {
        await d.files.write(path, content)
        return { ok: true as const }
      } catch (err) {
        return { ok: false as const, message: err instanceof Error ? err.message : String(err) }
      }
    },
    'git:status': (projectPath) => d.files.status(projectPath),
    'git:overview': (projectPath) => d.git.overview(projectPath),
    'git:branches': (projectPath) => d.git.branches(projectPath),
    'git:checkout': (projectPath, target) => d.git.checkout(projectPath, target),
    'git:diff': (projectPath, path) => d.git.diff(projectPath, path),
    'git:commit': (projectPath, paths, summary, description) => d.git.commit(projectPath, paths, summary, description),
    'git:sync': (projectPath, action) => d.git.sync(projectPath, action),
    'pty:create': (panelId, cwd, cols, rows) => d.pty.create(panelId, cwd, cols, rows),
    'pty:write': (panelId, data) => d.pty.write(panelId, data),
    'pty:resize': (panelId, cols, rows) => d.pty.resize(panelId, cols, rows),
    'pty:kill': (panelId) => d.pty.kill(panelId),
    'agent:create': async (panelId, params) => {
      await d.agentReady()
      // A brand-new panel has no model/effort/mode of its own: start it with what this project last
      // used, else the configured default mode (auto). A resumed panel keeps its own model/effort.
      const stored = await d.stores.settings.read()
      const project = stored.projectDefaults?.[params.projectPath] ?? {}
      const fresh = !params.sessionId
      const mode =
        params.permissionMode ??
        project.permissionMode ??
        migrateSettings({ ...DEFAULT_SETTINGS, ...stored, settingsVersion: stored.settingsVersion }).defaultPermissionMode
      d.agents.create(panelId, {
        ...params,
        ...(fresh && !params.model && project.model ? { model: project.model } : {}),
        ...(fresh && !params.effort && project.effort ? { effort: project.effort } : {}),
        permissionMode: mode,
      })
    },
    'agent:start': async (panelId) => {
      await d.agentReady()
      d.agents.get(panelId).start()
    },
    'agent:send': async (panelId, text, images) => {
      await d.agentReady()
      d.agents.get(panelId).send(text, images)
    },
    'agent:interrupt': (panelId) => d.agents.get(panelId).interrupt(),
    'agent:setModel': (panelId, model) => d.agents.get(panelId).setModel(model),
    'agent:setMode': (panelId, mode) => d.agents.get(panelId).setMode(mode),
    'agent:setEffort': async (panelId, effort) => {
      // null = automatic; anything else must be a known level.
      if (effort !== null && !isEffortLevel(effort)) return
      await d.agents.get(panelId).setEffort(effort)
    },
    'agent:setDirs': async (panelId, dirs) => {
      await d.agentReady()
      const session = d.agents.get(panelId)
      const project = d.agents.projectOf(panelId)
      // Only entries that aren't already part of the session's current list are validated strictly;
      // an already-present entry that no longer exists on disk (deleted since the panel started) is
      // dropped silently instead of blocking an unrelated change to the list.
      const current = new Set(session.directories)
      const resolved: string[] = []
      for (const dir of dirs) {
        const isNew = !current.has(dir)
        const expanded = dir.startsWith('~') ? join(homedir(), dir.slice(1)) : dir
        const absolute = isAbsolute(expanded) ? expanded : resolve(project ?? process.cwd(), expanded)
        try {
          const real = await realpath(absolute)
          if (!(await stat(real)).isDirectory()) {
            if (isNew) return { ok: false as const, message: `${dir} não é uma pasta.` }
            continue
          }
          if (!resolved.includes(real)) resolved.push(real)
        } catch (err) {
          if (!isNew) continue
          const code = err instanceof Error ? (err as NodeJS.ErrnoException).code : undefined
          if (code === 'EACCES' || code === 'EPERM') return { ok: false as const, message: `Sem permissão para acessar: ${dir}` }
          return { ok: false as const, message: `Pasta não encontrada: ${dir}` }
        }
      }
      const r = session.setDirectories(resolved)
      return r.ok ? { ok: true as const, value: resolved } : r
    },
    'agent:respondPermission': (panelId, requestId, decision) => d.agents.get(panelId).respondPermission(requestId, decision),
    'agent:answerQuestion': (panelId, requestId, answers) => d.agents.get(panelId).answerQuestion(requestId, answers),
    'agent:commands': async (panelId) => {
      await d.agentReady()
      return d.agents.get(panelId).commands()
    },
    'agent:models': async (panelId) => {
      await d.agentReady()
      return d.agents.get(panelId).models()
    },
    'agent:cliVersion': async () => {
      await d.agentReady()
      return d.cliVersion()
    },
    'agent:usage': async (panelId) => {
      await d.agentReady()
      return d.agents.get(panelId).usage()
    },
    'agent:btw': async (panelId, question) => {
      await d.agentReady()
      return d.agents.get(panelId).btw(question)
    },
    'agent:btwCancel': (panelId) => d.agents.get(panelId).cancelBtw(),
    'agent:contextUsage': async (panelId) => {
      await d.agentReady()
      return d.agents.get(panelId).contextUsage()
    },
    'agent:rewindFiles': async (panelId, userMessageId, dryRun) => {
      await d.agentReady()
      return d.agents.get(panelId).rewindFiles(userMessageId, dryRun)
    },
    'agent:stopTask': (panelId, taskId) => d.agents.get(panelId).stopTask(taskId),
    'agent:background': (panelId) => d.agents.get(panelId).backgroundTasks(),
    'agent:mcpServers': async (panelId) => {
      await d.agentReady()
      return d.agents.get(panelId).mcpServers()
    },
    'agent:toggleMcp': (panelId, name, enabled) => d.agents.get(panelId).toggleMcp(name, enabled),
    'agent:reconnectMcp': (panelId, name) => d.agents.get(panelId).reconnectMcp(name),
    'agent:remoteControl': async (panelId, enabled, name) => {
      await d.agentReady()
      const title = typeof name === 'string' ? name.replace(/\s+/g, ' ').trim().slice(0, 200) : ''
      return d.agents.get(panelId).setRemoteControl(enabled === true, title || undefined)
    },
    'agent:agents': async (panelId) => {
      await d.agentReady()
      return d.agents.get(panelId).agents()
    },
    'agent:listSessions': async (projectPath) => {
      await d.agentReady()
      return d.sessions.list(projectPath)
    },
    'agent:history': async (projectPath, sessionId) => {
      await d.agentReady()
      return historyToEvents(await d.sessions.history(projectPath, sessionId))
    },
    'agent:forkBefore': async (projectPath, sessionId, userMessageId, title) => {
      await d.agentReady()
      try {
        const point = forkPointBefore(await d.sessions.history(projectPath, sessionId), userMessageId)
        if (point === null) return { ok: true as const, value: { sessionId: null, history: [] } }
        const forked = await d.sessions.fork(projectPath, sessionId, point, title)
        return { ok: true as const, value: { sessionId: forked, history: historyToEvents(await d.sessions.history(projectPath, forked)) } }
      } catch (err) {
        return failed(err)
      }
    },
    'agent:fork': async (projectPath, sessionId, title) => {
      await d.agentReady()
      try {
        const clean = title === undefined ? undefined : cleanTitle(title) || undefined
        return { ok: true as const, value: await d.sessions.fork(projectPath, sessionId, undefined, clean) }
      } catch (err) {
        return failed(err)
      }
    },
    'agent:rename': async (projectPath, sessionId, title) => {
      const clean = cleanTitle(title)
      if (!clean) return { ok: false as const, message: 'Título vazio.' }
      await d.agentReady()
      try {
        await d.sessions.rename(projectPath, sessionId, clean)
        return { ok: true as const, value: null }
      } catch (err) {
        return failed(err)
      }
    },    'agent:deleteSession': async (projectPath, sessionId) => {
      // A session id is a single file name: never a path that could point elsewhere.
      if (!/^[A-Za-z0-9-]{1,64}$/.test(sessionId)) return { ok: false as const, message: 'Sessão inválida.' }
      await d.agentReady()
      try {
        await d.sessions.remove(projectPath, sessionId)
        return { ok: true as const, value: null }
      } catch (err) {
        return failed(err)
      }
    },

    'agent:close': (panelId) => {
      d.dictation.stop(panelId)
      return d.agents.close(panelId)
    },
    'dictation:start': (panelId) => d.dictation.start(panelId),
    'dictation:stop': (panelId) => d.dictation.stop(panelId),
    'spell:check': (words) => {
      if (!Array.isArray(words)) return {}
      const valid = words.filter(isSpellWord).slice(0, MAX_SPELL_WORDS)
      return valid.length ? d.spell.check(valid) : {}
    },
    'spell:learn': (word) => {
      if (isSpellWord(word)) d.spell.learn(word)
    },
    'statusline:run': (input) => d.runStatusLine(input),
    'auth:status': async () => {
      await d.agentReady()
      return d.auth.status()
    },
    'auth:login': async () => {
      await d.agentReady()
      return d.auth.login()
    },
  }
}
