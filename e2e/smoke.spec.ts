import { expect, test } from '@playwright/test'

test('auth screen renders and legal routes work', async ({ page }) => {
  await page.goto('/')

  await expect(page.getByRole('heading', { name: 'DAILYGAME' })).toBeVisible()
  await expect(page.getByLabel('Email')).toBeVisible()
  await expect(page.getByLabel('Password')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible()

  await page.getByRole('link', { name: 'Terms' }).first().click()
  await expect(page).toHaveURL(/#terms$/)
})

test('reset request is reachable without an account', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Forgot password?' }).click()
  await expect(page.getByRole('button', { name: 'Send reset link' })).toBeVisible()
  await expect(page.getByLabel('Password')).toHaveCount(0)
})
