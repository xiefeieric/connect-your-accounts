# Connect your accounts: project context

Context for the coding agent (Claude Code) that works in this repository.

## What this is

A take-home task. A new client must give us a recent statement from every provider they hold
money with. `web/` is the screen where they do that. `server/` is the service behind it.

## Commands

| Task | Command |
|---|---|
| Run the server (port 8080) | `cd server && ./gradlew bootRun` |
| Test the server | `cd server && ./gradlew test` |
| Run the web app (port 5173, forwards `/api` to 8080) | `cd web && npm install && npm run dev` |
| Test the web app | `cd web && npm test` |
| Test the whole flow in a browser (starts both, ports 8080 and 5173 must be free; one time before it: `npx playwright install chromium`) | `cd web && npm run e2e` |

## Domain rules

Use the brief's words everywhere: Missing, Uploaded, Outdated, known providers, the client's accounts.

- A provider the client has added is in one of three states:
  - **Missing**: no statement.
  - **Uploaded**: a statement that is at most 3 months old.
  - **Outdated**: a statement that is more than 3 months old.
- A statement dated D counts up to and including D plus 3 calendar months.
- "Today" is the date in the United Kingdom, wherever the server runs (`BusinessDate`).
- A statement dated in the future, or before 1900, is rejected.
- The client can submit only when there is at least one provider and every provider is Uploaded.
- A submit locks the set: after it, the server answers 409 to every change and to a second submit.
- A provider the client has added is not offered again when they add more.

## Architecture rules

- **The server owns the rules.** The web app never computes a status or readiness. It renders what
  `GET /api/accounts` returns.
- `domain/` holds records and pure functions. No Spring imports, no mutation, no clock: "today" is
  passed in.
- Dependencies point inward. `web` and `infrastructure` may use `application` and `domain`.
  `application` may use `domain`. `domain` uses nothing else. `infrastructure` implements the
  interfaces that `application` declares.
- The read (`GET /api/accounts`) and the submit (`POST /api/submission`) call the same readiness
  function.
- Web app: server state lives in TanStack Query, view state in `useState`, and derived values are
  computed during render. No copy of server state in `useState`.

## Working rules

- Tests first for domain and API behaviour. Watch the test fail before writing the code.
- Dates from which a status is computed are relative to the clock: the server's seed data, and the
  dates that the end-to-end test enters. Never hard-code a "recent" date there. The fixtures of the
  web unit tests are different: they are the server's answer, status included, so their dates are
  fixed.
- Spring Boot 4.2, Vite 8, Vitest 5 and MSW 3 are recent. Check current documentation before using
  their APIs.
- Conventional commit messages (`feat:`, `fix:`, `test:`, `docs:`, `chore:`).
