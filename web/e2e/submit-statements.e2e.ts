import { expect, test, type Locator, type Page } from '@playwright/test'

const DAY_MS = 24 * 60 * 60 * 1000

/** A date in `YYYY-MM-DD` form, counted from today. Never a fixed date: "recent" moves on. */
function daysFromToday(days: number): string {
  return new Date(Date.now() + days * DAY_MS).toISOString().slice(0, 10)
}

function row(page: Page, providerName: string): Locator {
  return page.getByRole('listitem', { name: providerName })
}

async function uploadStatement(
  page: Page,
  providerName: string,
  fileName: string,
  statementDate: string,
): Promise<void> {
  const form = row(page, providerName)
  await form.getByLabel('File name').fill(fileName)
  await form.getByLabel('Statement date').fill(statementDate)
  await form.getByRole('button', { name: 'Upload', exact: true }).click()
}

// The server starts with Barclays (Uploaded), HSBC (Missing), Vanguard (Outdated) and
// Fidelity (Uploaded).
test('a client completes the set of statements and submits it', async ({ page }) => {
  const notice = page.getByRole('status')
  const submit = page.getByRole('button', { name: 'Submit statements' })
  const addProviders = page.getByRole('button', { name: 'Add providers', exact: true })
  const dialog = page.getByRole('dialog', { name: 'Add providers' })

  await test.step('the page shows what is ready and why the client cannot submit', async () => {
    await page.goto('/')

    await expect(page.getByText('2 of 4 ready')).toBeVisible()
    await expect(submit).toBeDisabled()
    await expect(page.getByText('HSBC is Missing')).toBeVisible()
    await expect(page.getByText('Vanguard is Outdated')).toBeVisible()
  })

  await test.step('the server rejects a statement that is dated in the future', async () => {
    await page.getByRole('button', { name: 'Upload statement for HSBC' }).click()
    await uploadStatement(page, 'HSBC', 'hsbc_statement.pdf', daysFromToday(7))

    await expect(row(page, 'HSBC').getByRole('alert')).toHaveText(
      'The statement was not uploaded. The statement date cannot be in the future.',
    )
    await expect(page.getByText('2 of 4 ready')).toBeVisible()
  })

  await test.step('a recent statement makes HSBC Uploaded', async () => {
    await uploadStatement(page, 'HSBC', 'hsbc_statement.pdf', daysFromToday(-7))

    await expect(notice).toHaveText('Statement uploaded for HSBC.')
    await expect(page.getByText('3 of 4 ready')).toBeVisible()
    await expect(row(page, 'HSBC').getByText('Uploaded', { exact: true })).toBeVisible()
    // The form has closed. Focus is back on the button that opened it.
    await expect(page.getByRole('button', { name: 'Replace statement for HSBC' })).toBeFocused()
  })

  await test.step('the client adds a provider in the dialog', async () => {
    await addProviders.click()
    await dialog.getByLabel('Search providers').fill('mon')
    await dialog.getByRole('checkbox', { name: 'Monzo' }).check()
    await dialog.getByRole('button', { name: 'Add 1 provider' }).click()

    await expect(dialog).toBeHidden()
    await expect(notice).toHaveText('Monzo added.')
    await expect(page.getByText('3 of 5 ready')).toBeVisible()
    await expect(submit).toBeDisabled()
    // The browser returns the focus to the button that opened the dialog.
    await expect(addProviders).toBeFocused()
  })

  await test.step('the dialog does not offer that provider again, and Escape closes it', async () => {
    await addProviders.click()
    await expect(dialog.getByRole('checkbox', { name: 'Aviva' })).toBeVisible()
    await expect(dialog.getByRole('checkbox', { name: 'Monzo' })).toHaveCount(0)

    await page.keyboard.press('Escape')

    await expect(dialog).toBeHidden()
    await expect(addProviders).toBeFocused()
  })

  await test.step('the client removes the provider again', async () => {
    await page.getByRole('button', { name: 'Remove Monzo' }).click()

    await expect(row(page, 'Monzo')).toHaveCount(0)
    await expect(page.getByText('3 of 4 ready')).toBeVisible()
    // The row has gone with its buttons. Focus is on the sentence that says so.
    await expect(notice).toHaveText('Monzo removed.')
    await expect(notice).toBeFocused()
  })

  await test.step('a new statement replaces the Outdated one, under the Outdated filter', async () => {
    await page.getByRole('radio', { name: /^Outdated/ }).check()
    await expect(row(page, 'HSBC')).toHaveCount(0)
    await page.getByRole('button', { name: 'Replace statement for Vanguard' }).click()
    await uploadStatement(page, 'Vanguard', 'vanguard_statement.pdf', daysFromToday(-1))

    // Vanguard is Uploaded now, so its row has left the filtered list with every control in it.
    await expect(page.getByText('No providers are Outdated.')).toBeVisible()
    await expect(notice).toHaveText('Statement uploaded for Vanguard.')
    await expect(notice).toBeFocused()
  })

  await test.step('every provider is ready, so the client can submit', async () => {
    await page.getByRole('radio', { name: /^All/ }).check()

    await expect(page.getByText('4 of 4 ready')).toBeVisible()
    await expect(row(page, 'Vanguard').getByText('Uploaded', { exact: true })).toBeVisible()
    await expect(submit).toBeEnabled()
  })

  await test.step('the client submits and sees the confirmation', async () => {
    await submit.click()

    const confirmation = page.getByRole('heading', { name: 'Statements submitted' })
    await expect(confirmation).toBeVisible()
    await expect(confirmation).toBeFocused()
    await expect(submit).toHaveCount(0)
    await expect(addProviders).toHaveCount(0)
    await expect(
      page.getByRole('button', { name: /^(Remove|Replace statement for) / }),
    ).toHaveCount(0)
  })

  await test.step('the server remembers the submit when the page loads again', async () => {
    await page.reload()

    await expect(page.getByRole('heading', { name: 'Statements submitted' })).toBeVisible()
    await expect(page.getByText('4 of 4 ready')).toBeVisible()
    await expect(submit).toHaveCount(0)
  })
})
