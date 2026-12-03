# Smart Campus Room Availability Checker

## Project purpose

Check whether one study room is available for a requested time window.
The app uses fictional booking data and simulated time.

## Project structure

- `src/lib/availability.ts` contains `checkAvailability` and input validation.
- `src/App.tsx` contains the UI and sample booking data.
- `package.json` defines the available project commands.

## Constraints

- Preserve acceptance criteria AC1–AC6 and the existing UI, including
  responsive layout and validation feedback.
- Keep the app client-side. Do not add a backend, login, or booking creation.
- Keep booking fixtures immutable.

## Engineering rules

- Prefer pure functions and minimal changes. Use at most two justified patterns.
- The selected refactor is to share the existing 120-minute limit between
  the availability rule and the form using `MAX_BOOKING_MINUTES`.
- Apply the refactor only when explicitly requested.

## Commands and verification

- Check `package.json` for the exact type-check, lint, and build commands.
- Run existing tests if available. If there is no test suite, report that.
- When implementing the refactor, add focused regression tests.
- Report the changed files, the rationale, and the verification results.
