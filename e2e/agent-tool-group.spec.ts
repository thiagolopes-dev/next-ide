import { expect, test } from '@playwright/test'
import { openAgent } from './helpers'

test('ferramentas seguidas viram uma linha de resumo fechada', async () => {
  const { app, page } = await openAgent()
  const input = page.getByRole('textbox', { name: 'Mensagem para o Claude' })
  await input.fill('rodar vários comandos')
  await input.press('Enter')

  const summary = page.getByTestId('tool-group-summary')
  await expect(summary).toHaveText('Executou 3 comandos, leu 1 arquivo (1 falha)')
  const bash = page.getByTestId('bash-card')
  await expect(bash.first()).toBeHidden()

  await summary.click()
  await expect(bash).toHaveCount(3)
  await expect(bash.first()).toBeVisible()
  // Each call opens on its own; the output stays hidden until then.
  const failed = bash.filter({ hasText: 'cat nao-existe.txt' })
  await expect(failed.locator('pre')).toBeHidden()
  await failed.locator('summary').click()
  await expect(failed.locator('pre')).toBeVisible()
  await expect(failed.locator('pre')).toContainText('No such file or directory')

  if (process.env.NEXT_IDE_SHOT) await page.screenshot({ path: process.env.NEXT_IDE_SHOT })
  await app.close()
})
