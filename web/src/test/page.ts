import { screen, within } from '@testing-library/react'

const PROVIDER_LIST = 'Your providers'

/** The row of one provider in the list. Fails if the provider is not shown. */
export function row(providerName: string): HTMLElement {
  return screen.getByRole('listitem', { name: providerName })
}

/** The names of the providers in the list, in the order shown. Empty when no row is shown. */
export function shownProviders(): (string | null)[] {
  const list = screen.queryByRole('list', { name: PROVIDER_LIST })
  if (list === null) {
    return []
  }
  return within(list)
    .getAllByRole('heading')
    .map((heading) => heading.textContent)
}

/** Waits until the first answer from the server is on the screen. */
export async function pageHasLoaded(): Promise<void> {
  await screen.findByRole('list', { name: PROVIDER_LIST })
}

/** The line that says how the last change ended, for example "Statement uploaded for HSBC." */
export function notice(): HTMLElement {
  return screen.getByRole('status')
}

export function submitButton(): HTMLElement {
  return screen.getByRole('button', { name: 'Submit statements' })
}
