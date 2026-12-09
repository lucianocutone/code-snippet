Agisci come un Senior Full-Stack & WordPress Developer. Crea un'applicazione web full-stack completa chiamata **DevVault** per la gestione di snippet di codice, appunti tecnici e configurazioni, composta da un **Frontend React** e da un **Backend realizzato come Custom Plugin per WordPress** che sfrutta il plugin ufficiale **JWT Auth** (`jwt-auth`) per l'autenticazione.

---

### 1. Stack Tecnologico e Architettura del Progetto

Organizza il repository in due cartelle principali più un `README.md` nella root:

```text
devvault/
├── README.md
├── wordpress-plugin/
│   └── devvault-api/             # Custom Plugin WordPress (PHP 8.1+, WP REST API, MySQL)
└── frontend/                     # Applicazione SPA (React, Vite, TypeScript, MUI v6)
```

- **Frontend**: React 18+ (Vite + TypeScript), Material UI (MUI v6) con tema Dark e Light, `@emotion/react`, `@emotion/styled`, `@mui/icons-material`, `react-router-dom`, `axios`, `react-syntax-highlighter`.
- **Backend**: WordPress 6.x+, PHP 8.1+, WordPress REST API (`devvault/v1`), database MySQL/MariaDB tramite `$wpdb` e `dbDelta()`, Composer per le librerie di export (`phpoffice/phpspreadsheet`, `dompdf/dompdf`).
- **Autenticazione**: Delegata al plugin WordPress **JWT Auth** (slug: `jwt-auth` - _JWT Auth – WordPress JSON Web Token Authentication_), che gestisce la generazione e la validazione dei token Bearer su `/wp-json/jwt-auth/v1/...`.

---

### 2. Requisiti del Backend: Custom Plugin WordPress (`/wordpress-plugin/devvault-api`)

Organizza il plugin in modo modulare e orientato agli oggetti (OOP) sotto il namespace `DevVault\`:

```text
devvault-api/
├── devvault-api.php              # Entry-point plugin, header WP, controllo dipendenza jwt-auth e bootstrap
├── composer.json                 # Dipendenze export: phpoffice/phpspreadsheet, dompdf/dompdf
├── README.md                     # Guida installazione plugin, configurazione jwt-auth, .htaccess e API
└── includes/
    ├── class-activator.php       # Creazione tabelle custom con dbDelta all'attivazione
    ├── class-cors.php            # Gestione header CORS per permettere richieste dal frontend React
    ├── class-auth-helper.php     # Registrazione utenti WP + endpoint /me e permission_callback
    ├── class-snippets-api.php    # Endpoint REST CRUD per snippet, preferiti e filtri
    ├── class-tags-api.php        # Endpoint REST per elenco e conteggio tag dell'utente
    └── class-export-api.php      # Endpoint REST per export in JSON, CSV, XLSX e PDF
```

#### A. Integrazione con il Plugin `jwt-auth` (`class-auth-helper.php`)

- **Verifica Dipendenza**: All'avvio del plugin (`admin_notices`), mostra un avviso chiaro nella bacheca WordPress se il plugin `jwt-auth` non risulta installato e attivo.
- **Login & Validazione (gestiti nativamente da `jwt-auth`)**:
  - Il frontend effettuerà il login chiamando direttamente `POST /wp-json/jwt-auth/v1/token` con `{ username, password }` (ricevendo `{ success, statusCode, data: { token, id, email, nicename, firstName, lastName, displayName } }` o `{ token, user_email, user_nicename, user_display_name }` in base alla versione configurata di `jwt-auth`).
  - La validazione della sessione avverrà tramite `POST /wp-json/jwt-auth/v1/token/validate` con header `Authorization: Bearer <token>`.
- **Endpoint Aggiuntivi nel namespace `devvault/v1`**:
  - `POST /wp-json/devvault/v1/auth/register`: Endpoint pubblico (`permission_callback => '__return_true'`) per registrare un nuovo utente WordPress tramite `wp_create_user()` (assegnando ruolo `subscriber`), creare uno snippet di benvenuto e restituire i dati dell'utente creato (il frontend effettuerà subito dopo il login su `/jwt-auth/v1/token` per ottenere il JWT).
  - `GET /wp-json/devvault/v1/auth/me`: Protetto da `is_user_logged_in()`, restituisce `{ id, username, email, display_name }` dell'utente autenticato tramite il token JWT.
- **Permission Callback delle Rotte Protette**: Poiché `jwt-auth` intercetta l'header `Authorization: Bearer <token>` e imposta automaticamente l'utente corrente in WordPress tramite il filtro `determine_current_user`, usa `'permission_callback' => function() { return is_user_logged_in(); }` su tutte le rotte protette e isola i dati usando `get_current_user_id()`.

#### B. Modello Dati (`class-activator.php`)

All'attivazione del plugin (`register_activation_hook`), crea le tabelle con prefisso dinamico `$wpdb->prefix`:

- `{$prefix}devvault_snippets`: `id` (BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY), `user_id` (BIGINT UNSIGNED NOT NULL, collegato a `wp_users.ID`), `title` (VARCHAR(190) NOT NULL), `description` (TEXT), `code` (LONGTEXT NOT NULL), `language` (VARCHAR(50) NOT NULL), `is_favorite` (TINYINT(1) DEFAULT 0), `created_at` (DATETIME DEFAULT CURRENT_TIMESTAMP), `updated_at` (DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP).
- `{$prefix}devvault_tags`: `id` (BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY), `name` (VARCHAR(100) UNIQUE NOT NULL).
- `{$prefix}devvault_snippet_tags`: `snippet_id` (BIGINT UNSIGNED NOT NULL), `tag_id` (BIGINT UNSIGNED NOT NULL), chiave primaria composta `(snippet_id, tag_id)`.

#### C. CORS (`class-cors.php`)

- Abilita le richieste cross-origin dal frontend React (`Access-Control-Allow-Origin`, `Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS`, `Access-Control-Allow-Headers: Authorization, Content-Type`) e integra anche il filtro `jwt_auth_cors_allow_headers` del plugin `jwt-auth`.

#### D. API RESTful Snippet & Tag (`class-snippets-api.php` & `class-tags-api.php`)

Usa `$wpdb->prepare()` e sanitizzazione appropriata (preservando intatto il contenuto del campo `code`):

- `GET /wp-json/devvault/v1/snippets`: Lista snippet dell'utente corrente (`get_current_user_id()`) con array `tags`. Query params: `?q=`, `?tag=`, `?language=`, `?favorite=true`.
- `GET /wp-json/devvault/v1/snippets/(?P<id>\d+)`: Dettaglio singolo snippet.
- `POST /wp-json/devvault/v1/snippets`: Crea nuovo snippet e sincronizza i tag.
- `PUT /wp-json/devvault/v1/snippets/(?P<id>\d+)`: Aggiorna snippet e sincronizza i tag.
- `DELETE /wp-json/devvault/v1/snippets/(?P<id>\d+)`: Elimina snippet e relazioni tag.
- `PATCH /wp-json/devvault/v1/snippets/(?P<id>\d+)/favorite`: Inverte `is_favorite`.
- `GET /wp-json/devvault/v1/tags`: Lista tag usati dall'utente con conteggio (`[{ name, count }]`).

#### E. API Esportazione Multi-Formato (`class-export-api.php`)

- `GET /wp-json/devvault/v1/snippets/export`: Protetto da `is_user_logged_in()`. Accetta `?format=json|csv|xlsx|pdf` e i filtri attivi (`?q=`, `?tag=`, `?language=`, `?favorite=`).
- **JSON**: Scarica file `.json` formattato (`JSON_PRETTY_PRINT`).
- **CSV**: Scarica file `.csv` con BOM UTF-8 (`\xEF\xBB\xBF`) per Excel.
- **Excel (`.xlsx`)**: Genera foglio Excel tramite `PhpSpreadsheet` con intestazioni formattate e larghezza colonne automatica.
- **PDF (`.pdf`)**: Genera PDF tramite `Dompdf` con titolo, linguaggio, tag e codice formattato in font monospace.
- Imposta correttamente `Content-Type` e `Content-Disposition: attachment; filename=...` e termina con `exit;` per evitare output extra di WordPress.

---

### 3. Requisiti del Frontend React (`/frontend`)

#### A. Connessione API & Autenticazione con `jwt-auth`

- Crea un file `.env.example` con:
  - `VITE_WP_BASE_URL=http://localhost:8000/wp-json`
- Configura il client `axios` (`src/api/client.ts`) con `baseURL: import.meta.env.VITE_WP_BASE_URL`:
  - **Login**: Chiama `POST /jwt-auth/v1/token` inviando `{ username, password }` (nota: `jwt-auth` accetta sia username che email nel campo `username`), estrae il `token` dalla risposta (gestendo sia `res.data.data?.token` che `res.data.token` per massima compatibilità con il plugin `jwt-auth`) e lo salva in `localStorage`.
  - **Registrazione**: Chiama `POST /devvault/v1/auth/register` e, al successo, esegue automaticamente il login su `POST /jwt-auth/v1/token` per ottenere e salvare il JWT.
  - **Verifica Sessione**: All'avvio dell'app chiama `POST /jwt-auth/v1/token/validate` (con header `Authorization: Bearer <token>`) e `GET /devvault/v1/auth/me` per caricare i dati dell'utente.
  - **Interceptor**: Allega automaticamente `Authorization: Bearer <token>` a ogni richiesta e gestisce il redirect a `/login` su risposte `401` o `403` con codice errore JWT.
- Pagine `/login` (con campo "Username o Email" e "Password") e `/register` con form MUI, validazione e gestione errori.
- Rotta protetta `/` per la Dashboard.

#### B. Tema MUI (Dark & Light Mode)

- File `src/theme.ts` con palette **Light** (pulita e luminosa) e **Dark** (ad alto contrasto stile IDE).
- `ThemeContext` con pulsante toggle nella AppBar e salvataggio preferenza in `localStorage`.

#### C. Layout, Funzionalità & Export

- **AppBar superiore**: Logo/Titolo **DevVault**, barra di ricerca istantanea (debounced 300ms), menu a tendina **"Esporta"** (_JSON_, _CSV_, _Excel (.xlsx)_, _PDF_ che scarica tramite blob rispettando i filtri attivi), pulsante **"+ Nuovo"**, switch tema Dark/Light, avatar utente con menu e **Logout**.
- **Sidebar laterale (Drawer responsive)**: Filtri rapidi ("Tutti gli snippet", "Preferiti"), filtro per Linguaggio, lista Tag cliccabili con conteggio.
- **Griglia Snippet**: Card responsive con titolo, badge linguaggio, descrizione, anteprima codice con syntax highlighting (`react-syntax-highlighter`), chip dei tag cliccabili, pulsante "Copia codice" (con Snackbar di conferma), toggle preferito, modifica ed eliminazione.
- **Modale Creazione/Modifica**: Form con Titolo, Select Linguaggio, Descrizione, editor di codice monospace (con supporto tasto `Tab` per indentazione a 2 spazi), `Autocomplete` MUI (`freeSolo` + `multiple`) per i tag e switch Preferito.

---

### 4. Documentazione (`README.md`)

Crea un `README.md` nella root (e uno specifico nella cartella del plugin) chiaro e completo con:
