/** AskUserQuestion: the model asks 1–4 multiple-choice questions; the UI collects one answer per question. */
export type QuestionOption = { label: string; description: string; preview?: string }
export type Question = { question: string; header: string; options: QuestionOption[]; multiSelect: boolean }
/** What the user picked for one question: option labels and/or free text ("Outro"). */
export type QuestionPick = { labels: string[]; other: string }

export const ASK_USER_QUESTION = 'AskUserQuestion'

const str = (v: unknown): string => (typeof v === 'string' ? v : '')

/** The questions in the tool's input, or null when it isn't shaped like AskUserQuestion's. */
export function parseQuestions(input: unknown): Question[] | null {
  const raw = (input as { questions?: unknown } | null)?.questions
  if (!Array.isArray(raw) || raw.length === 0) return null
  const out: Question[] = []
  for (const q of raw) {
    const rec = (q ?? {}) as Record<string, unknown>
    const question = str(rec.question).trim()
    if (!question || !Array.isArray(rec.options)) return null
    const options = rec.options
      .map((o) => (o ?? {}) as Record<string, unknown>)
      .filter((o) => str(o.label).trim())
      .map((o) => ({ label: str(o.label).trim(), description: str(o.description), ...(str(o.preview) ? { preview: str(o.preview) } : {}) }))
    out.push({ question, header: str(rec.header), options, multiSelect: rec.multiSelect === true })
  }
  return out
}

/** One answer string, as the CLI expects: picked labels (in option order) then the typed text, comma-separated. */
export function answerText(q: Question, pick: QuestionPick): string {
  const labels = q.options.map((o) => o.label).filter((l) => pick.labels.includes(l))
  const other = pick.other.trim()
  return [...labels, ...(other ? [other] : [])].join(', ')
}

export const hasAnswer = (q: Question, pick: QuestionPick | undefined): boolean => Boolean(pick && answerText(q, pick))

/** question text → answer, for every answered question. */
export function buildAnswers(questions: Question[], picks: (QuestionPick | undefined)[]): Record<string, string> {
  const answers: Record<string, string> = {}
  questions.forEach((q, i) => {
    const text = picks[i] ? answerText(q, picks[i]) : ''
    if (text) answers[q.question] = text
  })
  return answers
}

/**
 * The answers back out of the tool result the CLI writes
 * (`User has answered your questions: "Q1"="A1", "Q2"="A2". You can now continue…`), keyed by question.
 */
export function answersFromResult(questions: Question[], output: string | undefined): Record<string, string> {
  const answers: Record<string, string> = {}
  if (!output) return answers
  for (const q of questions) {
    const at = output.indexOf(`"${q.question}"="`)
    if (at < 0) continue
    const start = at + q.question.length + 4
    // The answer runs to the closing quote followed by a separator or the end of the list.
    const end = /"(?:, "|\.|$)/.exec(output.slice(start))
    answers[q.question] = end ? output.slice(start, start + end.index) : output.slice(start)
  }
  return answers
}
