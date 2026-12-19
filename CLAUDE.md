# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

DevVault manages per-user code snippets. Backends live under `be/` and are two alternative implementations of the same application:

- `be/wordpress-plugin/devvault-api/`: the existing WordPress plugin, unchanged apart from its location. It exposes the REST namespace `devvault/v1`; login and token validation come from the third-party WordPress plugin `jwt-auth`.
- `be/spring-boot/`: a Java Spring Boot project. It is developed independently; do not assume that its current endpoints, authentication or persistence already match the WordPress implementation.

Frontends live under `frontend/`: the existing React SPA has moved to `frontend/react/`, and a separate Angular application is planned in `frontend/angular/`. Do not assume a fixed pairing between a frontend framework and a backend implementation.

`README.md` has the endpoint table and setup, `docs/architecture.md` the full design with sequence diagrams (both in Italian).

## Commands

React frontend, run from `frontend/react/`:

```bash
npm run dev            # http://localhost:5173 (also the default allowed CORS origin)
npm run build          # tsc -b, then vite build
npx tsc --noEmit       # type check only; does not cover cypress/
npm run lint
npm run format:check   # npm run format to fix
npm run cy:run         # headless E2E; needs the dev server running in another terminal
npx cypress run --spec cypress/e2e/auth.cy.ts   # single spec
```

`VITE_WP_BASE_URL` in `frontend/react/.env` must include `/wp-json` when using the WordPress backend.

WordPress plugin, run from `be/wordpress-plugin/devvault-api/`: `composer install --no-dev`. It is needed only for XLSX and PDF export, which return 501 without it. The plugin runs inside a WordPress install (PHP 8.1+) that this repo does not provide.

Spring Boot backend, run from `be/spring-boot/` (requires the Java version specified in `pom.xml`):

```bash
./mvnw spring-boot:run
./mvnw test
./mvnw package
./mvnw spotless:check
./mvnw spotless:apply
```

There are no PHP tests or linter. The WordPress API is tested by hand with `docs/devvault-api.postman_collection.json`, run in order with the Collection Runner. Its `baseUrl` is `http://localhost:8080` without `/wp-json`, while the React frontend's WordPress URL defaults to `http://localhost:8080/wp-json`. Spring Boot currently has a `@SpringBootTest` context-loading test.

## Backend

### WordPress (`be/wordpress-plugin/devvault-api/`)

- `devvault-api.php` loads each class with an explicit `require_once` and calls `->register()` on it in `plugins_loaded`. There is no autoloading for plugin classes, so a new class needs both lines.
- `Snippets_Repository` is the only class that touches the database. Its public data methods take `$user_id` first and filter by it, so another user's snippet gives 404, not 403. Keep new queries to that rule.
- The list and export endpoints share `filters_from_request()` and `find_all()`. A new filter goes there, and in `Filters` and `filterParams` in `frontend/react/src/api/client.ts`.
- Schema changes go in `Activator::create_tables()` (`dbDelta`) and only reach existing installs when `DEVVAULT_VERSION` changes. Update the version in the plugin header too.
- `dbDelta` does not support foreign keys, so cascades (snippet to tag links, deleted user to snippets) are done in code.
- Tags are global, lowercase rows, but lists and counts are per user. Names cannot contain commas, because tags are read back through a comma-separated `GROUP_CONCAT`.
- `PUT /snippets/{id}` replaces the whole snippet: omitted `tags` or `is_favorite` are reset.
- `code` is deliberately not sanitized on input, so any output must escape it. Exports handle this per format (HTML escaping for PDF, formula neutralization for CSV, explicit string cells for XLSX).
- Exports end with `exit`, which skips `rest_pre_serve_request`. That is why `Cors` sends its headers early, on `rest_api_init`.

### Spring Boot (`be/spring-boot/`)

- Java sources are under `src/main/java/biz/ideasoftware/devvault/`, organized into `controllers`, `services`, `interfaces`, `repositories`, `models` and `config`.
- `SnippetController` exposes CRUD routes under `/v1/api/snippets`; it delegates through `SnippetInterface` to the service, which uses the DAO interface `SnipperDao`.
- `SnippetDaoImpl` currently uses Spring `RestClient` to call `http://localhost:3000/snippets`; it does not persist snippets directly to a database. Sample data lives in `src/main/resources/static/db.json`.
- `AuthController` exposes routes under `/v1/api/auth`, but currently returns placeholder strings rather than implementing authentication.
- Snippet CORS currently allows `http://localhost:4200`. WordPress CORS and JWT rules above are specific to that backend.
- OpenAPI documentation uses springdoc; Java formatting uses the Maven Spotless plugin with Google Java Format in AOSP style.

## Frontend

### React (`frontend/react/`)

Paths below are relative to `frontend/react/`. The current API client targets the WordPress backend.

- `src/api/client.ts` holds the axios instance, the shared types, and the token handling. It accepts both `jwt-auth` response shapes (`{ token }` and `{ data: { token } }`).
- Its response interceptor clears the token and redirects to `/login` on 401, or on 403 with a `jwt_auth` code. Login and registration calls are excluded through `isCredentialCall`; any new public credential endpoint must be added there.
- `Dashboard` owns all snippet state (filters, list, tags, dialogs, toast) and passes callbacks down; there is no state library. Changing a filter refetches from the server. Create, update and delete reload snippets and tags, while the favorite toggle updates the list locally.
- Export requests use `responseType: "blob"`, so API errors also arrive as blobs and must be decoded to read the message.

### Angular (`frontend/angular/`)

Paths relative to `frontend/angular/`. Angular 22 requires Node ≥ 22.22.3 or ≥ 24.15 (`.nvmrc` pins 24). It targets the Spring Boot backend.

```bash
npm start              # http://localhost:4200, /v1 proxied to http://localhost:8080 (proxy.conf.json)
npm run build:dev      # also build:qa, build:prod (output in dist/)
npm run lint
npm run format:check   # npm run format to fix
npm test               # Vitest via ng test
```

- Standalone components, signals and zoneless; routes lazy-loaded with `loadComponent`. Layout: `core/` (auth, API services, models, i18n), `layout/` (responsive shell), `features/`, `shared/`.
- Environments: `src/environments/environment.{dev,qa,prod}.ts` replace `environment.ts` via `fileReplacements` in `angular.json`; the `Environment` type lives in `environment.model.ts`. Dev uses an empty `apiUrl` (same origin, through the proxy) because only `SnippetController` has CORS; QA and prod URLs are placeholders.
- `core/auth/auth.interceptor.ts` adds the Bearer token and logs out on 401, except for `/auth/login`. List and create URLs keep the trailing slash required by the backend.
- The backend has no server-side filters: search, tag and favorites filters are applied client-side in `snippet-list.ts`.
- i18n uses `@ngx-translate`; files in `public/assets/i18n/{it,en}.json`, Italian default, English fallback.

## Conventions

- UI text, API error messages and code comments are in Italian. Commit messages are in English, in Conventional Commits format with the area as scope, e.g. `chore(frontend): add ESLint configuration`.
- PHP follows WordPress style (tabs, spaces inside parentheses, `array()`, `class-*.php` files) with `declare(strict_types=1)` and the `DevVault` namespace.
