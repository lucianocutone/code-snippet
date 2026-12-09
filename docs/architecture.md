# Architettura di DevVault

## Panoramica

```
┌────────────────────────┐   HTTPS + Bearer JWT   ┌──────────────────────────────────────┐
│ Frontend (SPA React)   │ ─────────────────────▶ │ WordPress (REST API /wp-json)        │
│ Vite · TS · MUI v6     │ ◀───────────────────── │  ├─ plugin jwt-auth   (token)        │
│ localhost:5173         │      JSON / blob       │  └─ plugin devvault-api (snippet)    │
└────────────────────────┘                        │        │ $wpdb                       │
                                                  │        ▼                             │
                                                  │   MySQL/MariaDB (tabelle devvault_*) │
                                                  └──────────────────────────────────────┘
```

Il frontend è una SPA indipendente; il backend è un plugin WordPress che espone il namespace `devvault/v1`. L'autenticazione è delegata interamente al plugin `jwt-auth`.

## Struttura del repository

```
code-snippet/
├── README.md
├── docs/                      # prompt.md, architecture.md
├── wordpress-plugin/devvault-api/
│   ├── devvault-api.php       # entry point, bootstrap
│   ├── composer.json          # phpspreadsheet, dompdf
│   └── includes/
└── frontend/src/
    ├── api/client.ts
    ├── context/               # AuthContext, ThemeContext
    ├── pages/                 # Dashboard, AuthPages (Login/Register)
    ├── components/            # TopBar, Sidebar, SnippetCard, SnippetDialog
    ├── theme.ts · languages.ts · App.tsx · main.tsx
```

## Backend (plugin WordPress, namespace `DevVault\`)

| Classe | Responsabilità |
| --- | --- |
| `devvault-api.php` | Carica autoload Composer e classi, registra l'hook di attivazione, avvia i moduli su `plugins_loaded`. |
| `Activator` | Crea le tabelle con `dbDelta()`; riesegue l'upgrade se cambia `DEVVAULT_VERSION`. |
| `Cors` | Invia gli header CORS subito su `rest_api_init` (necessario perché l'export termina con `exit`), gestisce il preflight `OPTIONS`, estende `jwt_auth_cors_allow_headers`. Origin da `DEVVAULT_ALLOWED_ORIGINS`. |
| `Auth_Helper` | Avviso in bacheca se `jwt-auth` non è attivo; `POST /auth/register`; `GET /auth/me`; elimina gli snippet quando un utente viene cancellato. |
| `Snippets_Repository` | Unico punto di accesso ai dati: query con `$wpdb->prepare()`, filtri, sincronizzazione tag, conteggi. Ogni metodo riceve `user_id`. |
| `Snippets_Api` | Rotte CRUD, preferiti; validazione/sanitizzazione (il campo `code` non viene sanitizzato). |
| `Tags_Api` | `GET /tags` con conteggio per utente. |
| `Export_Api` | `GET /snippets/export` (JSON, CSV con BOM, XLSX, PDF), header `Content-Disposition`, `exit` finale. |

### Modello dati

```
{prefix}devvault_snippets      id, user_id → wp_users.ID, title, description, code, language,
                               is_favorite, created_at, updated_at
{prefix}devvault_tags          id, name (UNIQUE)
{prefix}devvault_snippet_tags  (snippet_id, tag_id) PK composta
```

`dbDelta` non supporta le chiavi esterne: la cascata (snippet → relazioni tag, utente → snippet) è gestita nel codice. I tag sono globali (nome univoco, minuscolo) ma i conteggi e le liste sono sempre calcolati sugli snippet dell'utente.

### Sicurezza

- `jwt-auth` imposta l'utente corrente tramite `determine_current_user`; le rotte protette usano `permission_callback` con `is_user_logged_in()`.
- Isolamento dati: ogni query include `user_id = get_current_user_id()`; snippet altrui → `404`.
- Export: celle XLSX con tipo stringa esplicito e prefisso anti-formula nel CSV; HTML del PDF escapato.

## Frontend

### Flusso di autenticazione

1. **Login**: `POST /jwt-auth/v1/token` → token (`data.token` oppure `token`) in `localStorage` → `GET /devvault/v1/auth/me`.
2. **Registrazione**: `POST /devvault/v1/auth/register` → login automatico.
3. **Avvio app**: se esiste un token, `POST /jwt-auth/v1/token/validate` + `auth/me`; in caso di errore il token viene rimosso.
4. **Interceptor axios**: aggiunge `Authorization: Bearer`; su `401` o `403` con codice `jwt_auth…` pulisce il token e reindirizza a `/login` (escluse le chiamate di login/registrazione).

```mermaid
sequenceDiagram
    autonumber
    actor U as Utente
    participant FE as Frontend React
    participant JWT as WP: jwt-auth
    participant DV as WP: devvault-api
    participant DB as MySQL

    rect rgb(235, 245, 255)
    Note over U,DB: Registrazione
    U->>FE: Compila form registrazione
    FE->>DV: POST /devvault/v1/auth/register
    DV->>DB: wp_create_user (ruolo subscriber) + snippet di benvenuto
    DV-->>FE: 201 { id, username, email, display_name }
    end

    rect rgb(235, 255, 240)
    Note over U,DB: Login
    U->>FE: Username/email + password
    FE->>JWT: POST /jwt-auth/v1/token
    JWT->>DB: Verifica credenziali
    JWT-->>FE: { token } (o { data: { token } })
    FE->>FE: Salva token in localStorage
    FE->>DV: GET /devvault/v1/auth/me (Bearer)
    DV-->>FE: { id, username, email, display_name }
    end

    rect rgb(255, 248, 235)
    Note over U,DB: Riapertura app (sessione esistente)
    FE->>JWT: POST /jwt-auth/v1/token/validate (Bearer)
    JWT-->>FE: 200 oppure errore jwt_auth
    FE->>DV: GET /devvault/v1/auth/me (Bearer)
    DV-->>FE: Dati utente
    end

    rect rgb(255, 238, 238)
    Note over U,DB: Token scaduto o non valido
    FE->>DV: Qualsiasi richiesta protetta (Bearer)
    DV-->>FE: 401 / 403 jwt_auth
    FE->>FE: Rimuove token, redirect a /login
    end
```

### Componenti

```
main.tsx
└─ AppThemeProvider (ThemeContext: light/dark in localStorage)
   └─ AuthProvider (AuthContext: user, login, register, logout)
      └─ BrowserRouter → App (rotte: /login, /register, / protetta)
         └─ Dashboard (stato: filtri, snippet, tag, dialog, snackbar)
            ├─ TopBar        ricerca debounced 300 ms, menu Esporta, Nuovo, tema, utente/logout
            ├─ Sidebar       Tutti/Preferiti, linguaggio, tag con badge (Drawer responsive)
            ├─ SnippetCard   highlighting, copia, preferito, modifica, elimina
            └─ SnippetDialog form creazione/modifica, editor con Tab, Autocomplete tag
```

### Gestione dello stato e dei dati

- `Dashboard` possiede i filtri (`q`, `tag`, `language`, `favorite`); ogni modifica rilancia `GET /snippets` con gli stessi parametri.
- Dopo create/update/delete si ricaricano snippet e tag (i conteggi restano coerenti); il toggle preferito aggiorna localmente la lista.
- L'export scarica un blob da `/snippets/export` passando i filtri correnti; il nome file arriva da `Content-Disposition` (esposto via CORS). Gli errori in formato blob vengono decodificati per mostrare il messaggio reale.

## Flusso di una richiesta protetta

```
React → axios (+Bearer) → WP REST → jwt-auth (determine_current_user)
      → permission_callback (is_user_logged_in) → classe API
      → Snippets_Repository ($wpdb, WHERE user_id) → JSON
```
