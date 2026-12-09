# DevVault

Applicazione web full-stack per gestire **snippet di codice, appunti tecnici e configurazioni**.
Frontend React (Vite + TypeScript + MUI v6) e backend come **plugin WordPress** (`devvault-api`) che usa il plugin **JWT Auth** per l'autenticazione.

## Funzionalità

- **Auth JWT** tramite il plugin `jwt-auth` (login, validazione, registrazione utenti WordPress con ruolo `subscriber`).
- **CRUD snippet** con tag, preferiti, ricerca (debounce 300 ms) e filtri per tag, linguaggio e preferiti. I dati sono isolati per utente.
- **Export** JSON, CSV (BOM UTF-8), Excel `.xlsx` e PDF, rispettando i filtri attivi.
- **Dark / Light mode** persistita in `localStorage`, syntax highlighting, copia del codice, layout responsive.

## Struttura

```
code-snippet/
├── README.md
├── docs/prompt.md
├── wordpress-plugin/
│   └── devvault-api/          # plugin WP (PHP 8.1+, namespace DevVault\)
│       ├── devvault-api.php
│       ├── composer.json
│       ├── README.md
│       └── includes/          # activator, cors, auth-helper, snippets-repository,
│                              # snippets-api, tags-api, export-api
└── frontend/                  # SPA React
    └── src/
        ├── api/client.ts      # axios, interceptor, login jwt-auth, download export
        ├── context/           # AuthContext, ThemeContext
        ├── pages/             # Dashboard, Login/Register
        ├── components/        # TopBar, Sidebar, SnippetCard, SnippetDialog
        └── theme.ts
```

## Variabili d'ambiente / configurazione

Frontend (`frontend/.env`):

| Variabile          | Esempio                        | Descrizione                    |
| ------------------ | ------------------------------ | ------------------------------ |
| `VITE_WP_BASE_URL` | `http://localhost:8000/wp-json` | Base URL della REST API di WP |

WordPress (`wp-config.php`):

| Costante                    | Descrizione                                                         |
| --------------------------- | ------------------------------------------------------------------- |
| `JWT_AUTH_SECRET_KEY`       | Segreto di firma dei token (obbligatorio per jwt-auth)              |
| `JWT_AUTH_CORS_ENABLE`      | `true` per abilitare il CORS di jwt-auth                            |
| `DEVVAULT_ALLOWED_ORIGINS`  | Array di origin consentiti (default `http://localhost:5173`)        |

## Installazione e avvio

Requisiti: un'istanza WordPress 6.x (PHP 8.1+, MySQL/MariaDB, permalink non "Semplici"), Composer, Node.js 18+.

### 1. Backend (WordPress)

1. Installa e attiva il plugin **JWT Auth** (slug `jwt-auth`).
2. Copia `wordpress-plugin/devvault-api` in `wp-content/plugins/` e lancia `composer install --no-dev` al suo interno.
3. Imposta le costanti in `wp-config.php` (vedi sopra) e, su Apache, le regole `.htaccess` per l'header `Authorization` descritte nel [README del plugin](./wordpress-plugin/devvault-api/README.md).
4. Attiva **DevVault API**: le tabelle vengono create all'attivazione.

### 2. Frontend

```bash
cd frontend
cp .env.example .env     # imposta VITE_WP_BASE_URL
npm install
npm run dev              # http://localhost:5173
```

Build di produzione: `npm run build`.

Test E2E Cypress (con il server di sviluppo avviato in un altro terminale):
`npm run cy:open` per la modalità interattiva oppure `npm run cy:run` per
eseguire i test in modalità headless.

## API

Le rotte 🔒 richiedono `Authorization: Bearer <token>`. Base: `/wp-json`.

| Metodo | Endpoint                                | Auth | Descrizione                                                  |
| ------ | --------------------------------------- | ---- | ------------------------------------------------------------ |
| POST   | `/jwt-auth/v1/token`                    |      | Login (`username` o email, `password`) → token (jwt-auth)    |
| POST   | `/jwt-auth/v1/token/validate`           | 🔒   | Valida il token (jwt-auth)                                   |
| POST   | `/devvault/v1/auth/register`            |      | Registra utente (`username`, `email`, `password`)            |
| GET    | `/devvault/v1/auth/me`                  | 🔒   | Utente corrente `{ id, username, email, display_name }`      |
| GET    | `/devvault/v1/snippets`                 | 🔒   | Lista. Query: `q`, `tag`, `language`, `favorite=true`        |
| GET    | `/devvault/v1/snippets/export`          | 🔒   | `format=json\|csv\|xlsx\|pdf` + gli stessi filtri            |
| GET    | `/devvault/v1/snippets/{id}`            | 🔒   | Dettaglio                                                    |
| POST   | `/devvault/v1/snippets`                 | 🔒   | Crea `{ title, description, code, language, is_favorite, tags[] }` |
| PUT    | `/devvault/v1/snippets/{id}`            | 🔒   | Aggiorna e sincronizza i tag                                 |
| DELETE | `/devvault/v1/snippets/{id}`            | 🔒   | Elimina (204)                                                |
| PATCH  | `/devvault/v1/snippets/{id}/favorite`   | 🔒   | Inverte il preferito                                         |
| GET    | `/devvault/v1/tags`                     | 🔒   | `[{ name, count }]`                                          |
