import { defineConfig, devices } from '@playwright/test'

const WEB_APP = 'http://localhost:5173'
/** The server is ready when this read answers. */
const SERVER_READY = 'http://localhost:8080/api/accounts'

/**
 * The end-to-end test runs in a real browser against the real server and the real web app.
 *
 * Playwright starts both and stops them after the test. It does not use a server that is already
 * running (`reuseExistingServer: false`): the server keeps its data in memory, and the test must
 * start from the seed data.
 */
export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  // The test changes the server's data, so two tests must never run at the same time.
  workers: 1,
  fullyParallel: false,
  reporter: 'list',
  use: {
    baseURL: WEB_APP,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      name: 'server',
      // The built jar, started with `java`, and not `./gradlew bootRun`: Playwright can then stop
      // the server at once. Under Gradle the server lives on for some seconds, and the next run
      // would find port 8080 taken.
      command: './gradlew bootJar --quiet && java -jar build/libs/connect-accounts-server.jar',
      cwd: '../server',
      url: SERVER_READY,
      reuseExistingServer: false,
      // Long, for a first run: Gradle may have to download itself and the server's dependencies.
      timeout: 300_000,
    },
    {
      name: 'web',
      // `--strictPort`: fail when port 5173 is taken. Without it Vite would use another port.
      command: 'npm run dev -- --strictPort',
      url: WEB_APP,
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
})
