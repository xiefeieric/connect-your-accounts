# Connect your accounts

The onboarding screen where a new client uploads a recent statement for every provider they hold
money with, and the service behind it.

<img src="docs/demo.gif" width="720" alt="Recording of the screen, 33 seconds. Two of four providers are ready, and the page says why the client cannot submit. The client filters by status, uploads the statement that is Missing and replaces the one that is Outdated. The client then adds two providers in a dialog with a search, removes one, uploads a statement for the other, and submits.">

- `server/`: Java 21, Spring Boot 4.2
- `web/`: React 19, TypeScript, Vite

Decisions, assumptions and trade-offs are in [NOTES.md](NOTES.md).

## How it fits together

Two diagrams. Click a diagram to open it at full size.

**The server owns the rules.** The web app shows what the server answers and never computes a
status.

![Architecture diagram. In the web app, the screen calls the query hooks, and the query hooks call the API client. The API client sends HTTP requests to the controllers on the server. The controllers call one service. The service uses the clock, the rules for status and readiness, and the in-memory storage. One error handler turns exceptions into problem details.](docs/architecture.png)

**After every change, the page reads the accounts again.** That is also true for a change that the
server refused. The diagram shows the upload of one statement.

![Sequence diagram of one statement upload. The screen sends the change through the query hooks to the server. The server saves it or refuses it. In both cases the query hooks then read the accounts again, and the screen shows the status and readiness that the server computed.](docs/upload-sequence.png)

## Requirements

- JDK 21
- Node.js 24, version 24.15 or newer. I used 24.22, and `.nvmrc` names 24 for `nvm use`.
  `web/package.json` also allows Node.js 22 from 22.22.2 on, and 26 or newer: that is the range of
  jsdom, which the unit tests use. With another version `npm install` prints a warning and goes on.
  I have not tried one.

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

A submit locks the set. The page then shows the confirmation and no editing controls, and the
server answers 409 to every change and to a second submit. To try the screen again, restart the
server and reload the page.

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
