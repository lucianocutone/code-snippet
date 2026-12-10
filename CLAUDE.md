# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

DevVault manages per-user code snippets. It has two independent parts: a React SPA (`frontend/`) and a WordPress plugin (`wordpress-plugin/devvault-api/`) that exposes the REST namespace `devvault/v1`. Login and token validation are not in this repo: they come from the third-party WordPress plugin `jwt-auth`.

`README.md` has the endpoint table and setup, `docs/architecture.md` the full design with sequence diagrams (both in Italian).

## Commands

Frontend, run from `frontend/`:

```bash
npm run dev            # http://localhost:5173 (also the default allowed CORS origin)
npm run build          # tsc -b, then vite build
npx tsc --noEmit       # type check only; does not cover cypress/
npm run lint
npm run format:check   # npm run format to fix
npm run cy:run         # headless E2E; needs the dev server running in another terminal
npx cypress run --spec cypress/e2e/auth.cy.ts   # single spec
```

`VITE_WP_BASE_URL` in `frontend/.env` must include `/wp-json`.

Plugin, run from `wordpress-plugin/devvault-api/`: `composer install --no-dev`. It is needed only for XLSX and PDF export, which return 501 without it. The plugin runs inside a WordPress install (PHP 8.1+) that this repo does not provide.

There are no unit tests and no PHP tests or linter. The API is tested by hand with `docs/devvault-api.postman_collection.json`, run in order with the Collection Runner. Its `baseUrl` is `http://localhost:8080` without `/wp-json`, while the frontend defaults to port 8000.

## Backend

- `devvault-api.php` loads each class with an explicit `require_once` and calls `->register()` on it in `plugins_loaded`. There is no autoloading for plugin classes, so a new class needs both lines.
- `Snippets_Repository` is the only class that touches the database. Its public data methods take `$user_id` first and filter by it, so another user's snippet gives 404, not 403. Keep new queries to that rule.
- The list and export endpoints share `filters_from_request()` and `find_all()`. A new filter goes there, and in `Filters` and `filterParams` in `frontend/src/api/client.ts`.
- Schema changes go in `Activator::create_tables()` (`dbDelta`) and only reach existing installs when `DEVVAULT_VERSION` changes. Update the version in the plugin header too.
- `dbDelta` does not support foreign keys, so cascades (snippet to tag links, deleted user to snippets) are done in code.
- Tags are global, lowercase rows, but lists and counts are per user. Names cannot contain commas, because tags are read back through a comma-separated `GROUP_CONCAT`.
- `PUT /snippets/{id}` replaces the whole snippet: omitted `tags` or `is_favorite` are reset.
- `code` is deliberately not sanitized on input, so any output must escape it. Exports handle this per format (HTML escaping for PDF, formula neutralization for CSV, explicit string cells for XLSX).
- Exports end with `exit`, which skips `rest_pre_serve_request`. That is why `Cors` sends its headers early, on `rest_api_init`.

## Frontend

- `src/api/client.ts` holds the axios instance, the shared types, and the token handling. It accepts both `jwt-auth` response shapes (`{ token }` and `{ data: { token } }`).
- Its response interceptor clears the token and redirects to `/login` on 401, or on 403 with a `jwt_auth` code. Login and registration calls are excluded through `isCredentialCall`; any new public credential endpoint must be added there.
- `Dashboard` owns all snippet state (filters, list, tags, dialogs, toast) and passes callbacks down; there is no state library. Changing a filter refetches from the server. Create, update and delete reload snippets and tags, while the favorite toggle updates the list locally.
- Export requests use `responseType: "blob"`, so API errors also arrive as blobs and must be decoded to read the message.

## Conventions

- UI text, API error messages and code comments are in Italian. Commit messages are in English, in Conventional Commits format with the area as scope, e.g. `chore(frontend): add ESLint configuration`.
- PHP follows WordPress style (tabs, spaces inside parentheses, `array()`, `class-*.php` files) with `declare(strict_types=1)` and the `DevVault` namespace.
