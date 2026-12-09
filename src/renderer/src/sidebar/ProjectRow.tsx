import type { Project } from '@shared/models'
import { useDock } from '../dock/dockStore'
import { useFiles } from '../stores/filesStore'
import { useSessions } from '../stores/sessionsStore'
import { useWorkspaces } from '../stores/workspaceStore'
import { FileSearchResults } from './FileSearchResults'
import { FileTree } from './FileTree'
import { Chevron } from './Chevron'
import { ClaudeIcon, TerminalIcon } from './icons'
import { useGitBranch } from './useGitBranch'
import { Tooltip } from '../ui/Tooltip'

export function ProjectRow({ project, onRemove }: { project: Project; onRemove: () => void }) {
  const branch = useGitBranch(project.path)
  const count = useSessions((s) => s.order.filter((id) => s.byId[id]!.projectPath === project.path).length)
  const expanded = useFiles((s) => s.expanded[project.path] === true)
  const query = useWorkspaces((s) => s.query)
  const open = (type: 'agent' | 'terminal') => useDock.getState().open({ type, projectPath: project.path })
  return (
    <>
      <div data-testid="project-row" className="group flex items-center gap-1.5 rounded-lg py-1 pr-1 pl-1 text-sm hover:bg-white/5">
        <button
          aria-label={expanded ? `Recolher arquivos de ${project.name}` : `Expandir arquivos de ${project.name}`}
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-neutral-400 hover:bg-white/10 hover:text-neutral-100"
          onClick={() => useFiles.getState().toggleDir(project.path, project.path)}
        >
          <Chevron open={expanded} />
        </button>
        <span className="min-w-0 flex-1 truncate">
          {/* Long names are cut with "…": the tooltip shows the whole name, branch and path. */}
          <Tooltip
            edge="[data-testid=sidebar]"
            content={
              <div className="flex flex-col gap-0.5">
                <span className="font-medium text-neutral-50">
                  {project.name}
                  {branch && <span className="ml-1 font-normal text-neutral-400">({branch})</span>}
                </span>
                <span className="text-[10.5px] break-all text-neutral-500">{project.path}</span>
              </div>
            }
          >
            <span data-testid="project-name">{project.name}</span>
          </Tooltip>
          {branch && (
            <button
              aria-label={`Abrir Git de ${project.name}`}
              title="Abrir alterações (commit, push)"
              className="ml-1 rounded text-xs text-neutral-500 hover:text-neutral-200"
              onClick={() => useDock.getState().openGit(project.path)}
            >
              ({branch})
            </button>
          )}
        </span>
        {count > 0 && <span className="text-[10px] text-blue-400">●{count}</span>}
        <button
          aria-label={`Abrir Claude em ${project.name}`}
          title="Abrir Claude"
          className="flex h-6 w-6 items-center justify-center rounded-lg opacity-80 hover:bg-white/10 hover:opacity-100"
          onClick={() => open('agent')}
        >
          <ClaudeIcon className="h-3.5 w-4" />
        </button>
        <button
          aria-label={`Abrir terminal em ${project.name}`}
          title="Abrir terminal"
          className="flex h-6 w-6 items-center justify-center rounded-lg text-neutral-400 hover:bg-white/10 hover:text-neutral-100"
          onClick={() => open('terminal')}
        >
          <TerminalIcon className="h-4 w-4" />
        </button>
        <button
          aria-label={`Remover ${project.name}`}
          className="invisible rounded-lg px-1 text-neutral-500 group-hover:visible hover:text-red-400"
          onClick={() => {
            if (window.confirm(`Tem certeza que deseja remover o diretório "${project.name}" do workspace?\n\nOs arquivos no disco não são apagados.`))
              onRemove()
          }}
        >
          ×
        </button>
      </div>
      {expanded &&
        (query.trim() ? <FileSearchResults projectPath={project.path} query={query} /> : <FileTree projectPath={project.path} dir={project.path} depth={1} />)}
    </>
  )
}
