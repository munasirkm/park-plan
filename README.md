# Truck Parking Requests

A prototype for parking operators to review truck parking requests and move them through approval, check-in and check-out. It's an npm workspaces monorepo with an Azure Functions API, an Expo app (web and Android), and a shared package that holds the data contract and status rules used by both.

## Prerequisites

- Node.js 24 and npm
- [Azure Functions Core Tools v4](https://learn.microsoft.com/azure/azure-functions/functions-run-local), for example `npm i -g azure-functions-core-tools@4`. If `func` isn't recognised after installing, restart your terminal and editor so they pick up the new `PATH`.
- For Android: an Android Studio emulator, or Expo Go on a phone

## Run locally

Install once from the repo root:

```sh
npm install
```

### Backend

```sh
npm run dev:api
```

This builds `packages/shared`, compiles the API, creates `apps/api/local.settings.json` from the example (CORS is open so Expo web can call it) and starts the Functions host on `http://localhost:7071/api`. It loads 10 sample requests covering every status, with times relative to start-up. Storage is in memory, so data resets on restart.

[apps/api/parking-requests.http](apps/api/parking-requests.http) has a ready-made request for every route and error code.

### Frontend

1. Copy `apps/mobile/.env.example` to `apps/mobile/.env` and set `EXPO_PUBLIC_API_URL`:
   - web: `http://localhost:7071/api`
   - Android emulator: `http://10.0.2.2:7071/api`
   - phone with Expo Go: `http://<computer LAN IP>:7071/api`
2. Run `npm run dev:mobile`, then press `w` for web or `a` for Android.

`EXPO_PUBLIC_*` values are read when the bundler starts. After changing `.env`, restart it with `npx expo start -c` from `apps/mobile`.

### Checks

```sh
npm run check                       # prettier, eslint, tsc and tests in every workspace
npm run test:coverage -w @park/api  # API coverage report, no threshold
```

## Architecture

```text
packages/shared   Zod schemas and types, enums, transition map, error codes, route paths
apps/api          Azure Functions (Node v4 model): handlers → service → repository
apps/mobile       Expo Router app: routes → screens → components and hooks → API client
```

**Shared package.** The one source of truth for both apps: the `ParkingRequest` and input types (inferred from Zod schemas, so types and validation can't drift), status and truck type enums with labels, the transition map ([transitions.ts](packages/shared/src/transitions.ts)), error codes and the error body shape. It holds plain TypeScript and Zod only. The API runs the compiled CommonJS output; Expo reads the TypeScript source through the `react-native` and `browser` export conditions.

**API** ([apps/api/src](apps/api/src))

| Folder          | Responsibility                                                                                                                                       |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `functions/`    | Route registration only                                                                                                                              |
| `handlers/`     | Read input, call the service, return status codes (and `Location` on create)                                                                         |
| `http/`         | `parseJsonBody` (empty or malformed body → 400); `withErrorHandling` (maps `AppError` codes to 400/404/409; anything else is logged and returns 500) |
| `services/`     | `ParkingRequestService`: every business rule, no HTTP                                                                                                |
| `repositories/` | `ParkingRequestRepository` interface, in-memory implementation (returns copies), seed data                                                           |

`composition-root.ts` wires these together, so switching to a database only needs a new repository class.

| Operation                 | Route                                     | Success             |
| ------------------------- | ----------------------------------------- | ------------------- |
| List, optional `?status=` | `GET /api/parking-requests`               | 200                 |
| Get                       | `GET /api/parking-requests/{id}`          | 200                 |
| Create                    | `POST /api/parking-requests`              | 201 with `Location` |
| Change status             | `PATCH /api/parking-requests/{id}/status` | 200                 |
| Delete                    | `DELETE /api/parking-requests/{id}`       | 204                 |

Every error has the shape `{ "error": { "code", "message", "details"? } }`, with code `VALIDATION_ERROR` (400), `NOT_FOUND` (404) or `INVALID_TRANSITION` (409).

**Mobile app** ([apps/mobile](apps/mobile))

- `app/`: thin Expo Router route files that only render a screen.
- `src/features/parking-requests/screens/`: containers that call hooks and pick the loading, empty, error or content state.
- `.../components/`: presentational components driven by props (list, status filter, status badge, details, status actions, spot ID dialog).
- `.../hooks/use-status-action-flow.ts`: the approve, confirm and submit sequence.
- `.../queries/`: TanStack Query hooks; `src/api/`: HTTP client and endpoint functions.
- `src/lib/confirm/`: `confirm.web.ts` and `confirm.native.ts`, chosen by Metro per platform.

## Status transitions and validation

```text
pending → approved → checked_in → checked_out
pending → rejected
```

`rejected` and `checked_out` are final. The map is defined once in `@park/shared`: the API enforces it, and the app uses it only to decide which buttons to show.

A status change runs its checks in a fixed order and returns the first failure:

1. Body is valid JSON, else 400.
2. Body matches the schema, else 400 listing every invalid field.
3. Request exists, else 404.
4. Transition is allowed from the current status, else 409 with `currentStatus` and `allowedTransitions` in `details`.
5. `parkingSpotId` is sent when approving and only then, else 400.

So approving a `checked_out` request without a spot returns 409, not 400. Create runs checks 1 and 2, then requires `requestedUntil` to be later than `requestedFrom`.

**Tests.** [transitions.test.ts](packages/shared/test/transitions.test.ts) checks all 25 status pairs against an allow-list written in the test, not read from the map. [apps/api/test](apps/api/test) covers validation, the service (full lifecycle, unknown IDs, check order) and the HTTP handlers. The mobile tests (jest-expo) cover the buttons shown for each status, the list and filter, the spot ID dialog, the action flow, the query hooks and the HTTP client.

## API integration and state management

- **HTTP client** ([apps/mobile/src/api/http](apps/mobile/src/api/http)): 10-second timeout; `ApiError` for error responses in the standard shape; `NetworkError` when the server can't be reached or doesn't answer in time. Success responses are validated with the shared Zod schemas, so a contract mismatch fails clearly instead of breaking the UI later.
- **Server state** lives only in TanStack Query; there is no other global store. Keys are per status filter and per request, and changing the filter keeps the current list on screen while the next one loads. Queries retry once and never on a 4xx; mutations never retry, so a status change is never sent twice by accident.
- **After a status change**, `useUpdateStatus` puts the returned request into the detail cache and invalidates the lists. On 409 or 404 it refetches, so the screen shows the real current status, and the banner explains why (for example "This request has changed. It's now approved.").

## Key decisions

**Backend: one service owns the rules, and the check order is part of the contract.** Handlers contain no business logic. The "spot required when approving" rule is kept out of the Zod schema on purpose and runs in the service after the transition check. In the schema, approving a finished request without a spot would return 400 instead of the more useful 409. Dates are converted to UTC when they're parsed.

**Frontend: shared rules drive the UI, and multi-step flows live in hooks.** Buttons come from `getAllowedTransitions`, so the app never offers a transition the API would reject. The approve, confirm and submit sequence is a hook rather than JSX, so it can be tested without a screen. Platform gaps are handled explicitly: the spot ID prompt is a `Modal` because `Alert.prompt` is iOS-only, and confirm has separate web and native files because `Alert.alert` buttons do nothing on web.

## Assumptions and trade-offs

- A request can be deleted in any status, and `requestedFrom` may be in the past.
- `id`, `status`, `parkingSpotId` and unknown fields in request bodies are ignored, not rejected. The server sets the ID and the starting status (`pending`).
- An unknown `?status=` value returns 400 rather than silently returning every request.
- Times are stored in UTC and shown in the device's time zone.
- `note` appears on the detail screen only, not in the list.
- In-memory storage keeps the prototype simple, but data resets on restart and each Functions instance would have its own copy.
- No authentication or roles; CORS is open for local development.
- `npm run dev:api` starts the host with `func start --address 0.0.0.0`, so it accepts connections from other devices on the network. That lets a phone running Expo Go reach the API at the computer's LAN IP with no tunnel or proxy to set up. The cost: with no authentication and open CORS, anyone on the same network can read and change requests while the API runs, so only run it on a trusted network.
- No create screen in the app; requests are created through the API.
- Vitest for the API and shared package; jest-expo for the app, because Vitest doesn't run React Native components reliably.
- Plain `StyleSheet` with a small token file instead of a styling library, since there are only two screens.
- Known gaps: a parking spot can be double-booked, and status changes aren't recorded.

## Unfinished work

**Missing**

- The optional AI assistant.
- Pre-commit hooks (Husky, lint-staged, commitlint) and ESLint import-boundary rules. `npm run check` is the quality gate for now.
- CI: I chose not to add a GitHub Actions workflow for this prototype; `npm run check` runs the same checks locally.
- Testing on iOS, which needs macOS.

**What I prioritised instead:** a complete, tested core flow. That means one shared contract, the ordered validation rules, the full transition table, and mobile tests for what is most likely to break silently: which buttons appear, and that nothing is sent without a spot ID or a confirmation.

**Next steps, including for production**

- Persistent storage (for example Cosmos DB or PostgreSQL) behind the existing repository interface, with optimistic concurrency (an ETag or version) so two operators can't overwrite each other's changes.
- Authentication and operator roles, and CORS limited to known origins.
- Status history (who changed what, and when) and a check against double-booked spots.
- An OpenAPI spec generated from the Zod schemas.
- Structured logging and monitoring with Application Insights.
- CI on Windows and Linux running `npm run check`, plus pre-commit hooks.
- The AI assistant, built on read-only data access.

## Use of AI-assisted tools

I used Claude Code to generate code, layer by layer, following my design. I reviewed and steered each change and checked it with `npm run check`. Claude Code also drafted this README.
