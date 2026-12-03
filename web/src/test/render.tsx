import { QueryClientProvider } from '@tanstack/react-query'
import { render, type RenderResult } from '@testing-library/react'
import type { ReactElement } from 'react'
import { createQueryClient } from '../queryClient'

/**
 * Renders with a new query client, so no test sees data that another test cached. A failed read
 * is not tried again, so a failure shows at once.
 */
export function renderWithQueryClient(ui: ReactElement): RenderResult {
  const queryClient = createQueryClient(0)
  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>)
}
