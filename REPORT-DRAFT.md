# Book Exchange Hub – Project Report Draft

**CSE5531 / CSE362c | Web Design Concepts | Dr. Ahmed Ayoub**  
**Department of Computer Systems Engineering, MSA University | Fall 2026**

**Team members:** Replace this line with every team member's full name, ID, and university email.

> This is a draft based on the approved Book Exchange Hub proposal and the current implementation. Add real screenshots, diagrams, measured test results, team contributions, and any implementation changes before submission. Do not report planned tests as completed tests.

## 1. Executive Summary

Book Exchange Hub is a web-based platform that connects readers who want to exchange books. Users can discover available books, publish listings for books they own, and submit exchange requests. Administrators can monitor community activity and moderate listings. The application uses a browser-based interface, an Express server, and a persistent SQLite database.

## 2. Introduction

Readers may own books they have finished while other readers are looking for those same titles. Finding a suitable exchange partner can be difficult without a centralized catalog. Book Exchange Hub addresses this problem by providing searchable listings and a workflow for requesting, reviewing, and completing exchanges.

## 3. Problem Statement and Objectives

The project aims to provide a user-friendly exchange platform; allow browsing, searching, and filtering; let users create and manage listings; support exchange requests; provide administrator tools; and deliver a responsive web application.

## 4. Target Users and Scope

- **Regular users:** Discover books, create and manage their listings, and request exchanges.
- **Administrators:** Review platform activity and hide or restore listings.

The initial scope includes authentication, catalog discovery, listing CRUD, exchange request status management, and basic administration. Email verification, password reset, direct messaging, and image uploads are not included in this version.

## 5. User Journeys

### J1 – Browse or Discover
Users view available books, search by title or author, filter by category, and inspect book details.

### J2 – Create or Submit
An authenticated user submits a listing containing title, author, category, condition, and description. The server validates the fields and stores the listing in SQLite.

### J3 – Review or Update
A user reviews requests for their listings and accepts or declines pending requests. A requester may cancel a pending request. An accepted exchange can be marked completed. Authorization and request-state rules are checked by the server.

## 6. System Design

### Architecture

```text
Browser (HTML/CSS/JavaScript)
          | HTTP / JSON
          v
Express application (routes, validation, authorization)
          | prepared SQL statements
          v
SQLite database (users, books, exchange_requests)
          | query results
          v
Express JSON response -> browser state -> rendered interface
```

### Data model

- **users:** identity, unique email, password hash, role, creation timestamp.
- **books:** owner, title, author, category, condition, description, status, timestamps.
- **exchange_requests:** requested book, requester, optional offered book, message, status, timestamps.

Foreign keys preserve relationships. Unique constraints prevent duplicate requests by the same requester for the same book. Indexes support common book and request lookups.

### Main technologies

HTML, CSS, browser JavaScript, Node.js, Express, SQLite (`better-sqlite3`), bcryptjs, express-session, Helmet, and express-rate-limit.

## 7. API and Validation

The API uses resource-oriented routes and HTTP methods. Listing creation uses `POST /api/books`, reading uses `GET`, updates use `PUT`, and deletion uses `DELETE`. Exchange request state transitions use `PATCH`. The server validates listing fields and registration values before writing to the database. SQL statements use parameters rather than concatenating user input.

## 8. Security

Implemented controls include password hashing, parameterized database queries, role/ownership authorization, `HttpOnly` and `SameSite=Strict` session cookies, CSRF token checks for state-changing API requests, same-origin checking when an Origin header is present, Helmet security headers, authentication rate limiting, and JSON request-size limits. Add evidence from actual tests and review the controls against the course rubric.

## 9. Results and Discussion

Complete this section after running the application and test plan. Include screenshots of J1, J2, and J3; representative HTTP request/response evidence; database evidence; restart/persistence evidence; test results; and observed limitations. Do not claim success for tests that have not been run.

## 10. Conclusion

Book Exchange Hub provides a structured workflow for discovering books, publishing listings, and managing exchange requests. Its client-server architecture and persistent database support the required end-to-end service journeys.

## 11. Future Work

Potential enhancements include optional book-offer selection in the interface, in-app messaging, email notifications, book cover uploads, ratings, location-aware exchange coordination, password reset, and stronger deployment configuration.

## 12. References

Add any external technical documentation, course materials, or design references actually used by the team. Follow the citation style requested by the instructor.

## 13. Challenges and Solutions

Complete with challenges actually encountered by the team, evidence used to diagnose them, the implemented fixes, and relevant commit identifiers. Include the required insufficient-evidence diagnosis case from the project rules.

## 14. Recommendations

Use clear listing descriptions, accurate condition labels, and safe exchange arrangements. For deployment beyond a classroom demonstration, use HTTPS, a strong environment-managed session secret, secure operational backups, monitoring, and a reviewed privacy policy.

## Appendix – Individual Contributions

Add a table listing each member, their actual tasks, relevant files/commits, and the cross-layer journey they can explain during the individual defense.
