import { memo, useContext } from 'react'
import type { ChatItem } from '../../../agent/chatReducer'
import { sameItems } from '../../../agent/chatTree'
import { ChatActionsContext } from '../chatActions'
import { ErrorCard } from './ErrorCard'
import { ASK_USER_QUESTION, parseQuestions } from '../../../agent/questions'
import { PermissionCard } from './PermissionCard'
import { QuestionCard } from './QuestionCard'
import { TaskNoteLine } from './TaskNoteLine'
import { TextBlock } from './TextBlock'
import { ThinkingBlock } from './ThinkingBlock'
import { ToolCard } from './ToolCard'
import { UserBubble } from './UserBubble'

export function itemKey(item: ChatItem): string {
  switch (item.type) {
    case 'user':
    case 'error':
    case 'tool':
      return `${item.type}:${item.id}`
    case 'text':
    case 'thinking':
      return `${item.type}:${item.key}`
    case 'permission':
      return `permission:${item.requestId}`
    case 'task-note':
      return `task-note:${item.note.taskId}`
  }
}

type Props = {
  item: ChatItem
  /** For task tools: every nested item of the task's subtree (see descendantsByTask). */
  descendants?: ChatItem[] | undefined
  panelId: string
}

function ChatItemViewImpl({ item, descendants, panelId }: Props) {
  const actions = useContext(ChatActionsContext)
  switch (item.type) {
    case 'user':
      return <UserBubble text={item.text} images={item.images} />
    case 'text':
      return <TextBlock text={item.text} streaming={!item.final} />
    case 'thinking':
      return <ThinkingBlock text={item.text} />
    case 'tool':
      return <ToolCard item={item} descendants={descendants} panelId={panelId} />
    case 'error':
      return (
        <ErrorCard
          message={item.message}
          {...(item.action === 'new-session' ? { action: { label: 'Nova sessão', onAction: actions.newSession } } : {})}
          {...(item.action === 'login' ? { action: { label: 'Entrar de novo', onAction: actions.login } } : {})}
        />
      )
    case 'task-note':
      return <TaskNoteLine note={item.note} />
    case 'permission':
      // Questions get their own card; one too malformed to show falls back to allow/deny.
      if (item.toolName === ASK_USER_QUESTION && parseQuestions(item.input)) return <QuestionCard item={item} panelId={panelId} />
      return <PermissionCard item={item} panelId={panelId} />
  }
}

/** The reducer keeps unchanged items by identity, so only the item being updated re-renders. */
export const ChatItemView = memo(
  ChatItemViewImpl,
  (prev, next) => prev.item === next.item && prev.panelId === next.panelId && sameItems(prev.descendants, next.descendants),
)
