# Connect your accounts

The onboarding screen where a new client uploads a recent statement for every provider they hold
money with, and the service behind it.

- `server/`: Java 21, Spring Boot 4.2
- `web/`: React 19, TypeScript, Vite

Decisions, assumptions and trade-offs are in [NOTES.md](NOTES.md).

## Requirements

- JDK 21
- Node.js 24 (24.15 or newer). I used 24.22. The test tools also accept Node.js 22 from 22.22.2 on,
  and 26 or newer. They do not accept 23, 25 or an earlier 22.

## Run

Start the server, then the web app, in two terminals:

```sh
cd server
./gradlew bootRun
```

```sh
cd web
npm install
npm run dev
```

Open http://localhost:5173. The web app forwards `/api` to the server on port 8080.

The server keeps its data in memory. A restart puts the seed data back.

After you submit, the page shows the confirmation and no editing controls. To try the screen again,
restart the server and reload the page.

## Test

```sh
cd server
./gradlew test
```

The server test run also writes a coverage report to
`server/build/reports/jacoco/test/html/index.html`.

```sh
cd web
npm test
```

The end-to-end test runs the whole flow in a real browser (Chromium), against the real server and
the real web app:

```sh
cd web
npx playwright install chromium
npm run e2e
```

The first command downloads the browser and is needed one time only. The test builds the server's
jar, starts the server and the web app itself, and stops them when it ends. Ports 8080 and 5173 must
be free, so stop your own copies first. The test needs `java` 21 on the `PATH`.
