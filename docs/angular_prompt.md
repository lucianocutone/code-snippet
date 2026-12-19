# Prompt per generazione progetto Angular 22

Agisci come un Senior Frontend Developer esperto in Angular e architetture enterprise. Il tuo compito è inizializzare e configurare una nuova applicazione **Angular 22** nella directory `/Users/lucianocutone/Desktop/develop/code-snippet/frontend/angular`.

## 1. Analisi del Backend
* Ispeziona il progetto Spring Boot situato in `/Users/lucianocutone/Desktop/develop/code-snippet/be/spring-boot`.
* Identifica la porta del server, l'eventuale context-path, gli endpoint REST esposti, i DTO/modelli di dati e le configurazioni CORS/autenticazione, in modo da allineare servizi, interfacce TypeScript e proxy/environment del frontend.

## 2. Setup e Architettura Angular 22
* Crea il progetto nella cartella `/Users/lucianocutone/Desktop/develop/code-snippet/frontend/angular` utilizzando le best practice di Angular 22 (standalone components, Signals, nuovo control flow `@if`/`@for`, `inject()`, lazy loading sulle rotte, Strict Mode attivo).
* Struttura il progetto in modo modulare e scalabile (es. `core/`, `shared/`, `features/`, `layout/`).

## 3. UI e Design Responsive
* Installa e configura **Angular Material** (con supporto ai temi/Material 3).
* Crea un layout principale responsive (es. toolbar superiore + sidenav adattiva con `BreakpointObserver`) che si adatti in modo fluido a **desktop, tablet e smartphone**.
* Implementa le prime viste/componenti funzionali collegati agli endpoint rilevati dal backend Spring Boot.

## 4. Qualità del Codice (ESLint & Prettier)
* Configura **ESLint** (con regole specifiche per Angular e TypeScript) e **Prettier**.
* Assicurati che ESLint e Prettier lavorino senza conflitti (`eslint-config-prettier`) e aggiungi gli script npm `lint` e `format` nel `package.json`.

## 5. Gestione degli Environment
* Configura **3 ambienti distinti** in `src/environments/` e nel file `angular.json` (`fileReplacements`):
  * `environment.dev.ts` (sviluppo locale, puntato al backend Spring Boot locale)
  * `environment.qa.ts` (ambiente di test/QA)
  * `environment.prod.ts` (produzione)
* Aggiungi gli script di build dedicati nel `package.json` (`build:dev`, `build:qa`, `build:prod`).

## 6. Internazionalizzazione (i18n)
* Installa e configura **`@ngx-translate/core`** e **`@ngx-translate/http-loader`**.
* Crea i file di traduzione `it.json` (Italiano) e `en.json` (Inglese) in `public/assets/i18n/` (o `src/assets/i18n/`).
* Imposta l'italiano come lingua predefinita (con fallback sull'inglese) e inserisci un selettore di lingua nella barra di navigazione.

## Output richiesto
Esegui i comandi necessari per creare il progetto, installare le dipendenze, generare i file di configurazione e il codice base funzionante. Al termine, fornisci un riepilogo della struttura creata e i comandi per avviare l'app.
