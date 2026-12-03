# Notes

How to run and test it: [README.md](README.md).

All six interactions in the brief and all four rules are built. The service holds the rules. The
screen shows what the service says and explains, at every step, why the client can or cannot submit.

## Key decisions, and what each one costs

| Decision | Why | Cost |
|---|---|---|
| **The server owns the rules.** Status, readiness, duplicates and the submit check are computed in `server/`. The web app renders `GET /api/accounts` and never computes a status. | "Even if the client finds a way around the screen." One implementation of the 3-month rule and one clock, not two. | The screen waits for the server after every change. |
| **One function answers "ready?"** `Readiness.of` is called by the read and by the submit. | The Submit button and the server's check cannot disagree. | None that I found. |
| **Status is computed on every request, never stored.** "Today" is the United Kingdom date, from an injected clock. | A statement becomes Outdated because time passes, and no event marks that moment. The boundary day is testable. | A page left open over midnight can show an old status. The submit still checks with today's date and answers 422 with the blocking providers. |
| **A submit locks the set.** After it, the server answers 409 to every change and to a second submit. | Nobody may change a set that was accepted. | Nobody can reopen a set yet. A submit that is sent again after a lost answer gets 409. The page then reads the accounts and shows the confirmation. |
| **No optimistic updates.** After every change, also a failed one, the page reads the accounts again. | The screen never shows a status that the server did not compute. A change that timed out in the browser but worked on the server still shows correctly. | One more request per change, and no instant feedback. |
| **A failure message says only what the page knows.** The screen shows the server's own sentence (a problem detail, RFC 9457). A refused request (400 to 499) gives "… was not …". No answer, or 500 and above, gives "We could not confirm that …". | The two sides cannot give different reasons. A request that timed out may have reached the server and worked. | The sentences for the client live in the server. A plain server error gets a vaguer sentence. |
| **In-memory storage behind two interfaces**, with `synchronized` service methods. | The brief does not ask for a database. A read must never see half of a change. | One client and one server process. A restart restores the seed data. |
| **Few libraries in the web app:** TanStack Query for server state, Zod to check every answer, the browser's own `<dialog>`, plain CSS modules. | The client owns little state here, and all of the code can be read. | The Zod schemas repeat the Java records by hand. Focus after a row disappears is handled by hand. |
| **Java 21, not Kotlin.** | The brief allows both, and Java is the one I know well. | Not your back-end language. |

## Assumptions where the brief is silent

- **A statement is old by its own date**, the one that the client enters. A statement dated D counts
  up to and including D plus 3 calendar months.
- **An old statement is accepted** and shown as Outdated, with the reason. A date in the future, or
  before 1900, is rejected (400). A submit with no providers is rejected too.
- **"Ready" counts the Uploaded providers.** The mock-up says "3 of 4 ready" above two Uploaded rows.
  I followed the written rules, so the same data shows "2 of 4 ready".
- **Search runs in the browser**, over the known providers that the client has not added. The server
  knows 20.

## Tests

74 server tests (JUnit, MockMvc): the rules without Spring, including the boundary day and
month-ends, and every endpoint through HTTP, including requests that the screen never sends. 84 web
tests (Vitest, Testing Library, MSW as a fake network). 1 Playwright test of the whole flow in
Chromium, against the real server.

Not proven: jsdom has no real `<dialog>`, so only the Playwright test covers Escape and the return
of focus. Accessibility was checked with the keyboard and with roles and names in tests, not with a
screen reader.

## Left out on purpose

A real file upload (the brief says a file name and a date). Sign-in, CSRF protection and rate
limiting. More than one client. A database. A confirm step for Remove. CI.

## With more time

1. A way for an adviser to reopen a submitted set, and a stored copy of what was submitted.
2. Postgres with Flyway. A transaction then replaces `synchronized`.
3. An OpenAPI description of the API with generated TypeScript types, so that the fake network in
   the web tests cannot drift from the real server.
4. Real uploads: multipart, a size limit, a virus scan, object storage.
5. An accessibility pass with VoiceOver and NVDA, and a check in Safari itself.

## How I used AI

React is new to me. My front-end experience is Angular. That shaped the first decision: the rules
live in Java, and the React side renders and sends changes.

I used Claude Code, an AI coding agent, for the whole task. `CLAUDE.md` is the context that it
worked from. The agent proposed a plan, and I approved it before any code. It wrote each test before
the code and ran it to see it fail. A commit holds a test together with its code, so the history
does not show that step. I stopped after the server and questioned two choices: a service class
without an interface, and `synchronized`. Both stayed. There is one implementation, and
`synchronized` does the job that a database transaction would do. Separate AI reviewers, which had
not seen the building session, then reviewed the code. Everything that they rated medium or higher
was fixed.

Where the AI was wrong, and what caught it:

- A fix for "Escape while providers are being added" passed its jsdom test. In Chrome the dialog
  still closed, and the failure was lost. Only the real browser showed it.
- Each half was correct alone. The review that compared the two found a date that the server
  accepted and the web app could not read back.
- The screen was built in Chrome only. I then drove it in Firefox and WebKit, with scripts that are
  not part of this repository. They showed three differences. Two are fixed, each with a test
  (`NoStoreApiTest`, and the `AbortError` test in `accounts.test.ts`). The third is the browser's
  own behaviour, seen in Playwright's WebKit build: a mouse click does not give a button the
  keyboard focus, so the focus does not return to "Add providers" after the dialog closes.
- The first version recorded a submit but still accepted changes after it, and I listed that as a
  known limit. A last review, which marked the work as your reviewer might, rated it the main
  defect. It is fixed (`SubmissionApiTest`).
