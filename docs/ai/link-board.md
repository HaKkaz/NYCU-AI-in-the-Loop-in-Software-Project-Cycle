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

## Detail panel opens on selection · 2026-12-20

- Tool and model: Claude Code in VS Code, run as an agent in HaKkaz's local clone. Claude Opus 5.5 answered prompt 1; Claude Fable 5.2 did the rest. It could read and edit the repository, run `npm`, and drive headless Chrome.
- Used AI: 林品安 (HaKkaz). Human review is pending.

### Prompts

As typed. Two questions that changed nothing in the repository are left out.

1. 「請查看 Image1，其中有一個側欄在介紹當前選定的 PR or Decision(也就是 image2  的那邊），我覺得這樣畫面太壅擠，你有什麼更好的 Idea?」, with two screenshots.
2. 「採用 A 方案現在開始實作。」
3. 「開一個新的 branch， commit 這個修改。」
4. 「幫我起草，然後跟我說你寫了什麼，等我確認」, for the decision entry, the spec wording and this entry.
5. 「我剛剛 merge #26 了，你幫我確認一下跟我的branch 衝突什麼把它修好」, then 「改rebase」
6. 「文件草稿會不會太長，是不是太多冗餘的部分」

The answer to prompt 1 proposed A (show the panel only while a card is selected, and push the board over instead of covering it) and B (a compact header and tabs inside the panel). HaKkaz took A only.

### Produced

- One commit on top of `main`, in `App.jsx`, `links/LinkBoard.jsx`, `timeline/ContentPanel.jsx`, `styles.css`, `links/links.css` and two test files. The backend is unchanged.
- One `DECISIONS.md` entry and two lines in §11 of `docs/PRODUCT_SPEC.md`. The AI drafted them; HaKkaz owns the wording.

### Decided by the AI, not yet reviewed one by one

Plan A did not cover these. The AI chose them while writing the code:

- Nothing is selected on load. Closing the panel also clears the selection.
- Pulling a line selects its card but does not open the panel.
- A selected card that the search or a filter hides is deselected. Before, the first visible card took its place.
- Esc closes one layer at a time: a text field or a composer keeps the key, then an open link picker closes, then the panel.
- The panel is 330 to 400px wide and slides in 220ms. Below 980px it stays under the board, as before.

### Changes to teammates' work

- `App.jsx`, `ContentPanel.jsx` and `styles.css` are mostly u7chi's. `links.css` is milktea7654's. iris2617 has commits in all of them.
- From #26 (u7chi), merged while this branch was open: the six picker tests relied on the first card being selected on load, so each now clicks a card first. The board hint under a type filter now starts with 「點一張卡片，」. u7chi has not seen either change.

### Checks

- `npm test`: 74 passed in 9 files. `npm run build` passed.
- Headless Chrome against the Vite dev server and the real FastAPI, at 1920, 1280 and 900px wide: the panel opened on a click and closed with × and with Esc; every line still ended on its dot with the panel open; pulling a line left the panel closed; the link picker from #26 worked inside the panel, with Esc closing one layer per press; the page never scrolled sideways. No link was created.

### Not done, not tested

- Firefox, Safari and touch screens. The pointer and keys were sent by script, not by hand.
- When the panel closes, its content disappears at once; it does not slide out.
- Below 980px the panel is outside the window until the page is scrolled.
- No second person has used the new layout. u7chi and milktea7654 have not reviewed it.
