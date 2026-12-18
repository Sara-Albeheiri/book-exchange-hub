# Accessibility check (axe-core, WCAG 2 A and AA rules)

**Tool:** axe-core 4 running in Google Chrome (headless) through Playwright, after page animations finished.
**Date:** 18 December 2026. **Database:** fresh seeded demo data.

## First run: problems found

| Problem | Where | Fix |
|---|---|---|
| Colour contrast too low (3.88:1, needs 4.5:1) | grey "muted" text, e.g. book count, nav links | `--muted` darkened from `#777d73` to `#5f655b` |
| Colour contrast too low (3.56:1) | white text on the orange hero book | orange darkened from `#bd7654` to `#a65f3f` |
| Colour contrast too low (4.45:1) | white text on the blue-grey book cover | cover colour darkened from `#6d788b` to `#5b6577` |
| Nested interactive controls | My Hub cards were `role="button"` but contained Edit/Delete buttons | owned cards are no longer buttons; a separate **View** button was added |

## Second run after the fixes

| Screen | Violations | Rules passed |
|---|---|---|
| home 375px | 0 | 23 |
| home 1280px | 0 | 23 |
| login dialog | 0 | 23 |
| list-a-book form | 0 | 23 |
| My Hub | 0 | 19 |
| Requests | 0 | 19 |

## Keyboard checks (done in the browser)

- Tab reaches every link, button and form field; focus is shown with a visible outline (`:focus-visible`).
- **Enter** or **Space** on a catalog book card opens its details (screenshot `ui/03-J1-detail-opened-with-keyboard.png`).
- **Escape** closes any open dialog, and focus returns to the control that opened it.
- The first field of each dialog receives focus when it opens.
- The mobile menu button reports `aria-expanded` true/false.

## Responsive checks

At 375 px (phone) and 1280 px (desktop) the page has no horizontal scrolling (`scrollWidth <= innerWidth`). Screenshots: `ui/01-home-*.png`, `ui/02-J1-search-*.png`.
