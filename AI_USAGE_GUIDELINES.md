# AI Usage Guidelines

Updated from the Week 3 draft to reflect the team's Phase 2 practice.

## Scope and tools

Project Trace does not use AI at runtime. The team used AI development tools, including OpenAI Codex and Anthropic Claude, to draft code, tests, documentation and review notes. Examples and prompt records are stored under `docs/ai/` and linked from the relevant PRs.

## Rules

### 1. Disclose consequential AI assistance

Every PR must either state that no AI was used or identify:

- the tool/model;
- what it generated or changed;
- the instruction or task given;
- what the human author retained, corrected or rejected; and
- the prompt-log entry when repository content came from the interaction.

One-off syntax lookups that produce no repository content do not require a log entry. Secrets, credentials, private data and another team's private information must never be sent to an AI tool.

### 2. Human ownership is required

AI output is a draft. Before merge, a human author must read the diff, understand the behavior and record the tests or manual checks performed. A human code steward decides whether the evidence is sufficient and personally owns the approval and merge decision.

AI may help identify risks or draft review language, but the named reviewer must verify the cited code and evidence before submitting the review. Empty approvals, emoji-only reviews and `LGTM` alone are not substantive evidence.

### 3. Verify high-impact behavior against an independent source

Authorization rules, state transitions, database constraints and API contracts must be checked against `docs/PRODUCT_SPEC.md` and automated tests. The team does not treat the model's explanation as the source of truth.

### 4. Record significant choices separately from prompts

If AI-assisted work changes the architecture, data model, interaction design or collaboration process, a named human records the choice, rationale and rejected alternative in `DECISIONS.md`. A prompt log does not replace a decision record.

### 5. Preserve honest negative evidence

Failed tests, unverified browser behavior, incomplete integrations and missing user studies must be reported as such. AI must not invent attendance, user-testing results, approvals, GitHub links or successful commands.

## Phase 2 evidence

- `docs/ai/schema-migrations.md` records AI assistance for the SQLite schema and migrations.
- `docs/ai/link-transitions.md` records AI assistance for the backend link state machine.
- `docs/ai/link-store.md` records AI assistance for the transactional link store.
- `docs/ai/link-frontend.md` records AI assistance for PRs #18 and #19 and for review drafting.
- `docs/ai/cp2-integration.md` records AI assistance for the minimum FastAPI/SQLite integration and evidence update.
- `docs/ai/cp2-submission-docs.md` records the CP2 submission-document audit and its evidence boundary.
- PR descriptions for #12, #13, #15–#19 and #21 contain implementation and verification evidence.

The logs also expose a process gap: some Phase 2 review text was drafted or submitted through an AI-enabled workflow. The updated rule is therefore explicit that the named reviewer must independently verify the cited evidence and own the submitted approval. The repository does not represent AI-authored review language as an independent human observation.

## Resolving disagreements

The current code steward has final responsibility for accepting or rejecting a change. The steward should prefer test results, the product specification and authoritative documentation over preference or model confidence. If evidence does not resolve a consequential disagreement, record the decision and one-sentence rationale in `DECISIONS.md`.
