import { expect, test } from '@playwright/test'
import { openAgent } from './helpers'

// The fake agent echoes the prompt, so the reply carries this markdown back into the chat.
const MESSAGE = [
  'resposta',
  '',
  '| Agente | Hoje |',
  '| --- | --- |',
  '| `api-spring` | conhecimento da API |',
  '| `revisor` | somente leitura |',
  '',
  '```mermaid',
  'flowchart TD',
  '  T[Thiago] --> L[Líder: sessão principal]',
  '  L -->|1 repo| W[Líder trabalha direto]',
  '  L -->|API + UI| A[api-spring: agente fino]',
  '  W --> V[verificar.sh + hooks]',
  '  A --> V',
  '  V --> R[revisor: somente leitura]',
  '  R --> E[Entrega]',
  '  S1[skill papersystem-api] -.-> L',
  '```',
  '',
  '```ts',
  'const x = 1',
  '```',
].join('\n')

test('tabela, diagrama mermaid e código viram cards', async () => {
  const { app, page } = await openAgent()
  const input = page.getByRole('textbox', { name: 'Mensagem para o Claude' })
  await input.fill(MESSAGE)
  await input.press('Enter')

  const reply = page.getByTestId('assistant-text').last()
  await expect(reply.getByTestId('table-card')).toBeVisible()
  await expect(reply.getByTestId('table-card')).toContainText('somente leitura')

  const diagram = reply.getByTestId('mermaid-diagram')
  await expect(diagram.locator('svg')).toBeVisible({ timeout: 15_000 })
  await expect(diagram).toContainText('revisor: somente leitura')
  await expect(reply.getByTestId('mermaid-card')).toContainText('8 etapas')

  await expect(reply.getByTestId('code-card')).toContainText('const x = 1')

  if (process.env.NEXT_IDE_SHOT) await page.screenshot({ path: process.env.NEXT_IDE_SHOT, fullPage: true })
  await app.close()
})

test('diagrama inválido mostra o código e o erro', async () => {
  const { app, page } = await openAgent()
  const input = page.getByRole('textbox', { name: 'Mensagem para o Claude' })
  await input.fill('x\n\n```mermaid\nflowchart TD\n  A --> \n  ((( \n```')
  await input.press('Enter')
  await expect(page.getByTestId('mermaid-error')).toBeVisible({ timeout: 15_000 })
  await expect(page.getByTestId('mermaid-error')).toContainText('Não deu para desenhar')
  await app.close()
})

test('%%{init}%% do diagrama não troca o CSS do tema', async () => {
  const { app, page } = await openAgent()
  const input = page.getByRole('textbox', { name: 'Mensagem para o Claude' })
  const init = `%%{init: {"themeCSS": ".injected-marker { background: url(https://example.invalid/x.png) }", "theme": "forest"}}%%`
  await input.fill(`x\n\n\`\`\`mermaid\n${init}\nflowchart TD\n  A --> B\n\`\`\``)
  await input.press('Enter')
  const svg = page.getByTestId('mermaid-diagram').locator('svg')
  await expect(svg).toBeVisible({ timeout: 15_000 })
  const style = await svg.locator('style').first().textContent()
  expect(style).not.toContain('injected-marker')
  expect(style).not.toContain('example.invalid')
  // Base theme colours stay in place.
  expect(style).toContain('#a8834a')
  await app.close()
})
