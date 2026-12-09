import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { PermissionItem, ToolItem } from '../../../agent/chatReducer'
import { answersFromResult, buildAnswers, hasAnswer, parseQuestions, type Question, type QuestionPick } from '../../../agent/questions'
import { CheckIcon, PencilIcon, QuestionIcon } from '../icons'

const EMPTY: QuestionPick = { labels: [], other: '' }

/** Small uppercase chip with the question's short header ("Banco", "Abordagem"). */
function HeaderChip({ text }: { text: string }) {
  if (!text) return null
  return (
    <span
      title={text}
      className="inline-block max-w-[12rem] shrink-0 truncate rounded-md bg-[#d97757]/15 px-1.5 py-[3px] text-[10px] leading-none font-semibold tracking-wider whitespace-nowrap text-[#eba184] uppercase"
    >
      {text}
    </span>
  )
}

function Progress({ total, current }: { total: number; current: number }) {
  if (total < 2) return null
  return (
    <div className="flex items-center gap-2 text-[11px] text-neutral-500" aria-label={`Pergunta ${current + 1} de ${total}`}>
      <div className="flex gap-1">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={`h-1.5 rounded-full transition-all ${i === current ? 'w-4 bg-[#d97757]' : i < current ? 'w-1.5 bg-[#d97757]/50' : 'w-1.5 bg-white/15'}`} />
        ))}
      </div>
      {current + 1} de {total}
    </div>
  )
}

/** AskUserQuestion waiting for the user: one question at a time, options as cards plus a free-text "Outro". */
export function QuestionCard({ item, panelId }: { item: PermissionItem; panelId: string }) {
  const questions = parseQuestions(item.input)
  if (!questions || item.decision) return null
  return <QuestionForm questions={questions} requestId={item.requestId} panelId={panelId} />
}

function QuestionForm({ questions, requestId, panelId }: { questions: Question[]; requestId: string; panelId: string }) {
  const [index, setIndex] = useState(0)
  const [picks, setPicks] = useState<QuestionPick[]>(() => questions.map(() => EMPTY))
  const [focused, setFocused] = useState<number | null>(null)
  const [sent, setSent] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)
  const otherRef = useRef<HTMLInputElement>(null)
  const q = questions[index]!
  const pick = picks[index]!
  const last = index === questions.length - 1

  // Like Claude Desktop, the question takes the keyboard: 1–4 pick, Enter goes on.
  useEffect(() => cardRef.current?.focus({ preventScroll: true }), [])

  const reply = (answers: Record<string, string> | null) => {
    if (sent) return
    setSent(true)
    void window.api.invoke('agent:answerQuestion', panelId, requestId, answers).catch((err) => {
      console.error('[next-ide] answer failed', err)
      setSent(false)
    })
  }

  const advance = (next: QuestionPick[]) => {
    if (!last) {
      setIndex(index + 1)
      setFocused(null)
      cardRef.current?.focus({ preventScroll: true })
    } else reply(buildAnswers(questions, next))
  }

  const update = (patch: Partial<QuestionPick>): QuestionPick[] => {
    const next = picks.map((p, i) => (i === index ? { ...p, ...patch } : p))
    setPicks(next)
    return next
  }

  const choose = (label: string) => {
    if (q.multiSelect) {
      update({ labels: pick.labels.includes(label) ? pick.labels.filter((l) => l !== label) : [...pick.labels, label] })
      return
    }
    // Single choice: an option replaces any typed answer and moves on.
    advance(update({ labels: [label], other: '' }))
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== cardRef.current || e.metaKey || e.ctrlKey || e.altKey) return
    const n = Number(e.key)
    if (n >= 1 && n <= q.options.length) {
      e.preventDefault()
      choose(q.options[n - 1]!.label)
    } else if (e.key === String(q.options.length + 1)) {
      e.preventDefault()
      otherRef.current?.focus()
    } else if (e.key === 'Enter' && hasAnswer(q, pick)) {
      e.preventDefault()
      advance(picks)
    }
  }

  const preview = focused !== null ? q.options[focused]?.preview : undefined
  const canGoOn = hasAnswer(q, pick)

  return (
    <div
      ref={cardRef}
      tabIndex={-1}
      role="group"
      aria-label={q.question}
      data-testid="question-card"
      onKeyDown={onKeyDown}
      className={`rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.045] to-white/[0.015] p-4 shadow-lg shadow-black/30 outline-none ${sent ? 'pointer-events-none opacity-60' : ''}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <QuestionIcon className="h-4 w-4 shrink-0 text-[#d97757]" />
          <span className="text-xs text-neutral-400">Claude tem {questions.length === 1 ? 'uma pergunta' : 'algumas perguntas'}</span>
          <HeaderChip text={q.header} />
        </div>
        <Progress total={questions.length} current={index} />
      </div>

      <div className="mt-3 text-[15px] leading-snug font-medium text-neutral-100">{q.question}</div>
      {q.multiSelect && <div className="mt-1 text-xs text-neutral-500">Escolha uma ou mais opções</div>}

      <div className="mt-3 space-y-2" role={q.multiSelect ? 'group' : 'radiogroup'}>
        {q.options.map((o, i) => {
          const on = pick.labels.includes(o.label)
          return (
            <button
              key={o.label}
              type="button"
              role={q.multiSelect ? 'checkbox' : 'radio'}
              aria-checked={on}
              data-testid="question-option"
              onClick={() => choose(o.label)}
              onMouseEnter={() => setFocused(i)}
              onFocus={() => setFocused(i)}
              className={`group flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition-colors outline-none focus-visible:ring-1 focus-visible:ring-[#d97757]/60 ${
                on ? 'border-[#d97757]/70 bg-[#d97757]/10' : 'border-white/10 bg-white/[0.02] hover:border-white/20 hover:bg-white/[0.05]'
              }`}
            >
              <span
                className={`mt-px flex h-6 w-6 shrink-0 items-center justify-center border text-xs font-medium transition-colors ${q.multiSelect ? 'rounded-md' : 'rounded-lg'} ${
                  on ? 'border-[#d97757] bg-[#d97757] text-white' : 'border-white/15 text-neutral-400 group-hover:border-white/30 group-hover:text-neutral-200'
                }`}
              >
                {on ? <CheckIcon className="h-3.5 w-3.5" /> : i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-neutral-100">{o.label}</span>
                {o.description && <span className="mt-0.5 block text-xs leading-relaxed text-neutral-400">{o.description}</span>}
              </span>
            </button>
          )
        })}

        <label
          className={`flex items-center gap-3 rounded-xl border border-dashed px-3.5 py-2.5 transition-colors focus-within:border-[#d97757]/60 focus-within:bg-white/[0.03] ${
            pick.other.trim() ? 'border-[#d97757]/50 bg-[#d97757]/5' : 'border-white/15 hover:border-white/25'
          }`}
        >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-white/15 text-neutral-400">
            <PencilIcon className="h-3.5 w-3.5" />
          </span>
          <input
            ref={otherRef}
            data-testid="question-other"
            value={pick.other}
            placeholder={q.multiSelect ? 'Outro (opcional)… digite e confirme' : 'Outra resposta… digite e tecle Enter'}
            onChange={(e) => update(q.multiSelect ? { other: e.target.value } : { other: e.target.value, labels: [] })}
            onFocus={() => setFocused(null)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing && hasAnswer(q, pick)) {
                e.preventDefault()
                advance(picks)
              } else if (e.key === 'Escape') {
                e.preventDefault()
                cardRef.current?.focus({ preventScroll: true })
              }
            }}
            className="min-w-0 flex-1 bg-transparent py-1 text-sm text-neutral-100 outline-none placeholder:text-neutral-500"
          />
        </label>
      </div>

      {preview && <pre className="mt-3 max-h-64 overflow-auto rounded-xl border border-white/10 bg-black/30 p-3 font-mono text-xs leading-relaxed text-neutral-300">{preview}</pre>}

      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs">
          {index > 0 && (
            <button type="button" className="text-neutral-400 hover:text-neutral-100" onClick={() => setIndex(index - 1)}>
              ← Voltar
            </button>
          )}
          <button type="button" className="text-neutral-500 hover:text-neutral-300" onClick={() => reply(null)}>
            Pular {questions.length === 1 ? 'pergunta' : 'perguntas'}
          </button>
        </div>
        <button
            type="button"
            disabled={!canGoOn}
            onClick={() => advance(picks)}
            className="rounded-lg bg-[#d97757] px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-[#e08566] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-neutral-500"
          >
            {last ? 'Enviar' : 'Próxima'}
          </button>
      </div>
    </div>
  )
}

/** The tool call once answered (or skipped): what the user chose, compact. Hidden while the question is open. */
export function QuestionSummary({ item }: { item: ToolItem }) {
  const questions = parseQuestions(item.input)
  if (!questions || item.output === undefined) return null
  const answers = item.isError ? {} : answersFromResult(questions, item.output)
  const answered = Object.keys(answers).length > 0
  return (
    <div data-testid="question-summary" className="rounded-2xl border border-white/10 bg-white/[0.02] px-4 py-3">
      <div className="mb-2 flex items-center gap-2 text-xs text-neutral-500">
        <QuestionIcon className="h-3.5 w-3.5" />
        {answered ? 'Você respondeu' : item.isError ? 'Perguntas não respondidas' : 'Perguntas'}
      </div>
      <div className="space-y-2.5">
        {questions.map((q) => (
          <div key={q.question} className="min-w-0">
            <div className="flex min-w-0 items-center gap-2 text-xs text-neutral-400">
              <HeaderChip text={q.header} />
              <span className="min-w-0 truncate" title={q.question}>{q.question}</span>
            </div>
            {answers[q.question] ? (
              <div className="mt-1 flex items-start gap-1.5 text-sm text-neutral-100">
                <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#d97757]" />
                <span>{answers[q.question]}</span>
              </div>
            ) : (
              <div className="mt-1 text-xs text-neutral-600 italic">sem resposta</div>
            )}
          </div>
        ))}
      </div>
      {!answered && !item.isError && item.output && <div className="mt-2 text-xs whitespace-pre-wrap text-neutral-500">{item.output}</div>}
    </div>
  )
}

