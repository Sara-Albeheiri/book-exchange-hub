# Book Exchange Hub

A full-stack book-exchange web application for **CSE5531 / CSE362c – Web Design Concepts, MSA University, Fall 2026**.

## Features

- Register, log in, and log out with server-side sessions.
- Browse available books, search by title or author, and filter by category (J1).
- Create, read, update, and delete book listings with server-side validation (J2).
- Submit exchange requests, review incoming/outgoing requests, accept/decline/cancel requests, and mark accepted exchanges completed (J3).
- Administrator overview, member list, request overview, and listing moderation.
- SQLite persistence; records survive normal server restarts.
- Responsive interface, labeled forms, keyboard-operable listing cards, accessible status messages.
- Security controls: password hashing, parameterized SQL, server-side authorization, session cookies (`HttpOnly`, `SameSite=Strict`), CSRF token and same-origin check, Helmet headers, login/register rate limiting, and request-size limits.

## Requirements

- Node.js 20 or later
- npm

## Setup

```bash
npm install
cp .env.example .env
```

Edit `.env` and replace `SESSION_SECRET` with a long random secret. Then run:

```bash
npm start
```

Open <http://localhost:3000>.

The SQLite database is created automatically in `data/book-exchange.db`. Demo data is seeded only when the users table is empty.

### Demo accounts

| Role | Email | Password |
|---|---|---|
| Administrator | `admin@bookhub.test` | `Admin123!` |
| Regular user | `sara@bookhub.test` | `Sara123!` |
| Regular user | `omar@bookhub.test` | `Omar123!` |

These are development-only accounts. Change/remove them before any public deployment. Do not use real personal information in the demo database.

## User journeys to demonstrate

### J1 – Browse or discover
1. Open Discover.
2. Search for a title or author.
3. Filter by category.
4. Open a book card to inspect its details.

### J2 – Create or submit
1. Register or sign in.
2. Select **List a book**.
3. Complete title, author, category, condition, and description.
4. Submit. The browser sends `POST /api/books`; the server validates the payload and writes a row to SQLite.
5. Open My Hub to see the saved listing.

### J3 – Review or update
1. Sign in as a different user and request an available book.
2. Sign in as the book owner and open Requests.
3. Accept or decline the request. If accepted, the requested book becomes reserved and competing pending requests are declined.
4. Mark the accepted request completed. The requested book (and offered book, if supplied through the API) becomes exchanged.

## API overview

| Method | Route | Purpose |
|---|---|---|
| GET | `/api/bootstrap` | Session, CSRF token, categories, conditions |
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Start session |
| POST | `/api/auth/logout` | End session |
| GET | `/api/books` | Browse/search/filter available books |
| GET | `/api/books/:id` | Read book details |
| POST | `/api/books` | Create listing |
| PUT | `/api/books/:id` | Update own listing (or admin) |
| DELETE | `/api/books/:id` | Delete own listing (or admin) |
| POST | `/api/requests` | Submit exchange request |
| GET | `/api/requests/mine` | Read outgoing requests |
| GET | `/api/requests/incoming` | Read requests for owned books (admin sees all) |
| PATCH | `/api/requests/:id` | Accept, decline, cancel, or complete request subject to role/state rules |
| GET | `/api/dashboard` | Current user's listings and counts |
| GET | `/api/admin/overview` | Admin statistics, users, books, and requests |
| PATCH | `/api/admin/books/:id/status` | Hide/unhide listing |

All write endpoints require a valid session and CSRF token, except registration/login which still require the CSRF token but do not require an existing user session.

## Tests

Run the validation unit tests:

```bash
npm test
```

The current automated tests cover valid and invalid book input and registration input. Complete the manual integration, authorization, business-rule, accessibility, compatibility, and persistence checks in `evidence/TEST-PLAN.md` before submission. Record actual results; do not mark a test as passed without running it.

## Repository history

Initialize and commit the work in meaningful increments rather than one final upload:

```bash
git init
git add package.json README.md .gitignore .env.example
git commit -m "chore: initialize Book Exchange Hub project"
git add src/
git commit -m "feat: add Express API and SQLite data model"
git add public/
git commit -m "feat: build responsive Book Exchange Hub interface"
git add tests/ evidence/
git commit -m "test: add validation tests and submission evidence plan"
```

Never commit `.env`, passwords, API keys, or the local SQLite database.

## Known scope notes

- The interface currently supports requesting a book without selecting an offered book; the API supports an optional `offeredBookId` when the requester owns an available listing.
- Email verification, password reset, messaging, image uploads, and production hosting are outside this initial course-project scope.
- Before final submission, verify every route and business rule against the instructor's current expectations and capture reproducible evidence.
