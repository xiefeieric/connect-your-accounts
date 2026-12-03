# Notes

How to run and test it: [README.md](README.md).

## What is built

All six interactions in the brief (see the providers, add several with search, remove, upload or
replace a statement, filter by status, submit) and all four rules. The service holds the rules. The
screen shows what the service says and explains, at every step, why the client can or cannot submit.

## Key decisions, and what each one costs

| Decision | Why | Cost |
|---|---|---|
| **The server owns the rules.** Status, readiness, duplicates and the submit check are computed in `server/`. The web app renders `GET /api/accounts` and never computes a status. | "Even if the client finds a way around the screen." One implementation of the 3-month rule and one clock, not two. | The screen waits for the server after every change. |
| **One function answers "ready?"** `Readiness.of` is called by the read and by the submit. | The Submit button and the server's check cannot disagree. | None that I found. |
| **Status is computed on every request, never stored.** | A statement becomes Outdated because time passes. No event marks that moment. | A page left open over midnight can show an old status. The submit still checks with today's date, answers 422 with the blocking providers, and the page reads the list again. |
| **"Today" is the United Kingdom date**, from an injected clock (`BusinessDate`). | The boundary day is testable, and the answer does not depend on where the server runs. | A client abroad sees United Kingdom dates. |
| **No optimistic updates.** After every change, also a failed one, the page reads the accounts again. | The screen never shows a status that the server did not compute. A change that timed out in the browser but worked on the server still shows correctly. | One extra request per change, and no instant feedback. |
| **TanStack Query for server state, `useState` for view state, no store.** | The client owns very little state here: a filter, an open dialog, two form fields. | A library that the reader must know. |
| **Zod checks every answer at the API boundary.** | TypeScript types do not exist at run time. A wrong answer becomes one clear error. | The schemas repeat the Java records by hand. |
| **Errors are problem details (RFC 9457).** 400 for a bad request or a future date, 404, 409 for a provider that is already added, 422 with a `blocking` list for an incomplete submit. | The screen shows the server's sentence, so the two cannot differ. | The sentences for the client live in the server. |
| **A failure message says only what the page knows.** A refused request (status 400 to 499) gives "… was not …". No answer, or a status of 500 or above, gives "We could not confirm that …". | A request that timed out, or a gateway's 504, may have reached the server and worked. The read that follows shows what happened. | A vaguer sentence for a plain server error. |
| **In-memory storage behind two interfaces**, with `synchronized` service methods. | The brief does not ask for a database. A read must never see half of an add. | One client, one server process, and a restart restores the seed data. |
| **The browser's own `<dialog>`, plain CSS modules, no UI library.** | Focus trap, Escape and return of focus come from the browser. All the CSS can be read. | Focus after a row disappears is handled by hand. |
| **Java 21, not Kotlin.** | The brief allows both, and Java is the one I know well. | Not your back-end language. |

## Assumptions where the brief is silent

- **Which date makes a statement old:** the statement date that the client enters, not the time of
  the upload.
- **"More than 3 months old":** a statement dated D counts up to and including D plus 3 calendar
  months. Counting forward gives every statement one fixed last day, also at month-ends.
- **An old statement is accepted** and shown as Outdated with the reason. **A statement dated in the
  future is rejected** (400). So is a date before 1900: a date that the server stores must be one
  that the screen can read back.
- **A submit with no providers is rejected.** "Every provider has a current statement" is true for an
  empty list, but an empty submission is of no use.
- **"Ready" counts the Uploaded providers.** The mock-up says "3 of 4 ready" above two Uploaded rows.
  I followed the written rules, so the same data shows "2 of 4 ready".
- **Search:** the server knows 20 providers and returns those that the client has not added. The
  browser filters that list as the client types. **The status filter** is view state only.
- **After a submit** the server records the time, and the screen shows a confirmation without editing
  controls.

## Tests

| | |
|---|---|
| Server | 68 tests (JUnit, MockMvc). The two rules without Spring, including the boundary day and month-ends. Every endpoint through HTTP, including requests that the screen never sends. 99% line coverage. |
| Web | 79 tests (Vitest, Testing Library, MSW as a fake network). They read as a specification: `npm test -- --reporter=verbose`. |
| End to end | 1 Playwright test: the whole flow in Chromium against the real server, including where the keyboard focus goes. |

What the tests do not prove: the unit tests run in jsdom, which has no real `<dialog>`. Escape and
the return of focus are covered only by the end-to-end test, and no test checks the dialog's focus
trap, which is the browser's own. Web coverage is not measured.

## Left out on purpose

A real file upload (the brief says a file name and a date). Sign-in, CSRF protection and rate
limiting. More than one client. A database. Server-side search and paging. A confirm step or an undo
for Remove. CI and deployment.

## Known limits

- **The server does not lock the accounts after a submit.** It accepts a second submit, and it
  accepts changes after a submit. The screen hides the editing controls, but the API does not refuse.
  This is the first thing I would add: 409 after a submit, and a way for an adviser to reopen.
- A read that hangs after a successful submit keeps "Submitting…" on the screen for about 20 seconds
  (two attempts of 10 seconds each) before the confirmation shows.
- The provider list takes no input while a submit is in flight (`inert`). A failure message that
  arrives inside it in that moment may not be announced by a screen reader.
- Accessibility was checked with the keyboard and with roles and names in tests, not with a screen
  reader. Known gaps: the upload form has no accessible name, and a change of the filter is not
  announced.
- The web copy repeats two server facts: "3 months" and the 255-character limit of a file name.
- In WebKit (Safari's engine), after a mouse click on "Add providers" the focus does not return to
  that button when the dialog closes: that engine does not give a button the focus on a click. With
  the keyboard the focus returns. This was checked in Playwright's WebKit build, not in Safari.

## With more time

1. Lock after submit (above).
2. Postgres with Flyway. A transaction then replaces `synchronized`, and the client survives a
   restart.
3. An OpenAPI description of the API, with the TypeScript types generated from it, and a contract
   test so that the fake network in the web tests cannot drift from the real server.
4. Real uploads: multipart, a size limit, a virus scan, object storage.
5. An accessibility pass with VoiceOver and NVDA.
6. CI that runs the three test suites on every push.

## How I used AI

React is new to me. My front-end experience is Angular. That shaped the first decision: the rules
live in Java, and the React side renders and sends changes.

I used Claude Code, an AI coding agent, for the whole task. `CLAUDE.md` is the project context that
the agent worked from.

1. **Plan before code.** The agent analysed the brief, listed the gaps in it (the assumptions above)
   and proposed a design: a server that owns the rules, built tests first. I approved the plan and
   five decisions, among them Java rather than Kotlin, and saying here that React is new to me.
2. **Tests first.** The agent wrote a test, ran it to see it fail, and then wrote the code. Where a
   review asked for a test of code that was already right, a mutation (a wrong version of the code)
   had to make the new test fail. The commit history shows the steps.
3. **A stop after the server.** The plan had a stop when the server was done. I looked through the
   server there and questioned two choices: a service class without an interface, and the
   `synchronized` methods. Both stayed. There is one implementation, and the two seams that matter
   (storage, the provider catalogue) are interfaces. `synchronized` does the job that a database
   transaction would do.
4. **Review by separate AI reviewers** that did not see the building session: one round for the
   server, three for the web app, and one of the whole repository that compared the two halves.
   Everything rated medium or higher was fixed, and each fix to behaviour has a test that failed
   first. The main low-rated findings that remain are under "Known limits".
5. **Checks beyond the tests:** the real screen in Chrome against the real server; mutation checks
   (remove a line, and see that a test fails); the build and all three test suites from a clean
   clone; and every requirement of the brief in Chromium, Firefox and WebKit, driven by Playwright
   scripts that are not in this repository.

Where the AI was wrong, and what caught it:

- A fix for "Escape while providers are being added" passed its jsdom test. In Chrome the dialog
  still closed and the failure was lost. Only the real browser showed it. The request now belongs to
  the page, not to the dialog.
- A reviewer's suggested fix read a value from an earlier render (a stale closure). A test that was
  written before the fix failed, and the fix was changed to ask the query client at call time.
- The first round of fixes introduced a new defect: a button that could close the upload form while
  the upload was in flight. The second review round found it.
- Each half was correct alone. The review that compared the two found a date that the server
  accepted and the web app could not read back (a year before 0, sent straight to the API). One
  request would have broken the screen until a restart.
- The screen was built and checked in Chrome only. The check in three browsers found two
  differences. WebKit names a request that ran out of time `AbortError`, not `TimeoutError`, so the
  page gave the sentence for a lost connection. Firefox, in its offline mode, answered the read of
  the accounts from its cache, so the page did not warn that the list may be out of date. Both are
  fixed, each with a test that failed first.

**Time.** The first complete version took about 2 hours 45 minutes on 3 December, from reading the
brief to its last commit, which is over the 2 hours you suggest. Both sides worked, with tests,
after about 1 hour 35 minutes. The rest went to the review rounds, their fixes and the end-to-end
test. Later the same day came the check in three browsers and the two fixes that it led to.
