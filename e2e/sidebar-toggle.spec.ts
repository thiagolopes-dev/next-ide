import { expect, test } from '@playwright/test'
import { launch } from './helpers'

test('botão e ⌘B recolhem e reabrem a sidebar, estado sobrevive ao reabrir', async () => {
  const first = await launch()
  const { page } = first
  const sidebar = page.getByTestId('sidebar')
  const toggle = page.getByTestId('sidebar-toggle')
  await expect(sidebar).toBeVisible()

  await toggle.click()
  await expect(sidebar).toBeHidden()
  // Collapsed leaves the narrow icon rail (new chat + one icon per session), like Claude Desktop.
  const rail = page.getByTestId('sidebar-rail')
  await expect(rail).toBeVisible()
  await expect(page.getByTestId('sidebar-resizer')).toHaveCount(0)
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  // The dock takes the rest of the window, not a zero-width grid column.
  const railWidth = await rail.evaluate((el) => el.getBoundingClientRect().width)
  expect(railWidth).toBeLessThan(80)
  const mainWidth = await page.locator('main').evaluate((el) => el.getBoundingClientRect().width)
  const windowWidth = await page.evaluate(() => window.innerWidth)
  expect(mainWidth).toBeGreaterThan(windowWidth - railWidth - 2)
  // …nor grow past the bottom under the title strip (a 36px overflow used to add a page scrollbar).
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBeLessThanOrEqual(0)

  await page.keyboard.press('Meta+b')
  await expect(sidebar).toBeVisible()
  await page.keyboard.press('Meta+b')
  await expect(sidebar).toBeHidden()
  await first.app.close()

  const second = await launch({ userData: first.userData })
  await expect(second.page.getByTestId('sidebar')).toBeHidden()
  await expect(second.page.getByTestId('sidebar-rail')).toBeVisible()
  await second.page.getByTestId('sidebar-toggle').click()
  await expect(second.page.getByTestId('sidebar')).toBeVisible()
  await second.app.close()
})
