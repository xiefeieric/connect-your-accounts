# Connect your accounts

The onboarding screen where a new client uploads a recent statement for every provider they hold
money with, and the service behind it.

- `server/`: Java 21, Spring Boot 4.2
- `web/`: React 19, TypeScript, Vite

Decisions, assumptions and trade-offs are in [NOTES.md](NOTES.md).

## Requirements

- JDK 21
- Node.js 22 or newer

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
