# Truck Parking Requests

A working prototype for parking operators to review truck parking requests and manage approval, check-in, and check-out. The project is an npm monorepo containing an Azure Functions API, an Expo app, and a shared TypeScript contract.

<img src="docs/demo.gif" alt="Demo of the parking requests mobile app" width="300" />

## Installation and setup

Prerequisites:

- Node.js 24 (the version range is specified in `package.json`)
- npm
- Azure Functions Core Tools v4
- Android Studio, an emulator, or Expo Go for Android testing

From the repository root:

```sh
npm install
```

Configure the mobile app by copying `apps/mobile/.env.example` to `apps/mobile/.env`, then set `EXPO_PUBLIC_API_URL`:

- Web: `http://localhost:7071/api`
- Android emulator: `http://10.0.2.2:7071/api`
- Expo Go on a phone: `http://<computer-LAN-IP>:7071/api`

The API can generate `apps/api/local.settings.json` from the example settings when it starts.

## Running the application

Run the API and mobile app in separate terminals:

```sh
npm run dev:api
npm run dev:mobile
```

The API data is stored in memory and resets when the API restarts. The API sample requests are available in `apps/api/parking-requests.http`


Interactive API documentation (Swagger UI) is available at http://localhost:7071/api/docs while the API is running.

## Architecture overview

```text
park-plan/
├── apps/
│   ├── mobile/    Expo Router screens → components/hooks → TanStack Query → API client
│   └── api/       Azure Functions handlers → business service → repository
└── packages/
    └── shared/    Types, Zod schemas, enums, errors, status rules (used by both apps)
```

- **Shared package:** A single source of truth for data shapes and status-transition rules, so the API and app cannot drift apart.
- **API:** Handlers validate incoming JSON, the service owns the business rules, and repositories isolate storage. Errors use one consistent shape with matching HTTP status codes.
- **Mobile:** Screens stay free of data access; TanStack Query owns server state.

## Assumptions and trade-offs

**Assumptions**

- A single operator manages a single site with a modest number of requests.
- Times are stored as UTC and displayed in the device's local time.

**Trade-offs**

- **In-memory storage:** Fast to run and test without setup, but data resets on restart. Seed data covering every status is loaded on startup, and storage sits behind a repository interface, so a database can be added without touching the service or handlers.
- **No authentication or roles:** Keeps the prototype focused on the request workflow. CORS is open (`*`) so Expo can reach the API locally; both would need locking down before deployment.
- **Review-only mobile app:** The app covers approval, check-in, and check-out, but requests are created through the API (see `apps/api/parking-requests.http`).

## Future enhancements

- **Persistent storage:** Replace the in-memory repository with a database behind the existing repository interface.
- **Authentication and roles:** Add operator sign-in and role-based permissions, and restrict CORS to known origins.
- **Request creation in the app:** Add a mobile form that reuses the shared Zod schemas for validation.
- **Search and pagination:** Search by truck or driver, and page the request list as volume grows.
- **AI assistant:** Help operators triage pending requests, for example by summarising the queue or flagging likely overstays.

## Note on AI use

Claude Code was used to help generate and refine the implementation. Architecture and implementation decisions were reviewed through testing and manual changes.
