# src/auth

## OVERVIEW
Optional account layer talking to `../bike-maintenance-api` (distinct domain; score 9, imported by 16 files in `app/`, `src/components/` and `src/import/`).

## WHERE TO LOOK
| Need | File | Notes |
|------|------|-------|
| Response/request shapes | `contracts.ts` | zod `strictObject`; must match the API exactly (extra fields fail) |
| Endpoint calls | `account-api.ts` | One method per endpoint; parse every response |
| Token lifecycle | `session.ts` | Access token in memory, refresh token via `refresh-token-storage(.web).ts`, single refresh flight, generation guard against stale accounts |
| HTTP | `transport.ts` | ky, 15s timeout (60s uploads), `apiUrl(path)` resolves against `EXPO_PUBLIC_API_BASE_URL` |
| Errors | `errors.ts` | `ApiClientError(kind: http/network/configuration)`, `SessionExpiredError`, `StaleSessionError` |
| Shared motorcycle list | `useSharedMotorcycles.ts` | Refreshed through `useLiveRefresh.ts`: focus, app foreground, push, every 30 s |
| Singletons | `runtime.ts` | `authSession`, `accountApi` |
| Session in React | `AuthProvider.tsx` | `useAuthSnapshot()` status: `signed-in`/`signed-out`/`unavailable`/loading |
| Local -> account copy | `../import/` | `LocalImportRunner` + `ImportLedger` use `accountApi`; ledger prevents double uploads |

## SERVER COUPLING
- Ride odometer for shared vehicles: `accountApi.recordRide(id, { distanceKm <= 2000, startedAt, endedAt })`; on failure the ride stays local with `odometerAddedKm = 0`.
- Profile name and avatar come from `/profile`, separate from the login payload: `sessionUserSchema` is strict, so adding fields to `user` would lock out installed apps. The endpoints need API migration `20261230000000_user_profile`; older servers answer 404 and the UI falls back to the email.

## CONVENTIONS
- Every async UI call checks `authSession.accountId` after await and drops results from a previous account.
- Swallow `StaleSessionError`/`SessionExpiredError` silently; map `ApiClientError`/`ZodError` to Indonesian messages; rethrow anything else.
- Photo upload sends raw image bytes (`upload: { body, contentType }`); photos are shown via the signed relative `path` from the API, resolved with `apiUrl`.
- Adding an endpoint: contract in `contracts.ts`, method in `account-api.ts`, case in `tests/account-api-transport.test.ts`, and the matching NestJS controller in the API repo.

## ANTI-PATTERNS
- Logging tokens or response bodies.
- Persisting the access token.
- Calling `fetch`/ky directly from screens instead of `accountApi`.
