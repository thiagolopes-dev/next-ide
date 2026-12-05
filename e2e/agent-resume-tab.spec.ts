import { expect, test } from '@playwright/test'
import { openAgent } from './helpers'

test('/resume com conversa em andamento abre a sessão numa aba nova; escolher de novo só foca', async () => {
  const { app, page } = await openAgent()
  const panels = page.getByTestId('agent-panel')
  const input = page.getByRole('textbox', { name: 'Mensagem para o Claude' })
  const pick = async (panel: number) => {
    await panels.nth(panel).getByRole('button', { name: 'Histórico de conversas' }).click()
    await page.getByRole('dialog', { name: 'Retomar sessão' }).getByTestId('resume-row').filter({ hasText: 'Sessão antiga de teste' }).getByRole('button').first().click()
  }

  await input.fill('oi')
  await input.press('Enter')
  await expect(page.getByTestId('chat-view')).toContainText('Você disse: oi')

  await pick(0)
  await expect(page.getByTestId('panel-tab')).toHaveCount(2)
  await expect(panels.nth(0).getByTestId('chat-view')).toContainText('Você disse: oi')
  await expect(panels.nth(1).getByTestId('chat-view')).toContainText('resposta antiga')

  // Already open in the other tab: focus it, no second tab on the same transcript.
  await page.getByTestId('panel-tab').first().click()
  await expect(panels.nth(0)).toBeVisible()
  await pick(0)
  await expect(page.getByTestId('panel-tab')).toHaveCount(2)
  await expect(panels.nth(1)).toBeVisible()
  await app.close()
})

test('/resume num chat vazio retoma no próprio painel', async () => {
  const { app, page } = await openAgent()
  await page.getByRole('button', { name: 'Histórico de conversas' }).click()
  await page.getByRole('dialog', { name: 'Retomar sessão' }).getByTestId('resume-row').getByRole('button').first().click()
  await expect(page.getByTestId('chat-view')).toContainText('resposta antiga')
  await expect(page.getByTestId('panel-tab')).toHaveCount(1)
  await app.close()
})
