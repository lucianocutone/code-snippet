# DevVault – Backend Spring Boot

Implementazione Java alternativa del backend DevVault, sviluppata indipendentemente dal plugin WordPress in `be/wordpress-plugin/`. Espone le API REST sotto `/v1/api` ed è pensata per il frontend Angular (`frontend/angular/`).

## Requisiti

| Strumento | Versione | Note |
| --- | --- | --- |
| JDK | 25 | indicata in `pom.xml` (`java.version`) |
| Maven | – | non serve installarlo: si usa il wrapper `./mvnw` |
| Node.js / npx | – | per avviare `json-server` |
| MariaDB (o MySQL) | – | in ascolto su `localhost:3306` |

## Sorgenti dei dati

Al momento l'applicazione usa due sorgenti:

- **json-server** su `http://localhost:3000`, che serve `src/main/resources/static/db.json`. Da qui arrivano gli **snippet** (`SnippetRestImpl`, selezionato con `@Qualifier("snippetRestImpl")` in `SnippetServiceImpl`) e gli **utenti** usati dal login (`UserDaoImpl`).
- **MariaDB**, database `dev_vault`. Spring Data JPA si collega all'avvio e, con `spring.jpa.hibernate.ddl-auto=update`, crea o aggiorna la tabella `snippets`. È usato da `SnippetDaoImpl`, che oggi non è collegato al service.

Anche se gli snippet passano da json-server, **il database deve essere raggiungibile**: senza, l'applicazione non parte.

## Configurazione

Le impostazioni sono in `src/main/resources/application.properties`:

| Proprietà | Valore predefinito | Descrizione |
| --- | --- | --- |
| `server.port` | `8080` | porta HTTP |
| `spring.datasource.url` | `jdbc:mysql://localhost:3306/dev_vault` | connessione al database |
| `spring.datasource.username` / `password` | `root` / vuota | credenziali del database |
| `devvault.jwt.secret` | segreto di sviluppo | sovrascrivibile con la variabile d'ambiente `DEVVAULT_JWT_SECRET` (almeno 32 caratteri) |
| `devvault.jwt.expiration-minutes` | `60` | durata del token JWT |

Prima del primo avvio crea il database:

```sql
CREATE DATABASE dev_vault;
```

## Avvio

Tutti i comandi vanno eseguiti da `be/spring-boot/`.

### Con lo script (consigliato)

```bash
./start-spring.sh
```

Lo script avvia json-server sulla porta 3000 e poi l'applicazione Spring Boot sulla 8080. `Ctrl+C` li ferma entrambi. MariaDB va avviato a parte.

### Manualmente

In un terminale:

```bash
npx json-server --port 3000 src/main/resources/static/db.json
```

In un secondo terminale:

```bash
./mvnw spring-boot:run
```

L'applicazione è pronta quando `http://localhost:8080/` risponde `Welcome to DevVault API!`.

> Se la porta 8080 è già occupata (ad esempio da un'istanza avviata dall'IDE), fermala prima, oppure cambia `server.port`.

## Swagger / OpenAPI

La documentazione è generata da springdoc ed è pubblica (non richiede token):

| Risorsa | URL |
| --- | --- |
| Swagger UI | http://localhost:8080/swagger-ui.html (reindirizza a `/swagger-ui/index.html`) |
| Specifica OpenAPI (JSON) | http://localhost:8080/v3/api-docs |

### Provare le API protette

Tutte le rotte tranne login, registrazione e password dimenticata richiedono un token JWT. Da Swagger UI:

1. Apri **Auth → `POST /v1/api/auth/login`**, premi **Try it out** e invia le credenziali di un utente presente in `db.json` (collezione `users`, ad esempio `luciano` o `maria`):

   ```json
   { "username": "luciano", "password": "..." }
   ```

   Le password in `db.json` sono hash BCrypt, quindi la password in chiaro va chiesta al team.

2. Copia il campo `token` della risposta.
3. Premi **Authorize** in alto a destra, incolla il token (senza il prefisso `Bearer`) e conferma.
4. Da questo momento Swagger aggiunge l'header `Authorization: Bearer <token>` a ogni chiamata, ad esempio **Snippets → `GET /v1/api/snippets/`**.

Il token scade dopo 60 minuti: rifai il login e ripeti l'autorizzazione.

Lo stesso flusso da terminale:

```bash
TOKEN=$(curl -s -X POST http://localhost:8080/v1/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"luciano","password":"..."}' | jq -r .token)

curl -H "Authorization: Bearer $TOKEN" http://localhost:8080/v1/api/snippets/
```

## Endpoint

| Metodo | Percorso | Autenticazione | Stato |
| --- | --- | --- | --- |
| `POST` | `/v1/api/auth/login` | pubblico | implementato |
| `GET` | `/v1/api/auth/me` | token | implementato |
| `POST` | `/v1/api/auth/register` | pubblico | segnaposto |
| `POST` | `/v1/api/auth/forgot-password` | pubblico | segnaposto |
| `POST` | `/v1/api/auth/reset-password` | token | segnaposto |
| `POST` | `/v1/api/auth/logout` | token | segnaposto |
| `GET` | `/v1/api/snippets/` | token | implementato |
| `POST` | `/v1/api/snippets/` | token | implementato |
| `GET` | `/v1/api/snippets/{id}` | token | implementato |
| `PUT` | `/v1/api/snippets/{id}` | token | implementato |
| `DELETE` | `/v1/api/snippets/{id}` | token | implementato |

Le rotte segnaposto restituiscono una stringa fissa. Elenco e creazione degli snippet richiedono la barra finale (`/snippets/`).

## Altri comandi

```bash
./mvnw test             # test (oggi un @SpringBootTest di caricamento del contesto)
./mvnw package          # crea il JAR in target/
./mvnw spotless:check   # verifica la formattazione (Google Java Format, stile AOSP)
./mvnw spotless:apply   # corregge la formattazione
```

Anche `./mvnw test` carica il contesto completo, quindi richiede MariaDB attivo.
