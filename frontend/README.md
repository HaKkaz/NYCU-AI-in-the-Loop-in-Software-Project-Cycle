# Frontend

React + Vite client for the decision timeline (spec §15). The timeline browsing parts are u7chi's (#12, #13); the link parts under `src/links/` and `src/api/links.js` are milktea7654's (#18, #19).

## Run it

Node 20.19 or later. From `frontend/`:

```sh
npm ci
npm run dev
```

Open http://localhost:5173. Vite forwards `/api` to the FastAPI backend on port 8000 (`vite.config.js`).

### Without the backend

The backend link routes (`GET /api/timeline`, `POST /api/links`, `PATCH /api/links/{id}`) are not on `main` yet. To try the interface without them, create `frontend/.env.local`:

```sh
VITE_USE_MOCK_API=true
```

and restart `npm run dev`. The mock (`src/timeline/timelineMock.js`, `src/api/linksMock.js`) uses this repository's own decisions and PRs and follows the link rules in spec §7. It keeps its data in one browser tab, so two people cannot share it; the two-person flow needs the real backend.

## Try the link flow

1. Enter a name in the top bar. It is kept in this browser only (spec F11).
2. Drag a decision card onto a PR card, add an optional comment, and press 建立關聯. The new link is 待確認.
3. Change the name to someone else's (更換), select the decision, and use 確認 or 提出疑問 under 關聯狀態.

## Tests and build

```sh
npm test
npm run build
```
