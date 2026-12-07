import { expect, test } from '@playwright/test'
import { openAgent } from './helpers'

test('login expirado: "Entrar de novo" reconecta e reenvia o prompt', async () => {
  const { app, page } = await openAgent()
  const input = page.getByRole('textbox', { name: 'Mensagem para o Claude' })

  await input.fill('login expirado')
  await input.press('Enter')
  const alert = page.getByRole('alert').filter({ hasText: 'Failed to authenticate' })
  await expect(alert).toBeVisible()

  await alert.getByRole('button', { name: 'Entrar de novo' }).click()
  await expect(page.getByTestId('chat-view')).toContainText('Você disse: login expirado')
  await expect(page.getByTestId('composer-notice')).toHaveCount(0)
  await app.close()
})
