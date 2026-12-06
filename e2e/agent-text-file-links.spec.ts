import { expect, test } from '@playwright/test'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openAgent } from './helpers'

test('caminhos de arquivo no texto da resposta abrem o arquivo; o resto fica texto', async () => {
  const { app, page, folder } = await openAgent()
  mkdirSync(join(folder, 'src'))
  writeFileSync(join(folder, 'src', 'app.ts'), Array.from({ length: 20 }, (_, i) => `export const v${i + 1} = ${i + 1}`).join('\n'))

  const input = page.getByRole('textbox', { name: 'Mensagem para o Claude' })
  // The fake agent echoes the prompt, so the reply carries these references back.
  await input.fill('veja `src/app.ts:3`, `useState`, `src/nao-existe.ts` e [o arquivo](src/app.ts#L5) ou [site](https://example.com)')
  await input.press('Enter')
  const reply = page.getByTestId('assistant-text').last()
  await expect(reply).toContainText('Você disse')

  const links = reply.getByTestId('text-file-link')
  await expect(links).toHaveCount(2)
  await expect(reply.locator('code', { hasText: 'useState' })).toBeVisible()
  await expect(reply.getByRole('link', { name: 'site' })).toHaveAttribute('href', 'https://example.com')

  await links.first().click()
  await expect(page.getByTestId('panel-tab').filter({ hasText: 'app.ts' })).toBeVisible()
  await app.close()
})

test('URL entre crases abre no navegador; caminho do Mac fora do projeto vira link do Finder', async () => {
  const { app, page } = await openAgent()
  const outside = mkdtempSync(join(tmpdir(), 'fora do projeto-'))
  writeFileSync(join(outside, 'relatório.txt'), 'x')
  const input = page.getByRole('textbox', { name: 'Mensagem para o Claude' })
  await input.fill(`link \`https://vm-claudecode.tailc7b575.ts.net\`, arquivo \`${join(outside, 'relatório.txt')}\`, pasta \`${outside}\` e \`/nao/existe.txt\``)
  await input.press('Enter')
  const reply = page.getByTestId('assistant-text').last()
  await expect(reply).toContainText('Você disse')
  await expect(reply.getByTestId('text-url-link')).toHaveAttribute('href', 'https://vm-claudecode.tailc7b575.ts.net')
  await expect(reply.getByTestId('text-finder-link')).toHaveCount(2)
  await expect(reply.locator('code', { hasText: '/nao/existe.txt' })).toBeVisible()
  await app.close()
})
