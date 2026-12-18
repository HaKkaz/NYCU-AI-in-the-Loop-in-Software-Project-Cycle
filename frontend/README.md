# Frontend

React + Vite client for the decision timeline (spec §15). The timeline browsing parts are u7chi's (#12, #13); the link parts under `src/links/` and `src/api/links.js` are milktea7654's (#18, #19).

## Run it

Node 20.19 or later. First run `python -m app.links.migrate` and `python -m uvicorn app.main:app --reload` from `backend/`. Then, from `frontend/`:

```sh
npm ci
npm run dev
```

Open <http://localhost:5173>. Vite forwards `/api` to the FastAPI backend on port 8000 (`vite.config.js`).

### Optional frontend-only mock

Live mode uses the [backend repository settings](../README.md#use-your-repository), `GET /api/timeline`, `POST /api/links` and `PATCH` or `DELETE /api/links/{id}`. To work on the interface without starting that backend, create `frontend/.env.local`:

```sh
VITE_USE_MOCK_API=true
```

Restart `npm run dev`. The mock (`src/timeline/timelineMock.js`, `src/api/linksMock.js`) follows the link rules in spec §7 but keeps data in one browser tab. Leave the variable unset or set it to `false` for the shared SQLite-backed prototype.

## Try the link flow

1. Enter a name in the top bar. It is kept in this browser only (spec F11).
2. Draw a line from the dot on a decision card to a PR card, or select a card and use the **搜尋並連結** button in its details to find a target. Add an optional comment and press 建立關聯. The new link is 待確認.
3. In another browser session enter a different name, select the same decision, and use 確認 or 提出疑問 under 關聯狀態.
4. To remove a pending or disputed link, return to its creator’s session and choose 撤回, then 確定撤回. A confirmed link must be disputed first.

## Tests and build

```sh
npm test
npm run build
```
