import { expect, test } from '@playwright/test'
import { openAgent } from './helpers'

test('sugestão do próximo prompt: Tab preenche, Enter com input vazio envia', async () => {
  const { app, page } = await openAgent()
  const input = page.getByRole('textbox', { name: 'Mensagem para o Claude' })
  const bubbles = page.getByTestId('user-bubble')

  // The fake agent (like the SDK) skips the first turn's suggestion.
  await input.fill('primeiro')
  await input.press('Enter')
  await expect(bubbles).toHaveCount(1)
  await input.fill('segundo')
  await input.press('Enter')
  await expect(bubbles).toHaveCount(2)
  await expect(input).toHaveAttribute('placeholder', /continua de onde parou/)

  await input.press('Tab')
  await expect(input).toHaveValue('continua de onde parou')
  await input.fill('')

  await input.press('Enter')
  await expect(bubbles).toHaveCount(3)
  await expect(bubbles.nth(2)).toContainText('continua de onde parou')
  await expect(input).toHaveValue('')

  await app.close()
})
