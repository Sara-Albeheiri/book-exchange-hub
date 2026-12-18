# Test and Evidence Plan

**Important:** This is a plan, not a claim that these tests have already passed. Run each test and record the date, environment, actual result, and evidence filename.

| ID | Type | Test | Expected result | Evidence to capture |
|---|---|---|---|---|
| T01 | Positive | Browse catalog | Available listings are returned | UI screenshot + GET `/api/books` response |
| T02 | Positive | Search title/author | Only matching books appear | Search screenshot + response |
| T03 | Positive | Filter category | Only selected category appears | Filter screenshot + response |
| T04 | Positive | Register with valid data | Account created and session established | Network response + users row (hide password hash) |
| T05 | Negative | Register duplicate email | HTTP 409; no duplicate user | Response + database query |
| T06 | Negative | Submit invalid book data directly to API | HTTP 400; no row inserted | Request/response + database query |
| T07 | Positive | Create valid book listing | HTTP 201 and persistent row | Request/response + database query |
| T08 | Positive | Edit own listing | HTTP 200 and changed stored values | Before/after database query |
| T09 | Authorization | Edit another user's listing | HTTP 403; row unchanged | Response + database query |
| T10 | Authorization | Delete another user's listing | HTTP 403; row remains | Response + database query |
| T11 | Business rule | Request own book | HTTP 400; no request row | Response + database query |
| T12 | Business rule | Request same book twice | Second request HTTP 409 | Response + database query |
| T13 | Business rule | Accept one pending request | Request accepted; book reserved; other pending requests declined | Requests/books database rows |
| T14 | Business rule | Complete accepted exchange | Request completed; book marked exchanged | Database rows |
| T15 | Security | Write request without CSRF token | HTTP 403; no state change | Response + database query |
| T16 | Security | Access admin endpoint as regular user | HTTP 403 | Response |
| T17 | Persistence | Create listing, stop server, restart | Listing remains available | Before/after restart database query + UI |
| T18 | Quality | Keyboard-only navigation | Controls are reachable and usable | Short screen recording/notes |
| T19 | Compatibility | Test narrow and wide viewport | Layout remains usable without horizontal page overflow | Screenshots at tested widths |
| T20 | Regression | Re-run core J1/J2/J3 after fixes | Previously working journeys still work | Completed regression checklist |

## Insufficient-evidence diagnosis case (required by project rules)

**Scenario:** A tester reports that a newly submitted book does not appear in the catalog. The screenshot alone is insufficient to identify the root cause.

**Further evidence required:** browser Network request and response; server log for the matching request; server validation result; query result for the inserted book row; catalog GET response; active filters; and whether the book status is `available`. Use this evidence to isolate whether the issue is in submission, validation, persistence, retrieval/filtering, or rendering. Do not claim a root cause until these observations are collected.

## Open defects and next actions

Record each observed defect here with severity, reproduction steps, expected/actual result, owner, and fix commit. Do not leave this section blank if defects remain.
