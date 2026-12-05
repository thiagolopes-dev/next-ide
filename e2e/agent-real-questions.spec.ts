import { expect, test } from '@playwright/test'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { launch } from './helpers'

test.skip(process.env.NEXT_IDE_REAL_AGENT !== '1', 'set NEXT_IDE_REAL_AGENT=1 to run against the real Claude')

const ASK = (n: number) =>
  `Teste ${n}: use a ferramenta AskUserQuestion agora para me perguntar qual cor eu prefiro, com as opções Vermelho e Azul. Depois de eu responder, responda só com o nome da cor escolhida.`

test('Claude real: AskUserQuestion vira card no modo padrão e no bypass, e a resposta chega ao modelo', async () => {
  test.setTimeout(240_000)
  const folder = mkdtempSync(join(tmpdir(), 'proj-real-q-'))
  const name = basename(folder)
  const { app, page } = await launch({ env: { NEXT_IDE_E2E_PICK_FOLDER: folder, NEXT_IDE_FAKE_AGENT: '0' } })
  await page.getByRole('button', { name: 'Novo workspace' }).click()
  await page.getByPlaceholder('Nome do workspace').fill('ws')
  await page.getByPlaceholder('Nome do workspace').press('Enter')
  await page.getByRole('button', { name: 'Adicionar pasta em ws' }).click()
  await page.getByRole('button', { name: `Abrir Claude em ${name}` }).click()
  const input = page.getByRole('textbox', { name: 'Mensagem para o Claude' })
  const card = page.getByTestId('question-card')

  await input.fill(ASK(1))
  await input.press('Enter')
  await card.getByRole('radio', { name: /Azul/ }).click({ timeout: 90_000 })
  await expect(page.getByTestId('question-summary').last()).toContainText('Você respondeu', { timeout: 30_000 })
  await expect(page.getByTestId('question-summary').last()).toContainText('Azul')
  await expect(page.getByTestId('assistant-text').last()).toContainText(/azul/i, { timeout: 90_000 })

  await input.fill('/mode bypass')
  await input.press('Enter')
  await expect(page.getByTestId('mode-indicator')).toContainText('bypass permissions on')
  await input.fill(ASK(2))
  await input.press('Enter')
  await card.getByRole('radio', { name: /Vermelho/ }).click({ timeout: 90_000 })
  await expect(page.getByTestId('assistant-text').last()).toContainText(/vermelho/i, { timeout: 90_000 })
  await app.close()
})
