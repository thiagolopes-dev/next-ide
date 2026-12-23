import { expect, test } from '@playwright/test'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openAgent } from './helpers'

test('Claude atualizado: o chat antigo avisa e reinicia mantendo a conversa', async () => {
  const versionFile = join(mkdtempSync(join(tmpdir(), 'next-ide-e2e-cli-')), 'version')
  writeFileSync(versionFile, '2.1.352')
  const { app, page } = await openAgent({ env: { NEXT_IDE_E2E_CLI_VERSION_FILE: versionFile } })
  const input = page.getByRole('textbox', { name: 'Mensagem para o Claude' })
  const bar = page.getByTestId('cli-update-bar')

  await input.fill('oi')
  await input.press('Enter')
  await expect(page.getByTestId('chat-view')).toContainText('Você disse: oi')
  await input.fill('/model ')
  await expect(page.getByRole('option', { name: /Fake Opus/ })).toBeVisible()
  await expect(bar).toHaveCount(0)

  // The CLI updates itself on disk; coming back to the window is when the app looks again.
  writeFileSync(versionFile, '2.1.357')
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(bar).toContainText('2.1.357')
  await expect(bar).toContainText('2.1.352')

  await bar.getByRole('button', { name: 'Reiniciar chat' }).click()
  await expect(bar).toHaveCount(0)
  // The fake transcript stands in for the conversation read back from disk.
  await expect(page.getByTestId('chat-view')).toContainText('segunda resposta')

  // The model menu must come from the new process, not from the list cached before the restart.
  await input.fill('/model ')
  await expect(page.getByRole('option', { name: /Fake Novo/ })).toBeVisible()

  await input.fill('continua')
  await input.press('Enter')
  await expect(page.getByTestId('chat-view')).toContainText('Você disse: continua')
  await expect(bar).toHaveCount(0)
  await app.close()
})
