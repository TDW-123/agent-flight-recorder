# Contributing to agent-flight-recorder

## First PR in 2 Minutes
1. Create `src/parsers/<provider>.ts` implementing `FlightParser`.
2. Register it in `src/parsers/registry.ts`.
3. Add a test in `tests/recorder.test.mjs`.
4. Run `npm run typecheck && npm run build && npm test`.
5. Open a PR.
