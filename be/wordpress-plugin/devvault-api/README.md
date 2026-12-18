# DevVault API (plugin WordPress)

Backend REST (`/wp-json/devvault/v1`) per DevVault. L'autenticazione è delegata al plugin **JWT Auth** (slug `jwt-auth`).

## Requisiti

- WordPress 6.x, PHP 8.1+, MySQL/MariaDB
- Plugin [JWT Auth](https://wordpress.org/plugins/jwt-auth/) installato **e attivo**
- Composer (per le librerie di export `phpoffice/phpspreadsheet` e `dompdf/dompdf`)

## Installazione

1. Copia la cartella `devvault-api` in `wp-content/plugins/`.
2. Installa le dipendenze: `cd wp-content/plugins/devvault-api && composer install --no-dev`.
3. Attiva **JWT Auth**, poi **DevVault API** (le tabelle `{prefix}devvault_*` vengono create all'attivazione).
4. Se manca JWT Auth, la bacheca WordPress mostra un avviso.

## Configurazione di JWT Auth

In `wp-config.php`:

```php
define( 'JWT_AUTH_SECRET_KEY', 'una-stringa-lunga-e-casuale' );
define( 'JWT_AUTH_CORS_ENABLE', true );
// Origin consentiti per DevVault (default: http://localhost:5173)
define( 'DEVVAULT_ALLOWED_ORIGINS', array( 'http://localhost:5173', 'https://devvault.example.com' ) );
```

Con **Apache** l'header `Authorization` può essere scartato: aggiungi in `.htaccess`, prima di `# BEGIN WordPress`:

```apache
RewriteEngine On
RewriteCond %{HTTP:Authorization} ^(.*)
RewriteRule ^(.*) - [E=HTTP_AUTHORIZATION:%1]
SetEnvIf Authorization "(.*)" HTTP_AUTHORIZATION=$1
```

Le permalink devono essere diverse da "Semplici" (altrimenti `/wp-json/` non risponde).

## Endpoint

Le rotte 🔒 richiedono `Authorization: Bearer <token>` (token ottenuto da `POST /wp-json/jwt-auth/v1/token`).

| Metodo | Endpoint                                   | Auth | Descrizione                                                     |
| ------ | ------------------------------------------ | ---- | --------------------------------------------------------------- |
| POST   | `/jwt-auth/v1/token`                       |      | Login (`username` o email + `password`) — plugin jwt-auth       |
| POST   | `/jwt-auth/v1/token/validate`              | 🔒   | Validazione token — plugin jwt-auth                             |
| POST   | `/devvault/v1/auth/register`               |      | Registra utente (`username`, `email`, `password`), ruolo subscriber |
| GET    | `/devvault/v1/auth/me`                     | 🔒   | Utente corrente                                                 |
| GET    | `/devvault/v1/snippets`                    | 🔒   | Lista. Query: `q`, `tag`, `language`, `favorite=true`           |
| GET    | `/devvault/v1/snippets/export`             | 🔒   | `format=json\|csv\|xlsx\|pdf` + stessi filtri                   |
| GET    | `/devvault/v1/snippets/{id}`               | 🔒   | Dettaglio                                                       |
| POST   | `/devvault/v1/snippets`                    | 🔒   | Crea `{ title, description, code, language, is_favorite, tags[] }` |
| PUT    | `/devvault/v1/snippets/{id}`               | 🔒   | Aggiorna e sincronizza i tag                                    |
| DELETE | `/devvault/v1/snippets/{id}`               | 🔒   | Elimina (204)                                                   |
| PATCH  | `/devvault/v1/snippets/{id}/favorite`      | 🔒   | Inverte il preferito                                            |
| GET    | `/devvault/v1/tags`                        | 🔒   | `[{ name, count }]`                                             |

Tutti i dati sono filtrati per utente (`get_current_user_id()`); uno snippet altrui risponde `404`.
