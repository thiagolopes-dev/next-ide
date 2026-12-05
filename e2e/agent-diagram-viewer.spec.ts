import { expect, test } from '@playwright/test'
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { openAgent } from './helpers'

const MESSAGE = ['fluxo', '', '```mermaid', 'flowchart LR', '  A[Início] -->|passo| B[Meio]', '  B --> C[Fim]', '```'].join('\n')

test('diagrama ampliado cobre a janela, dá zoom e baixa PNG e HTML', async () => {
  const saveDir = mkdtempSync(join(tmpdir(), 'next-ide-e2e-save-'))
  const { app, page } = await openAgent({ env: { NEXT_IDE_E2E_SAVE_DIR: saveDir } })
  const input = page.getByRole('textbox', { name: 'Mensagem para o Claude' })
  await input.fill(MESSAGE)
  await input.press('Enter')
  const card = page.getByTestId('assistant-text').last().getByTestId('mermaid-card')
  await expect(card.locator('svg')).toBeVisible({ timeout: 15_000 })

  await card.getByRole('button', { name: 'Ampliar' }).click()
  const viewer = page.getByRole('dialog', { name: 'Fluxograma ampliado' })
  await expect(viewer).toBeVisible()
  // Portaled over the whole window, not just the agent panel.
  const win = page.viewportSize() ?? (await page.evaluate(() => ({ width: window.innerWidth, height: window.innerHeight })))
  const box = (await viewer.boundingBox())!
  expect(box.width).toBeGreaterThanOrEqual(win.width - 1)
  expect(box.height).toBeGreaterThanOrEqual(win.height - 1)
  // A small diagram is blown up to fill the screen (fit), and + zooms further.
  const zoom = viewer.getByTestId('diagram-zoom')
  const fitted = Number((await zoom.textContent())!.replace('%', ''))
  expect(fitted).toBeGreaterThan(100)
  await viewer.getByRole('button', { name: 'Aumentar zoom' }).click()
  await expect(zoom).not.toHaveText(`${fitted}%`)
  await page.keyboard.press('0')
  await expect(zoom).toHaveText(`${fitted}%`)

  await viewer.getByRole('button', { name: 'Baixar PNG' }).click()
  await expect(viewer.getByTestId('diagram-notice')).toContainText('Salvo em')
  await viewer.getByRole('button', { name: 'Baixar HTML' }).click()
  await expect.poll(() => readdirSync(saveDir).sort().map((f) => f.split('.').pop())).toEqual(['html', 'png'])

  const files = readdirSync(saveDir)
  const png = readFileSync(join(saveDir, files.find((f) => f.endsWith('.png'))!))
  expect(png.subarray(1, 4).toString()).toBe('PNG')
  expect(png.length).toBeGreaterThan(2000)
  const html = readFileSync(join(saveDir, files.find((f) => f.endsWith('.html'))!), 'utf8')
  expect(html).toContain('<svg')
  expect(html).toContain('Início')

  await page.keyboard.press('Escape')
  await expect(viewer).toHaveCount(0)

  // The card header has the same downloads.
  await card.getByRole('button', { name: 'Baixar' }).click()
  await page.getByRole('menuitem', { name: /PNG/ }).click()
  await expect(card.getByTestId('diagram-notice')).toContainText('Salvo em')
  await app.close()
})
