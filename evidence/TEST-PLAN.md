# Test plan and results

**How to reproduce everything:** `npm install`, then `npm test` (27 automated tests) and `npm run evidence` (regenerates the HTTP, validation, security and test-result files). Both commands use a temporary database, so your own `data/` folder is never changed.

**Last full runs:** 18 December 2026 – Node 22 on Linux, and again on the team's Windows laptop (`npm.cmd test` in VS Code PowerShell). Result: **27 passed, 0 failed** (`quality/test-results.txt`).

| ID | Type | Test | Expected | Result | Evidence |
|---|---|---|---|---|---|
| T01 | Positive | Browse catalog | Only available books listed | Pass | `tests/api.test.js` J1; `ui/01-home-*.png` |
| T02 | Positive | Search title/author | Only matches returned | Pass | J1 test; `http/journeys-J1-J2-J3.md`; `ui/02-J1-search-*.png` |
| T03 | Positive | Filter by category | Only that category | Pass | J1 test |
| T04 | Negative | Unknown book id | 404 | Pass | J1 test |
| T05 | Positive | Create valid listing | 201 + row stored, text trimmed | Pass | J2 test; `http/…md`; `ui/04`, `ui/05` |
| T06 | Negative | Invalid listing sent straight to API | 400, field errors, **no row inserted** | Pass | J2 test; `validation/server-validation.md` |
| T07 | Negative | Create listing while signed out | 401 | Pass | J2 test |
| T08 | Negative | Register with an existing email | 409, still only one user | Pass | J2 test |
| T09 | Positive | Owner updates and deletes own listing | 200, stored values change, row removed | Pass | J2 CRUD test |
| T10 | Business rule | Request your own book | 400, no request row | Pass | J3 test; `validation/…md` |
| T11 | Business rule | Request same book twice | second request 409 | Pass | J3 test |
| T12 | Business rule | Accept one of two requests | book `reserved`, other request `declined` | Pass | J3 test (checks database rows) |
| T13 | Business rule | Complete accepted exchange | book `exchanged`, removed from catalog | Pass | J3 test; `ui/06–08` |
| T14 | Business rule | Admin tries to restore an exchanged book | 409, book stays `exchanged` | Pass | J3 test; `validation/…md` |
| T15 | Business rule | Accept an already completed request | 409 | Pass | J3 test |
| T16 | Negative | Unknown status value | 400 | Pass | J3 test |
| T17 | Authorization | Requester accepts own request | 403, still `pending` | Pass | J3 test |
| T18 | Security | Write without CSRF token | 403, no new row | Pass | Security test; `security/security-controls.md` |
| T19 | Security | Edit / delete another user's listing | 403, row unchanged | Pass | Security tests |
| T20 | Security | Regular user opens admin endpoint | 403 | Pass | Security test |
| T21 | Security | Wrong password; password storage | 401; bcrypt hash `$2a$…` stored | Pass | Security test |
| T22 | Security | SQL injection text in search | treated as text, 0 results, no error | Pass | Security test |
| T23 | Security | Security headers | CSP, nosniff present; no `X-Powered-By` | Pass | Security test |
| T24 | Persistence | Create listing → stop server → start again | listing still returned | Pass | `tests/persistence.test.js` |
| T25 | Accessibility | axe-core WCAG 2 A/AA on 6 screens | 0 violations | Pass after fixes | `quality/accessibility-axe.md` |
| T26 | Accessibility | Keyboard only: Tab, Enter/Space on cards, Escape | all actions reachable | Pass | `quality/accessibility-axe.md`; `ui/03` |
| T27 | Compatibility | Narrow 375 px and wide 1280 px | no horizontal scrolling | Pass | `ui/01`, `ui/02` (both widths) |
| T28 | Compatibility | Repeat J1–J3 in a second browser (Microsoft Edge, Windows) | same behaviour as Chrome | Pass | `ui/10-edge-J1-search.png`, `ui/11-edge-J2-saved-in-my-hub.png`, `ui/12-edge-J3-request-accepted.png` |
| T29 | Regression | Re-run all tests and J1–J3 after the fixes | everything still passes | Pass | `quality/test-results.txt`; `quality/defect-diagnosis.md` |

Defect records, the insufficient-evidence diagnosis case, and open defects are in `quality/defect-diagnosis.md`.
