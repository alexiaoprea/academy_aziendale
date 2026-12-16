-- =====================================================================
-- Academy aziendale: gestione di percorsi formativi interni
-- PostgreSQL 17
--
-- Esecuzione (da eseguire in un database dedicato, ad esempio "academy"):
--   psql -U utente_app -d academy -f db/schema.sql
--
-- ATTENZIONE: lo script elimina e ricrea le tabelle, quindi cancella
-- tutti i dati presenti. Serve a poter ripartire da zero durante lo sviluppo.
-- =====================================================================

BEGIN;

DROP TABLE IF EXISTS assegnazioni_corsi;
DROP TABLE IF EXISTS corsi;
DROP TABLE IF EXISTS categorie_corso;
DROP TABLE IF EXISTS utenti;

-- ---------------------------------------------------------------------
-- Utenti
-- ---------------------------------------------------------------------
CREATE TABLE utenti (
    utente_id      INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome           VARCHAR(50)  NOT NULL CHECK (btrim(nome) <> ''),
    cognome        VARCHAR(50)  NOT NULL CHECK (btrim(cognome) <> ''),
    email          VARCHAR(100) NOT NULL UNIQUE CHECK (position('@' IN email) > 1),
    password_hash  VARCHAR(255) NOT NULL,
    ruolo          VARCHAR(30)  NOT NULL DEFAULT 'Dipendente'
                   CHECK (ruolo IN ('Dipendente', 'Referente Academy')),
    data_creazione TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- Categorie dei corsi (Sicurezza, Sviluppo Software, Soft Skills, ...)
-- ---------------------------------------------------------------------
CREATE TABLE categorie_corso (
    categoria_id   INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome           VARCHAR(100) NOT NULL UNIQUE CHECK (btrim(nome) <> '')
);

-- ---------------------------------------------------------------------
-- Catalogo dei corsi interni
-- ---------------------------------------------------------------------
CREATE TABLE corsi (
    corso_id       INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    titolo         VARCHAR(150) NOT NULL CHECK (btrim(titolo) <> ''),
    descrizione    TEXT         NOT NULL DEFAULT '',
    categoria_id   INTEGER      NOT NULL REFERENCES categorie_corso (categoria_id) ON DELETE RESTRICT,
    durata_ore     NUMERIC(5,2) NOT NULL CHECK (durata_ore > 0),
    obbligatorio   BOOLEAN      NOT NULL DEFAULT false,
    attivo         BOOLEAN      NOT NULL DEFAULT true,
    data_creazione TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- Assegnazioni dei corsi ai dipendenti
-- ON DELETE RESTRICT su corso_id impedisce a livello DB di eliminare
-- un corso che ha già assegnazioni collegate, come richiesto dalla traccia.
-- ---------------------------------------------------------------------
CREATE TABLE assegnazioni_corsi (
    assegnazione_id    INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    corso_id           INTEGER     NOT NULL REFERENCES corsi (corso_id) ON DELETE RESTRICT,
    utente_id          INTEGER     NOT NULL REFERENCES utenti (utente_id) ON DELETE CASCADE,
    assegnato_da_id    INTEGER     REFERENCES utenti (utente_id) ON DELETE SET NULL,
    data_assegnazione  DATE        NOT NULL DEFAULT CURRENT_DATE,
    data_scadenza      DATE        NOT NULL,
    stato              VARCHAR(20) NOT NULL DEFAULT 'Assegnato'
                       CHECK (stato IN ('Assegnato', 'Completato', 'Scaduto', 'Annullato')),
    data_completamento DATE,

    -- La data di scadenza non può precedere la data di assegnazione
    CONSTRAINT assegnazioni_scadenza_ck CHECK (data_scadenza >= data_assegnazione),

    -- Coerenza tra stato e data_completamento:
    -- 1. Se Completato, data_completamento deve essere valorizzata e >= data_assegnazione.
    -- 2. Negli altri stati (Assegnato, Scaduto, Annullato), data_completamento deve essere NULL.
    CONSTRAINT assegnazioni_completamento_ck CHECK (
        (stato = 'Completato' AND data_completamento IS NOT NULL AND data_completamento >= data_assegnazione)
        OR (stato <> 'Completato' AND data_completamento IS NULL)
    )
);

-- Indici utili per filtri e statistiche mensili/per categoria
CREATE INDEX idx_assegnazioni_utente ON assegnazioni_corsi (utente_id);
CREATE INDEX idx_assegnazioni_corso  ON assegnazioni_corsi (corso_id);
CREATE INDEX idx_assegnazioni_stato  ON assegnazioni_corsi (stato);
CREATE INDEX idx_assegnazioni_data   ON assegnazioni_corsi (data_assegnazione);

COMMIT;