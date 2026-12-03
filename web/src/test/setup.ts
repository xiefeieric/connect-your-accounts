import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { resetServer, server } from './server'

// A request without a handler fails the test, so no test can reach a real server by accident.
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))

afterEach(() => {
  cleanup()
  resetServer()
})

afterAll(() => server.close())

// jsdom does not implement the <dialog> methods. These stand-ins do the two things the app relies
// on: the `open` state and the `close` event. They do not trap focus and they do not handle the
// Escape key, so these tests do not prove how the real dialog behaves. The end-to-end test in
// `e2e/` runs in a real browser: it checks the Escape key and the return of focus. No test checks
// the focus trap, which is the browser's own.
HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
  this.open = true
}
HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
  this.open = false
  this.dispatchEvent(new Event('close'))
}
