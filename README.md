# Academy Aziendale — Gestione di percorsi formativi interni

Applicazione web full-stack per la gestione della formazione interna aziendale: permette al **Referente Academy** di gestire il catalogo corsi, assegnare percorsi formativi ai dipendenti e monitorare l'andamento tramite statistiche dedicate, e al **Dipendente** di consultare il catalogo attivo e completare i corsi assegnati entro la scadenza.

---

## Funzionalità principali

### Area Dipendente
- Registrazione autonoma (ruolo predefinito `Dipendente`) e autenticazione con token JWT.
- Elenco dei propri corsi assegnati con filtri per stato (`Assegnato`, `Completato`, `Scaduto`, `Annullato`), categoria e ricerca testuale.
- Registrazione del completamento del corso (`PUT /api/assegnazioni-corsi/:id/completa`).
- Consultazione del catalogo corsi attivi.

### Area Referente Academy
- **Catalogo e categorie**: creazione, modifica, disattivazione, riattivazione ed eliminazione corsi (bloccata con `409 Conflict` se esistono assegnazioni collegate), oltre alla creazione di nuove categorie.
- **Assegnazioni**: assegnazione di corsi attivi ai dipendenti con controllo delle date (`data_scadenza >= data_assegnazione`), proroga delle scadenze, annullamento ed eliminazione.
- **Aggiornamento automatico scadenze**: le assegnazioni in stato `Assegnato` con scadenza superata passano automaticamente a `Scaduto`.
- **Statistiche**: indicatori sintetici (totale assegnazioni, tasso di completamento, ore formative erogate, in corso/scaduti), filtri per mese e categoria, e riepiloghi per mese, categoria e dipendente.

---

## Stack tecnologico

- **Database**: PostgreSQL 17 (locale tramite Docker Compose, produzione su Render PostgreSQL).
- **Backend (`api/`)**: Node.js (ESM) + Express 5 + `pg` + `bcryptjs` + `jsonwebtoken` + `swagger-ui-express`.
- **Frontend (`web/`)**: React 19 + Vite (CSR) + `react-router-dom` + `motion`.
- **Documentazione API**: OpenAPI 3.0.3 esposta con Swagger UI su `/api/docs`.

---

## Struttura del repository

```text
.
├── db/
│   ├── schema.sql          # Schema tabelle, vincoli CHECK, indici e FK
│   └── seed.sql            # Dati di test (utenti, categorie, corsi, assegnazioni)
├── api/
│   ├── server.js           # Entrypoint Express 5, CORS, Swagger UI e mount rotte
│   ├── pool.js             # Connessione PostgreSQL (con supporto SSL su Render)
│   ├── db.js               # Configurazione ambiente e pool condiviso
│   ├── auth.js             # Hashing bcrypt, token JWT e middleware ruoli
│   ├── utenti.js           # Registrazione, login, logout, /me e lista dipendenti
│   ├── categorie.js        # Elenco e creazione categorie corso
│   ├── corsi.js            # CRUD catalogo corsi, disattivazione e riattivazione
│   ├── assegnazioni.js     # Gestione assegnazioni e aggiornamento automatico scaduti
│   ├── statistiche.js      # KPI e riepiloghi per mese, categoria e dipendente
│   ├── migrate.js          # Migrazione idempotente per il deploy
│   ├── seed.js             # Caricamento dati di prova da db/seed.sql
│   ├── openapi.json        # Specifica OpenAPI 3.0.3
│   └── mock.http           # Richieste di test per VS Code REST Client
├── web/
│   ├── index.html
│   ├── vite.config.js      # Configurazione Vite e proxy /api in locale
│   └── src/                # Pagine React, componenti UI, AuthContext, stili CSS
└── docker-compose.yml      # Container PostgreSQL 17 per lo sviluppo locale
```

---

## Modello dei dati

- **`utenti`**: `utente_id`, `nome`, `cognome`, `email` (`UNIQUE`), `password_hash`, `ruolo` (`'Dipendente'` | `'Referente Academy'`).
- **`categorie_corso`**: `categoria_id`, `nome` (`UNIQUE`).
- **`corsi`**: `corso_id`, `titolo`, `descrizione`, `categoria_id` (FK), `durata_ore` (`> 0`), `obbligatorio`, `attivo`, `data_creazione`.
- **`assegnazioni_corsi`**: `assegnazione_id`, `corso_id` (FK `ON DELETE RESTRICT`), `utente_id` (FK), `assegnato_da_id` (FK), `data_assegnazione`, `data_scadenza` (`>= data_assegnazione`), `stato` (`'Assegnato'` | `'Completato'` | `'Scaduto'` | `'Annullato'`), `data_completamento`.

---

## Avvio in locale

### Prerequisiti
- Node.js `>= 22.9`
- Docker e Docker Compose

### 1. Configurazione ambiente
Copia il file di esempio nella root e compila `JWT_SECRET` (almeno 32 caratteri):
```bash
cp .env.example .env
```

### 2. Database PostgreSQL
```bash
docker compose up -d
```
*(Al primo avvio esegue automaticamente `db/schema.sql` e `db/seed.sql`.)*

### 3. Backend API
```bash
cd api
npm install
npm run dev
```
- API attiva su `http://localhost:3000`
- Swagger UI disponibile su `http://localhost:3000/api/docs`

### 4. Frontend React
```bash
cd web
npm install
npm run dev
```
- Applicazione disponibile su `http://localhost:5173`

---

## Credenziali di test (`db/seed.sql`)

La password per tutti gli utenti di esempio è `Password123!`:

- **Referente Academy**: `chiara.moretti@academycorp.it`, `davide.santoro@academycorp.it`
- **Dipendente**: `matteo.lombardi@academycorp.it`, `federica.deluca@academycorp.it`, `simone.barbieri@academycorp.it`, `valentina.greco@academycorp.it`, `andrea.rinaldi@academycorp.it`
- **Dipendente senza corsi assegnati**: `martina.cattaneo@academycorp.it`

---

## Deploy su Render

L'applicazione è predisposta per il deploy su Render con tre servizi:
1. **PostgreSQL** (Frankfurt, Free)
2. **Web Service** (`Root Directory: api`, `Build Command: npm install`, `Start Command: npm run db:migrate && npm start`)
3. **Static Site** (`Root Directory: web`, `Build Command: npm install && npm run build`, `Publish Directory: dist`, regola Rewrite `/* -> /index.html`, variabile `VITE_API_URL`)
