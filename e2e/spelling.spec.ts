import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from '@playwright/test'
import { openAgent } from './helpers'

// Real macOS spell checker through the Swift helper: skipped where it wasn't built.
const helper = join(__dirname, '..', 'resources', 'bin', 'next-ide-spell')

test('barra de ortografia sugere a correção e troca a palavra no clique', async () => {
  test.skip(!existsSync(helper), 'helper de ortografia não compilado (só macOS)')
  const { app, page } = await openAgent()
  const input = page.getByRole('textbox', { name: 'Mensagem para o Claude' })
  await input.pressSequentially('se nao estiver no nx-ui, trazer os parametros tambem ')

  const bar = page.getByTestId('spell-bar')
  await expect(bar.getByTestId('spell-issue')).toHaveCount(3)
  await expect(bar).not.toContainText('nx-ui')
  if (process.env.NEXT_IDE_E2E_SHOT) await page.screenshot({ path: process.env.NEXT_IDE_E2E_SHOT })

  await bar.getByRole('button', { name: 'não', exact: true }).click()
  await expect(input).toHaveValue('se não estiver no nx-ui, trazer os parametros tambem ')
  await expect(input).toBeFocused()

  await bar.getByRole('button', { name: 'Corrigir tudo' }).click()
  await expect(input).toHaveValue('se não estiver no nx-ui, trazer os parâmetros também ')
  await expect(bar).toHaveCount(0)
  await app.close()
})
