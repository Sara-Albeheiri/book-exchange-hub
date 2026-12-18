# Defect diagnosis records

## Case 1 – Diagnosed and fixed (before/after evidence)

**Symptom:** A visitor who is **not logged in** sees **Edit** and **Delete** buttons on every book in the public catalog, and the card shows the book status instead of the owner's name.

**Evidence collected**

1. Screenshot before the fix: `ui/defect-fix/before-catalog-logged-out.png`. Every card shows Edit/Delete.
2. Clicking Delete as a visitor returns HTTP `401`, and as another user returns `403`. The server blocks the action, so the data is safe. The fault is only in the interface.
3. In the code, the catalog is drawn with `data.books.map(bookCard)`. `Array.map` calls its function with **three** values: `(book, index, wholeArray)`. `bookCard` has the signature `bookCard(book, index, owned)`, so `owned` receives the whole array. A non-empty array is truthy in JavaScript, so every card was drawn as "owned".

**Root cause:** The third argument of `Array.map` was accidentally passed into the `owned` parameter.

**Fix (public/app.js):**

```js
// before
$('#book-grid').innerHTML = data.books.map(bookCard).join('');
// after
$('#book-grid').innerHTML = data.books.map((b, i) => bookCard(b, i)).join('');
```

**After the fix:** `ui/defect-fix/after-catalog-logged-out.png`. The catalog shows "by Sara Ahmed" / "by Omar Hassan" with no Edit/Delete buttons. Edit/Delete still appear in **My Hub**, where they belong.

**Regression check:** the full test suite was re-run (`evidence/quality/test-results.txt`), and J1–J3 were repeated in the browser (`ui/` screenshots 01–09).

### Other defects fixed in the same review

| Defect | Cause | Fix |
|---|---|---|
| Commas shown between request cards | `.join()` uses `,` by default | `.join('')` |
| Admin could turn an **exchanged** book back to **available** | moderation route changed status without checking the current status | only `available ↔ hidden` is allowed; otherwise `409` (test: "accepting one request…" in `tests/api.test.js`) |
| Unknown request status returned `403` | every failure fell into one `else` branch | `400` for bad input, `403` for wrong user, `409` for wrong state |
| Book cards could not be opened with the keyboard | no key handler for `role="button"` cards | Enter/Space handler, Escape closes dialogs |
| `.env` file was never read; `cp .env.example` failed | no loader and no example file | `src/config.js` loads `.env`; `.env.example` added |

## Case 2 – Insufficient evidence (root cause not yet identifiable)

**Report:** "I added a book but it does not appear in the catalog." The tester sent one screenshot of the catalog page.

**Why the evidence is insufficient:** The screenshot only shows the final screen. At least five different faults produce the same picture:

1. the form never sent the request (browser validation stopped it, or a JavaScript error);
2. the server rejected it (`400` validation, `401` session expired, `403` CSRF token missing);
3. the server accepted it but the row was not stored;
4. the row is stored, but its status is not `available` (for example `hidden` by an admin), and the catalog only lists available books;
5. the book is there, but a search word or category filter is still active, so it is filtered out on screen.

**Further evidence needed before naming a cause:**

- the browser **Network** tab entry for `POST /api/books`: status code and response body;
- the browser **Console**, for JavaScript errors;
- the server log for the same time;
- a database query: `SELECT id, title, status, owner_id FROM books ORDER BY id DESC LIMIT 5;`
- the response of `GET /api/books` with the exact search text and category that were on screen;
- the account used, and whether the book appears in that user's **My Hub**.

**Decision rule:** if My Hub shows the book, the cause is in retrieval or filtering (4 or 5). If the POST returned 4xx, it is validation, session or CSRF (2). If the POST returned 201 but no row exists, it is persistence (3). If no POST was sent, it is the browser side (1). No cause is claimed until this evidence is collected.

## Open defects and next actions

| ID | Severity | Description | Next action |
|---|---|---|---|
| D-01 | Low | The interface cannot offer one of your own books in exchange. The API supports `offeredBookId`, but there is no form control for it. | Add a "Book you offer" dropdown to the request dialog. |
| D-02 | Low | Requesting a book uses the browser's `prompt()` box for the message, which looks plain and is hard to style. | Replace it with a dialog that has a labelled textarea. |
| D-03 | Low | Cross-browser check has only been run automatically in Chrome. | Repeat J1–J3 manually in Firefox or Edge and record the result in TEST-PLAN.md (T21). |
