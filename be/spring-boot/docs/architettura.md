# DevVault – Architettura del backend Spring Boot

Questo documento descrive la struttura del backend in `be/spring-boot/`, con diagrammi architetturali e di classe. I diagrammi sono in [Mermaid](https://mermaid.js.org/) e vengono resi direttamente da GitHub, GitLab e dalle estensioni Markdown di VS Code.

Descrive lo stato del codice sul branch `feature/jpa`: la persistenza su MariaDB è presente ma **non ancora collegata** al service, che continua a leggere gli snippet da json-server.

## Indice

1. [Panoramica](#1-panoramica)
2. [Architettura a livelli](#2-architettura-a-livelli)
3. [Componenti e dipendenze](#3-componenti-e-dipendenze)
4. [Diagramma di deployment](#4-diagramma-di-deployment)
5. [Diagrammi di classe](#5-diagrammi-di-classe)
6. [Diagrammi di sequenza](#6-diagrammi-di-sequenza)
7. [Sicurezza](#7-sicurezza)
8. [Endpoint](#8-endpoint)
9. [Limiti noti](#9-limiti-noti)

---

## 1. Panoramica

| Aspetto | Scelta |
| --- | --- |
| Linguaggio / runtime | Java 25, Spring Boot |
| Package radice | `biz.ideasoftware.devvault` |
| API | REST JSON sotto `/v1/api`, porta `8080` |
| Autenticazione | JWT HS256 firmato dal backend (Spring Security OAuth2 Resource Server) |
| Persistenza snippet (attiva) | json-server su `http://localhost:3000` tramite `RestClient` |
| Persistenza snippet (in sviluppo) | MariaDB `dev_vault` tramite Spring Data JPA |
| Utenti | json-server (`/users` in `db.json`), password in BCrypt |
| Documentazione API | springdoc OpenAPI, Swagger UI su `/swagger-ui.html` |
| Client previsto | Frontend Angular su `http://localhost:4200` |

### Struttura dei package

```
biz.ideasoftware.devvault
├── DevVaultApplication        // entry point @SpringBootApplication
├── configuration/             // sicurezza, JWT, OpenAPI
├── controllers/               // endpoint REST
├── interfaces/                // contratti di service, DAO e repository JPA
├── services/                  // logica applicativa
├── repositories/              // implementazioni dei DAO (REST e JPA)
└── models/                    // entità e DTO
```

---

## 2. Architettura a livelli

L'applicazione segue un'architettura a strati classica. Ogni livello dipende solo da **interfacce** del livello sottostante, che Spring risolve per iniezione nel costruttore.

```mermaid
flowchart TB
    subgraph Presentation["Livello di presentazione · controllers"]
        HC[HomeController]
        AC[AuthController]
        SC[SnippetController]
    end

    subgraph Business["Livello di business · services"]
        AI{{AuthInterface}}
        SI{{SnippetInterface}}
        AS[AuthServiceImpl]
        SS[SnippetServiceImpl]
    end

    subgraph Data["Livello di accesso ai dati · repositories"]
        UD{{UserDao}}
        SD{{SnipperDao}}
        UDI[UserDaoImpl]
        SRI[SnippetRestImpl]
        SDI[SnippetDaoImpl]
        SR{{SnippetRepository<br/>JpaRepository}}
    end

    subgraph Storage["Sorgenti dati"]
        JS[(json-server<br/>:3000 · db.json)]
        DB[(MariaDB<br/>dev_vault)]
    end

    AC --> AI
    SC --> SI
    AI -.implementa.- AS
    SI -.implementa.- SS
    AS --> UD
    SS -->|"@Qualifier(snippetRestImpl)"| SD
    UD -.implementa.- UDI
    SD -.implementa.- SRI
    SD -.implementa.- SDI
    SDI --> SR
    UDI -->|RestClient| JS
    SRI -->|RestClient| JS
    SR -->|Hibernate / JDBC| DB

    classDef inactive stroke-dasharray: 5 5,opacity:0.7
    class SDI,SR,DB inactive
```

I nodi tratteggiati (`SnippetDaoImpl`, `SnippetRepository`, MariaDB) sono già nel contesto Spring, ma oggi non ricevono richieste.

### Responsabilità dei livelli

| Livello | Classi | Responsabilità |
| --- | --- | --- |
| Presentazione | `*Controller` | Mapping HTTP, validazione (`@Valid`), codici di stato, annotazioni OpenAPI |
| Business | `*ServiceImpl` | Timestamp `createdAt`/`updatedAt`, traduzione dei 404 remoti in `Optional.empty()`, emissione del JWT |
| Accesso ai dati | `*DaoImpl`, `SnippetRestImpl` | Chiamate a json-server o al repository JPA |
| Configurazione | `configuration/*` | Filter chain di sicurezza, encoder/decoder JWT, `PasswordEncoder`, schema OpenAPI |

---

## 3. Componenti e dipendenze

Bean Spring e relative dipendenze iniettate, compresi quelli di configurazione.

```mermaid
flowchart LR
    subgraph config["configuration"]
        SEC[SecurityConfiguration<br/>SecurityFilterChain]
        JWT[JwtConfiguration<br/>JwtEncoder · JwtDecoder · PasswordEncoder]
        SW[SwaggerConfig<br/>OpenAPI]
    end

    subgraph props["application.properties"]
        P1[devvault.jwt.secret]
        P2[devvault.jwt.expiration-minutes]
        P3[spring.datasource.*<br/>spring.jpa.*]
    end

    P1 --> JWT
    P2 --> AS[AuthServiceImpl]
    P3 --> SR[SnippetRepository]

    JWT -->|JwtDecoder| SEC
    JWT -->|JwtEncoder| AS
    JWT -->|PasswordEncoder| AS
    UDI[UserDaoImpl] --> AS
    AS --> AC[AuthController]

    SRI[SnippetRestImpl] --> SS[SnippetServiceImpl]
    SR --> SDI[SnippetDaoImpl]
    SS --> SC[SnippetController]

    RCB[RestClient.Builder<br/>auto-configurato] --> UDI
    RCB --> SRI
```

---

## 4. Diagramma di deployment

Ambiente di sviluppo locale, come avviato da `start-spring.sh` (json-server + Spring Boot; MariaDB va avviato a parte).

```mermaid
flowchart LR
    subgraph Browser
        NG["Frontend Angular<br/>localhost:4200"]
        SWUI["Swagger UI"]
    end

    subgraph JVM["JVM · Spring Boot · localhost:8080"]
        FC["Security filter chain<br/>(Bearer JWT)"]
        APP["Controller → Service → DAO"]
        FC --> APP
    end

    subgraph Node["Node.js"]
        JSRV["json-server<br/>localhost:3000"]
        DBJSON[/"src/main/resources/static/db.json"/]
        JSRV --- DBJSON
    end

    MDB[("MariaDB<br/>localhost:3306/dev_vault")]

    NG -->|"HTTP /v1 (proxy dev Angular)"| FC
    SWUI -->|"/swagger-ui.html, /v3/api-docs"| FC
    APP -->|"REST /snippets, /users"| JSRV
    APP -->|"JDBC (connessione all'avvio)"| MDB
```

Anche se gli snippet passano da json-server, MariaDB deve essere raggiungibile: Spring Data JPA apre il datasource all'avvio e, con `ddl-auto=update`, crea o aggiorna la tabella `snippets`.

---

## 5. Diagrammi di classe

### 5.1 Modello di dominio

```mermaid
classDiagram
    direction LR

    class Snippet {
        <<Entity · tabella snippets>>
        -Long id  «@Id, IDENTITY»
        -String title
        -String description
        -String code
        -String language
        -boolean isFavorite
        -Date createdAt
        -Date updatedAt
        -String[] tags
        +Snippet()
        +Snippet(id, title, description, code, language, isFavorite, tags)
        +getId() Long
        +setId(Long)
        +getIsFavorite() boolean
        +setIsFavorite(boolean)
        ...getter e setter()
    }

    class User {
        -int id
        -String username
        -String email
        -String displayName
        -String password  «WRITE_ONLY, hash BCrypt»
        ...getter e setter()
    }

    class LoginRequest {
        <<record>>
        +String username  «@NotBlank»
        +String password  «@NotBlank»
    }

    class LoginResponse {
        <<record>>
        +String token
        +User user
    }

    LoginResponse --> User : user
```

Note:

- `Snippet` è sia entità JPA sia DTO JSON: lo stesso oggetto viene deserializzato dalle risposte di json-server e salvato da Hibernate.
- In `User` la password è annotata `@JsonProperty(access = WRITE_ONLY)`: viene letta da `db.json` ma non compare mai nelle risposte, nemmeno dentro `LoginResponse`.
- Non esiste ancora una relazione tra `Snippet` e `User`: gli snippet non sono filtrati per utente.

### 5.2 Snippet: controller, service e DAO

```mermaid
classDiagram
    direction TB

    class SnippetController {
        <<@RestController /v1/api/snippets>>
        -SnippetInterface snippetService
        +createSnippet(Snippet) ResponseEntity~Snippet~
        +updateSnippet(String id, Snippet) ResponseEntity~Snippet~
        +getSnippets() ResponseEntity~List~Snippet~~
        +getSnippetById(String id) ResponseEntity~Snippet~
        +deleteSnippet(String id) ResponseEntity~Void~
    }

    class SnippetInterface {
        <<interface>>
        +createSnippet(Snippet) Snippet
        +updateSnippet(String, Snippet) Optional~Snippet~
        +getSnippets() List~Snippet~
        +getSnippetById(String) Optional~Snippet~
        +deleteSnippet(String) boolean
    }

    class SnippetServiceImpl {
        <<@Service>>
        -SnipperDao snipperDao
        +SnippetServiceImpl(@Qualifier("snippetRestImpl") SnipperDao)
    }

    class SnipperDao {
        <<interface>>
        +getSnippets() List~Snippet~
        +getSnippetById(String) Snippet
        +createSnippet(Snippet) Snippet
        +updateSnippet(String, Snippet) Snippet
        +deleteSnippet(String) boolean
    }

    class SnippetRestImpl {
        <<@Service "snippetRestImpl">>
        -String SNIPPET_BY_ID$
        -RestClient restClient
        +SnippetRestImpl(RestClient.Builder)
    }

    class SnippetDaoImpl {
        <<@Service "snippetDaoImpl">>
        -SnippetRepository snippetRepository
        +SnippetDaoImpl(SnippetRepository)
    }

    class SnippetRepository {
        <<interface>>
    }

    class JpaRepository~Snippet, Long~ {
        <<interface · Spring Data>>
        +findAll() List~Snippet~
        +findById(Long) Optional~Snippet~
        +save(Snippet) Snippet
        +deleteById(Long)
    }

    class RestClient {
        <<Spring Web>>
    }

    SnippetController --> SnippetInterface : usa
    SnippetInterface <|.. SnippetServiceImpl
    SnippetServiceImpl --> SnipperDao : usa
    SnipperDao <|.. SnippetRestImpl
    SnipperDao <|.. SnippetDaoImpl
    SnippetRestImpl --> RestClient
    SnippetDaoImpl --> SnippetRepository
    JpaRepository <|-- SnippetRepository
    SnippetController ..> Snippet
    SnippetServiceImpl ..> Snippet
    SnipperDao ..> Snippet
```

Le due implementazioni di `SnipperDao` sono intercambiabili: per passare a MariaDB basta cambiare il qualifier nel costruttore di `SnippetServiceImpl` da `snippetRestImpl` a `snippetDaoImpl` (vedi [Limiti noti](#9-limiti-noti) per gli adattamenti ancora necessari).

### 5.3 Autenticazione

```mermaid
classDiagram
    direction TB

    class AuthController {
        <<@RestController /v1/api/auth>>
        -AuthInterface authService
        +login(LoginRequest) ResponseEntity~?~
        +register() String
        +logout() String
        +forgotPassword() String
        +resetPassword() String
        +me(Jwt) Map~String, Object~
    }

    class AuthInterface {
        <<interface>>
        +login(String username, String password) Optional~LoginResponse~
    }

    class AuthServiceImpl {
        <<@Service>>
        -UserDao userDao
        -PasswordEncoder passwordEncoder
        -JwtEncoder jwtEncoder
        -Duration expiration
        +login(String, String) Optional~LoginResponse~
        -createToken(String username, int userId) String
    }

    class UserDao {
        <<interface>>
        +findByUsername(String) Optional~User~
    }

    class UserDaoImpl {
        <<@Service>>
        -RestClient restClient
        +findByUsername(String) Optional~User~
    }

    class PasswordEncoder {
        <<Spring Security · BCrypt>>
    }

    class JwtEncoder {
        <<Spring Security · Nimbus>>
    }

    AuthController --> AuthInterface
    AuthInterface <|.. AuthServiceImpl
    AuthServiceImpl --> UserDao
    AuthServiceImpl --> PasswordEncoder
    AuthServiceImpl --> JwtEncoder
    UserDao <|.. UserDaoImpl
    AuthController ..> LoginRequest
    AuthServiceImpl ..> LoginResponse
    UserDaoImpl ..> User
```

### 5.4 Configurazione

```mermaid
classDiagram
    direction LR

    class DevVaultApplication {
        <<@SpringBootApplication>>
        +main(String[])$
    }

    class SecurityConfiguration {
        <<@Configuration>>
        +securityFilterChain(HttpSecurity) SecurityFilterChain
    }

    class JwtConfiguration {
        <<@Configuration>>
        -SecretKey key
        +JwtConfiguration(@Value secret)
        +jwtEncoder() JwtEncoder
        +jwtDecoder() JwtDecoder
        +passwordEncoder() PasswordEncoder
    }

    class SwaggerConfig {
        <<@Configuration>>
        -String BEARER_SCHEME$
        +devVaultOpenAPI() OpenAPI
    }

    class HomeController {
        <<@Controller>>
        +index() String
    }

    SecurityConfiguration ..> JwtConfiguration : usa JwtDecoder
```

---

## 6. Diagrammi di sequenza

### 6.1 Login

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant F as Security filter chain
    participant AC as AuthController
    participant AS as AuthServiceImpl
    participant UD as UserDaoImpl
    participant JS as json-server
    participant PE as PasswordEncoder
    participant JE as JwtEncoder

    Client->>F: POST /v1/api/auth/login {username, password}
    Note over F: endpoint pubblico (permitAll)
    F->>AC: login(LoginRequest)
    AC->>AC: @Valid (username e password non vuoti)
    AC->>AS: login(username, password)
    AS->>UD: findByUsername(username)
    UD->>JS: GET /users?username=...
    JS-->>UD: [User]
    UD-->>AS: Optional<User>
    AS->>PE: matches(password, hash)
    alt credenziali valide
        PE-->>AS: true
        AS->>JE: encode(iss=devvault, sub, uid, iat, exp)
        JE-->>AS: token
        AS-->>AC: Optional<LoginResponse>
        AC-->>Client: 200 {token, user}
    else utente assente o password errata
        AS-->>AC: Optional.empty()
        AC-->>Client: 401 {message: "Credenziali non valide"}
    end
```

### 6.2 Richiesta autenticata (dettaglio snippet)

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant F as Security filter chain
    participant JD as JwtDecoder
    participant SC as SnippetController
    participant SS as SnippetServiceImpl
    participant DAO as SnippetRestImpl
    participant JS as json-server

    Client->>F: GET /v1/api/snippets/{id}<br/>Authorization: Bearer <token>
    F->>JD: decode(token)
    alt token assente, scaduto o firma non valida
        JD-->>F: errore
        F-->>Client: 401
    else token valido
        JD-->>F: Jwt
        F->>SC: getSnippetById(id)
        SC->>SS: getSnippetById(id)
        SS->>DAO: getSnippetById(id)
        DAO->>JS: GET /snippets/{id}
        alt trovato
            JS-->>DAO: 200 Snippet
            DAO-->>SS: Snippet
            SS-->>SC: Optional.of(snippet)
            SC-->>Client: 200 Snippet
        else non trovato
            JS-->>DAO: 404
            DAO-->>SS: HttpClientErrorException.NotFound
            SS-->>SC: Optional.empty()
            SC-->>Client: 404
        end
    end
```

### 6.3 Creazione snippet

```mermaid
sequenceDiagram
    autonumber
    actor Client
    participant SC as SnippetController
    participant SS as SnippetServiceImpl
    participant DAO as SnipperDao (attivo: SnippetRestImpl)
    participant ST as json-server / MariaDB

    Client->>SC: POST /v1/api/snippets/ (Bearer)
    SC->>SS: createSnippet(snippet)
    SS->>SS: createdAt = updatedAt = now
    SS->>DAO: createSnippet(snippet)
    DAO->>ST: POST /snippets oppure save()
    ST-->>DAO: Snippet con id
    DAO-->>SS: Snippet
    SS-->>SC: Snippet
    SC-->>Client: 201 Snippet
```

---

## 7. Sicurezza

```mermaid
flowchart TD
    R[Richiesta HTTP] --> O{OPTIONS?}
    O -->|sì| OK[permitAll]
    O -->|no| P{"Percorso pubblico?<br/>/ · /error · /swagger-ui/** · /v3/api-docs/**<br/>POST auth/login · register · forgot-password"}
    P -->|sì| OK
    P -->|no| B{Bearer JWT valido?}
    B -->|sì| C[Controller]
    B -->|no| E[401 Unauthorized]
    OK --> C
```

- **Stateless**: nessuna sessione HTTP (`SessionCreationPolicy.STATELESS`), CSRF disabilitato.
- **JWT**: HS256 con chiave simmetrica da `devvault.jwt.secret` (almeno 32 byte, altrimenti l'avvio fallisce). Claim: `iss=devvault`, `sub=username`, `uid=id utente`, `iat`, `exp` (default 60 minuti).
- **Password**: hash BCrypt in `db.json`, verificate con `BCryptPasswordEncoder`.
- **CORS**: `@CrossOrigin("http://localhost:4200")` su `SnippetController` e `AuthController`; in sviluppo il frontend Angular passa comunque dal proxy, quindi le richieste sono same-origin.

---

## 8. Endpoint

| Metodo | Percorso | Auth | Stato | Risposta |
| --- | --- | --- | --- | --- |
| GET | `/` | no | implementato | `Welcome to DevVault API!` |
| POST | `/v1/api/auth/login` | no | implementato | `200 {token, user}` / `401` |
| GET | `/v1/api/auth/me` | sì | implementato | `{id, username}` dal JWT |
| POST | `/v1/api/auth/register` | no | segnaposto | stringa `register` |
| POST | `/v1/api/auth/forgot-password` | no | segnaposto | stringa `forgot-password` |
| POST | `/v1/api/auth/logout` | sì | segnaposto | stringa `logout` |
| POST | `/v1/api/auth/reset-password` | sì | segnaposto | stringa `reset-password` |
| GET | `/v1/api/snippets/` | sì | implementato | `200 [Snippet]` |
| GET | `/v1/api/snippets/{id}` | sì | implementato | `200 Snippet` / `404` |
| POST | `/v1/api/snippets/` | sì | implementato | `201 Snippet` |
| PUT | `/v1/api/snippets/{id}` | sì | implementato | `200 Snippet` / `404` |
| DELETE | `/v1/api/snippets/{id}` | sì | implementato | `204` |

Gli URL di elenco e creazione richiedono lo slash finale (`/v1/api/snippets/`).

---

## 9. Limiti noti

Punti da tenere presenti, soprattutto prima di attivare `SnippetDaoImpl`:

- **Id non uniformi**: `SnippetDaoImpl` converte l'id con `Long.parseLong`; un id non numerico (come quelli generati da json-server, es. `A3x_XAhHqbU`) solleva `NumberFormatException`, che oggi non viene gestita e produce un 500.
- **404 legati a json-server**: `SnippetServiceImpl` riconosce il "non trovato" solo da `HttpClientErrorException.NotFound`. Con JPA `getSnippetById` restituisce `null` (gestito), ma `updateSnippet` con un id inesistente fa un `save` che crea un nuovo record invece di dare 404.
- **Delete senza 404**: entrambe le implementazioni restituiscono sempre `true`. Con json-server un id inesistente solleva `HttpClientErrorException.NotFound`, che il service non intercetta (risposta 500); con JPA `deleteById` lo ignora e la risposta è 204. In nessun caso si ottiene il 404 documentato.
- **Nessun filtro per utente**: gli snippet non hanno un proprietario; qualsiasi utente autenticato vede e modifica tutti gli snippet. I 403 documentati in OpenAPI non vengono mai prodotti.
- **`tags` come `String[]`**: Hibernate mappa l'array su una colonna JSON; per questo `application.properties` forza `MariaDBDialect`.
- **Utenti solo su json-server**: `UserDaoImpl` non ha ancora una controparte JPA.
- **URL di json-server cablato**: `http://localhost:3000` è scritto nel codice di `SnippetRestImpl` e `UserDaoImpl`, non in configurazione.
