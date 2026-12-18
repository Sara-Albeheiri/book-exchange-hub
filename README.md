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
```

Copy the example settings file to `.env`:

- Windows (Command Prompt): `copy .env.example .env`
- Windows (PowerShell), macOS or Linux: `cp .env.example .env`

Open `.env` and replace `SESSION_SECRET` with a long random text. The server reads this file automatically at start-up. Then run:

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
| PATCH | `/api/requests/:id` | Accept, decline, cancel, or complete a request (400 bad status, 403 wrong user, 409 wrong state) |
| GET | `/api/dashboard` | Current user's listings and counts |
| GET | `/api/admin/overview` | Admin statistics, users, books, and requests |
| PATCH | `/api/admin/books/:id/status` | Hide an available listing or restore a hidden one (reserved/exchanged books are locked) |

All write endpoints require a valid session and CSRF token, except registration/login which still require the CSRF token but do not require an existing user session.

## Tests and evidence

```bash
npm test          # 27 automated tests: validation, API, business rules, security, persistence
npm run evidence  # regenerates evidence/http, validation, security and quality/test-results.txt
npm run reset-db  # deletes the local database and re-creates the demo data
```

The tests start the real server on a temporary database, send HTTP requests, and then read the database to check the actual stored result, not only the status code.

## Evidence folders

| Folder | Contents |
|---|---|
| `evidence/ui` | Screenshots of J1–J3 and admin at phone (375 px) and desktop (1280 px) widths; before/after defect screenshots |
| `evidence/http` | Real requests and responses for a complete J1 → J2 → J3 journey, with database checks |
| `evidence/validation` | Server-side validation and business-rule rejections |
| `evidence/security` | CSRF, authorization, authentication, SQL-injection and header checks |
| `evidence/quality` | Test results, accessibility report, defect diagnosis (fixed case and insufficient-evidence case), open defects |
| `evidence/TEST-PLAN.md` | Every test with its expected result, actual result and evidence file |
| `evidence/DEMO-SCRIPT.md` | Final demonstration script |

## Submitted version

The final submitted version is the GitHub release tagged **`v1.0.0`**. The commit hash is listed on that release page and in the report.

## Known scope notes

- The interface requests a book without selecting a book to offer in return; the API already supports an optional `offeredBookId`.
- Email verification, password reset, messaging, image uploads, and production hosting are outside this project's scope.
