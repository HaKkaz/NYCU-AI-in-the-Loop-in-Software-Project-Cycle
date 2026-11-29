# Link collaboration frontend: AI work log

Owner: 鄭武謙 (milktea7654). Every entry below used Claude Opus 5.5 (Anthropic), run as an agent that could read and edit the local repository, read the CP2 page, run `npm` and `pytest`, and use GitHub in milktea7654's browser.

Fields follow `AI_USAGE_GUIDELINES.md` section 2: the prompt, the model, what was kept or changed, who used AI for which task, and who reviews the result. The course pages do not prescribe a log format.

- Used AI: milktea7654, for the link frontend (#18, #19) and for drafting the code reviews of #12, #13 and #17.
- Reviews the result: u7chi, code steward for #18 and #19 (review requested on both PRs).

## Prompt · 2026-11-29

Restatement of my original, shorter request (it gave the CP2 page, the repository and the team's task split table), written out as the task the agent carried out:

> Work in my local clone of `HaKkaz/NYCU-AI-in-the-Loop-in-Software-Project-Cycle`. The CP2 requirements are at https://csic30216-fall26.denniswang.net/project/cp2/ and the product behaviour is defined in `docs/PRODUCT_SPEC.md`; follow the spec and stop to ask if it conflicts with the code.
>
> My part (milktea7654) is link collaboration in the frontend. u7chi owns timeline browsing (#12 data foundation, #13 timeline UI). Build on top of #13. Only change u7chi's files where the integration needs it, and list every such change in the PR so he can review it.
>
> **PR 1: drag to link (F4, F11)**
> - `frontend/src/api/links.js`: `createLink()` sends `POST /api/links` with `decision_id`, `pr_number`, `actor`, `comment`. Show the FastAPI `detail` to the user on errors, whether it is a string or a validation list.
> - `links/IdentityInput.jsx`: the user's name is kept in localStorage and sent as `actor`. Dragging stays off until a name is entered.
> - Dragging a decision node onto a PR node opens `links/LinkComposer.jsx`, which shows the pair, takes an optional comment, and blocks a second active link for the same pair.
> - The 5-second poll must not cancel a drag or clear text the user is typing (F10).
> - The backend link routes are not merged yet. Add a mock, used when `VITE_USE_MOCK_API=true`, that follows the F4 rules (404, 409) and the §10 response shape.
>
> **PR 2: link status (F5–F9, §7, §11)**
> - `links/LinkStatus.jsx` is the third area of the screen. Show each status as text (待確認 / 已確認 / 有疑問), the full event history, and only the buttons the current name may use under §7. Dispute and respond need a non-blank comment; withdraw warns that it cannot be undone.
> - `updateLink()` sends `PATCH /api/links/{id}`. The mock follows the whole §7 table (409 for disallowed moves, 422 for a missing comment).
> - A selected PR lists the links from every decision that points at it.
>
> **For both PRs**
> - Vitest tests for every §7 row and the main UI flows. `npm test` and `npm run build` must pass.
> - UI text in Traditional Chinese.
> - Record significant choices in `DECISIONS.md` with what was rejected and who led, including the code steward arrangement: I review u7chi's #12 and #13, and he reviews my two PRs.
>
> **GitHub**
> - Push each PR as its own branch, stacked on #13. Open the PRs with the repository's PR template, fill in the AI assistance section truthfully, and request u7chi as reviewer.
> - Review u7chi's #12 and #13 as code steward: run the code, check it against the spec, and leave at least one concrete question, concern or suggestion on each before approving (CP2 does not count "Looks good to me" on its own).
>
> Do not invent test results, user testing or approvals. Tell me what you could not do.

## PR #18 · Drag a decision onto a PR, `POST /api/links`

- Request: PR 1 above.
- Produced: `api/links.js`, `api/errors.js`, `api/linksMock.js`, `links/IdentityInput.jsx`, `links/identity.js`, `links/useLinkDrag.js`, `links/LinkComposer.jsx`, `links/links.css`, their tests, small edits to u7chi's `timelineApi.js`, `timelineMock.js`, `Timeline.jsx`, `App.jsx`, `test/setup.js`, and three DECISIONS.md entries.
- Changed during the session:
  - `LinkComposer` tests first used `vi.mock` with a rejected promise, which Vitest 4 reported as a failure. They now stub `fetch` and go through the real API client.
  - Tests leaked DOM between cases because Vitest runs without globals, and Node 25 hid jsdom's `localStorage`. `test/setup.js` now registers `cleanup` and falls back to an in-memory storage.
  - The first PR-id fallback mixed `??` and `||` without parentheses, which is a syntax error. Fixed before commit.
- Checks: `npm test` 26 passed, `npm run build` passed, manual run with the mock in Chrome (drag fired with `DragEvent`s, not a real mouse).

## PR #19 · Link status and `PATCH /api/links/{id}`

- Request: PR 2 above.
- Produced: `links/LinkStatus.jsx`, `links/permissions.js`, `links/linkSelectors.js`, `updateLink()` and the §7 rules in the mock, their tests, and one DECISIONS.md entry.
- Changed during the session: after seeing the page in the browser, the hint text was changed from 「右上角」 to 「頁面上方」, because the name field sits in the middle of the top bar. The old "Related pull requests" list was removed from `ContentPanel`; the PR asks u7chi to confirm that.
- Checks: `npm test` 54 passed, `npm run build` passed, manual dispute flow in the mock (the comment draft stayed through two polls).

## Code reviews · #12, #13, #17

- The AI read each diff, ran the tests (`npm test` and build for #12 and #13, `pytest` for #17: 20 passed), drafted the review text, and submitted it as an approval from milktea7654's account at my request.
- Corrected before submitting #17: the timestamp suggestion first said `%S.%fZ` "with milliseconds". Python's `%f` is microseconds, so the text was changed to "the same millisecond format as the SQL defaults".

## Intent–output gap

The AI could build and test the link features against a mock that follows the spec, but it could not run the real two-person flow, because the backend link routes are not on `main` yet. It also could not supply the human parts of the process: u7chi's review of #18 and #19, and the team's decision on when to merge #12 and #13.

## Not done by the AI

- It did not approve #18 or #19. Those need u7chi's review.
- It did not merge #12 or #13; I asked to wait for u7chi.
- Not tested: a real mouse drag, Firefox, and the real backend (the link routes are not on `main` yet).
