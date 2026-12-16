# Link board work log

## Two-column board with line links · 2026-12-15

- Tool and model: Claude Code, Claude Fable 5.2, run as an agent in HaKkaz's local clone. It could read and edit the repository, run `npm` and `pytest`, and drive Chromium with Playwright.
- Used AI: 林品安 (HaKkaz). Human review is pending.

### Prompts

In order, as typed:

1. 「我是用了一下，現在的前端根本不知道要怎麼把決策連到 PR， UX 很爛」
2. 「我覺得讓畫面直接分割成左右，左邊是 PR 右邊是 Decision，然後讓他們之間可以互相連線，你覺得怎麼樣？」 followed by 「先做原型給我看」
3. 「直接讓我在點跟點之間拉線就好，不要在做什麼按鈕「連到這個決策」」
4. 「為什麼我連上之後還要到右邊按下確認？你應該要把右邊那個視窗變成懸浮視窗，不然使用者哪知道拉完線之後要幹嘛」
5. 「我滑鼠碰到圓圈的右下角的時候沒有反應，要靠近圓圈的左上角才能開始拉線，請修正 UX」
6. 「現在把這個原型放到原本的前端內，只要修改拉 PR 跟 Decision 配對的區塊就好，上面的標題、文字、設計不要修改。」

Prompts 2 to 5 were answered with a standalone prototype page. Prompt 6 produced the code in this PR.

### Produced

- New: `frontend/src/links/LinkBoard.jsx` and its test, `activeLinks()` in `links/linkSelectors.js`.
- `timeline/Timeline.jsx` became `timeline/EventCard.jsx`: the card only, without the list around it.
- `links/LinkComposer.jsx`: placed as a popover by its parent; Enter creates, Shift+Enter starts a new line.
- Removed: `links/useLinkDrag.js`, its test, `timeline/Timeline.test.jsx` (its two cases moved into the board test) and the `.timeline*` rules in `styles.css`.
- Two `DECISIONS.md` entries, the F2, F4 and §11 wording in `docs/PRODUCT_SPEC.md`, and two lines of `README.md`. The AI drafted these from the prompts above; HaKkaz owns the wording.

The backend is unchanged. The board still calls `POST /api/links` through `createLink()`.

### Corrected or rejected by HaKkaz

- The first prototype had a 「連到這個決策」 button on each card. Rejected (prompt 3): links are made only by pulling a line between two dots.
- The second prototype showed the confirm form in the right-hand panel. Rejected (prompt 4): the form is a popover at the point where the line is dropped.
- The dot could only be grabbed near its top-left (prompt 5). Cause: the SVG that draws the lines lay over part of each dot and took the pointer. The line SVG now ignores the pointer, and the dot's pointer area is 44px wide.

### Changes to teammates' files

- u7chi: `App.jsx` (renders `LinkBoard` in place of `Timeline` and the bottom-level composer), `timeline/Timeline.jsx` and its test, `styles.css`. milktea7654 also edited `App.jsx` and `Timeline.jsx` in #18.
- milktea7654: `links/LinkComposer.jsx`, `links/links.css`, the two empty-state sentences in `links/LinkStatus.jsx`, and the removal of `links/useLinkDrag.js`.

The top bar, hero, stats, search, filters, content panel and link status actions are as they were.

### Checks

- `npm test`: 60 passed in 8 files. `npm run build` passed.
- Five deliberately broken variants (input-method guard, Shift+Enter guard, duplicate-pair guard, same-column guard, name check) each failed exactly one test.
- Chromium driven by Playwright against the real FastAPI and SQLite: a line pulled in each direction created a pending link; the composer opened at the drop dot inside the window; a line held for more than 5 seconds and a comment typed for more than 5 seconds both survived a poll (F10); Esc created nothing; every dot responded at its four corners; no sideways scroll at 1400, 1100, 900 and 600px wide.

### Not done, not tested

- Firefox, Safari and touch screens. The pointer was moved by Playwright, not by hand.
- Creating a link from the keyboard. The dot only responds to a pointer; card dragging in #18 had the same limit.
- Decision cards still show 「N linked PRs」, as before this PR, not the count for each status that F2 asks for.
- No second person has used the board. u7chi and milktea7654 have not yet reviewed the change to F2.
