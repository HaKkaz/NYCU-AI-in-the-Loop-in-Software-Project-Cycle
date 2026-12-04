# CP2 submission-document audit: AI work log

Owner: u7chi  
Tool/model: OpenAI Codex

## Request

> 好算了感覺沒救了 你把我們要繳交的東西修正一下 看有沒有不符合要求的 修正完跟我講 prototype就算了 我們應該明天才會把它做完

Context supplied before the request included the official CP2 page, the repository, the merged PR/review state and the team's statement that the real API integration would not be finished before the immediate submission.

## Output produced

Codex audited the current `main` branch against the CP2 requirements, reran the frontend tests/build and backend tests, rewrote the root README and AI guidelines, and drafted the CP2 evidence files under `docs/cp2/`.

## Human decision and required review

The documents retain verified positive evidence (merged PRs, tests and build) and explicitly reject claims that were not supported: a two-person working prototype, two external-user sessions, a completed all-four walking-skeleton session and a completed Iris steward rotation. A human team member must check names, participation statements and submission status before merging or submitting the package.

## Intent-output gap

The AI could reconcile repository evidence and produce a consistent interim package, but it could not turn incomplete API integration or missing human sessions into evidence. The useful output is therefore an honest status package rather than a claim of full CP2 completion.
