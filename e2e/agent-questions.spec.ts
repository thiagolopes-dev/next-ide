import { expect, test } from '@playwright/test'
import { openAgent } from './helpers'

test('perguntas do Claude viram card: clica numa opção, marca várias e digita "Outro"', async () => {
  const { app, page } = await openAgent()
  const input = page.getByRole('textbox', { name: 'Mensagem para o Claude' })
  await input.fill('me faça perguntas')
  await input.press('Enter')

  const card = page.getByTestId('question-card')
  await expect(card).toContainText('Qual banco de dados usar?')
  await expect(card).toContainText('1 de 2')
  await expect(page.getByTestId('permission-card')).toHaveCount(0)
  await card.getByRole('radio', { name: /SQLite/ }).hover()
  await expect(card).toContainText('DATABASE_URL=file:./dev.db')
  await card.getByRole('radio', { name: /SQLite/ }).click()

  // Second question: multi-select plus free text.
  await expect(card).toContainText('Quais extras incluir?')
  await expect(card.getByRole('button', { name: 'Enviar' })).toBeDisabled()
  await card.getByRole('checkbox', { name: /Testes/ }).click()
  await card.getByRole('checkbox', { name: /CI/ }).click()
  await card.getByTestId('question-other').fill('Storybook')
  await card.getByRole('button', { name: 'Enviar' }).click()

  await expect(card).toHaveCount(0)
  const summary = page.getByTestId('question-summary')
  await expect(summary).toContainText('Você respondeu')
  await expect(summary).toContainText('SQLite')
  await expect(summary).toContainText('Testes, CI, Storybook')
  await expect(page.getByTestId('assistant-text').last()).toContainText('Você disse: me faça perguntas')
  await app.close()
})

test('perguntas: teclado escolhe (1–4) e "Pular" devolve sem resposta', async () => {
  const { app, page } = await openAgent()
  const input = page.getByRole('textbox', { name: 'Mensagem para o Claude' })
  await input.fill('me faça perguntas')
  await input.press('Enter')

  const card = page.getByTestId('question-card')
  await expect(card).toContainText('Qual banco de dados usar?')
  await page.keyboard.press('1')
  await expect(card).toContainText('Quais extras incluir?')
  await card.getByRole('button', { name: 'Pular perguntas' }).click()

  await expect(card).toHaveCount(0)
  await expect(page.getByTestId('question-summary')).toContainText('Perguntas não respondidas')
  await app.close()
})
