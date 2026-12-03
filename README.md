# Smart Campus Room Availability Checker

This Practice 11 prototype checks fictional Study Room A101 against a fixed 09:00 clock and an example booking from 10:00 to 11:00.

Use Node 24. Run `npm ci`, then `npm run dev` and open the local URL printed by Vite. Verify with `npm test`, `npm run lint`, `npm run typecheck`, and `npm run build`.

Enter start and end as minutes after midnight. Check availability, then optionally click Explain availability. The checker supplies the status and reason to a local mock adapter. The explanation is separately labeled. Use the demo selector to simulate a timeout, API error, or missing key. These modes exercise the same fallback and require no external service.
