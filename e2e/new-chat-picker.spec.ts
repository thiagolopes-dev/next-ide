import { expect, test } from '@playwright/test'
import { openAgent } from './helpers'

test('botão + do composer abre o seletor de projeto e cria uma nova conversa', async () => {
  const { app, page, name } = await openAgent()
  // New chats open as tabs (hidden ones leave the accessibility tree), so count the sessions list.
  const sessions = page.getByTestId('active-sessions').getByRole('button')
  await expect(sessions).toHaveCount(1)

  await page.getByTestId('new-chat-button').click()
  const picker = page.getByTestId('project-picker')
  await expect(picker).toBeVisible()
  // The project just opened is in Recentes and marked as the current one.
  await expect(picker.getByTestId('picker-project').filter({ hasText: name })).toContainText('✓')
  await picker.getByRole('textbox', { name: 'Pesquisar projetos' }).fill(name.slice(0, 8))
  await picker.getByRole('textbox', { name: 'Pesquisar projetos' }).press('Enter')
  await expect(picker).toBeHidden()
  await expect(sessions).toHaveCount(2)

  // "+ Nova conversa neste projeto" opens one more; Esc closes without opening.
  await page.getByTestId('new-chat-button').last().click()
  await page.getByTestId('picker-current').click()
  await expect(sessions).toHaveCount(3)
  await page.getByTestId('new-chat-button').last().click()
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('project-picker')).toBeHidden()
  await expect(sessions).toHaveCount(3)
  await app.close()
})

test('barra recolhida mostra a sessão com o projeto no tooltip e abre nova conversa', async () => {
  const { app, page, name } = await openAgent()
  await page.getByTestId('project-name').filter({ hasText: name }).hover()
  await expect(page.getByTestId('tooltip')).toContainText(name)

  await page.getByTestId('sidebar-toggle').click()
  const session = page.getByTestId('rail-session')
  await expect(session).toHaveCount(1)
  await session.hover()
  await expect(page.getByTestId('tooltip')).toContainText(name)

  await page.getByTestId('rail-new-chat').click()
  await page.getByTestId('picker-project').filter({ hasText: name }).click()
  await expect(page.getByTestId('rail-session')).toHaveCount(2)
  await app.close()
})
