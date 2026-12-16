-- =====================================================================
-- Academy aziendale: dati di test
-- Da eseguire dopo schema.sql:
--   psql -U utente_app -d academy -f db/seed.sql
--
-- Tutti gli utenti hanno la stessa password: Password123!
-- (hash bcrypt con costo 12)
--
-- Utenti:
--   Referenti Academy: laura.bianchi@azienda.example, marco.ferri@azienda.example
--   Dipendenti:        mario.rossi, giulia.verdi, luca.esposito, sara.colombo,
--                      paolo.ricci (@azienda.example)
--                      elena.marino@azienda.example (nessun corso assegnato - test elenco vuoto)
-- =====================================================================

BEGIN;

-- Svuota le tabelle e riparte con gli id da 1, così lo script si può rieseguire.
TRUNCATE assegnazioni_corsi, corsi, categorie_corso, utenti RESTART IDENTITY CASCADE;

-- ---------------------------------------------------------------------
-- Utenti
-- ---------------------------------------------------------------------
INSERT INTO utenti (nome, cognome, email, password_hash, ruolo) VALUES
  ('Laura', 'Bianchi',  'laura.bianchi@azienda.example', '$2a$12$alvKs7gYG3Fm/CS6HPdAgOOHXaDVcOmHZng.yRuqSpkFMZYQht7bq', 'Referente Academy'),
  ('Marco', 'Ferri',    'marco.ferri@azienda.example',   '$2a$12$V/hu0XnTK/.vMmNH6aQUkeIVq11UCUOMKi6ldYo6Yo/cPnCcsJK3.', 'Referente Academy'),
  ('Mario', 'Rossi',    'mario.rossi@azienda.example',   '$2a$12$0.2lKXVy15CaZvFuKABmNO2jVrivKAMeXFb/EXAkGQMqfiLjNcPXG', 'Dipendente'),
  ('Giulia','Verdi',    'giulia.verdi@azienda.example',  '$2a$12$AmGQZhj4j2aOMNQ9e/CsuOYLzHbxe4G51ZOG7DAb22N4FXjmzFTIe', 'Dipendente'),
  ('Luca',  'Esposito', 'luca.esposito@azienda.example', '$2a$12$F4y3zKQP0IZeaav07waANenMAJ6BPxjwqcTMsq8Z47vPR1iuIQKom', 'Dipendente'),
  ('Sara',  'Colombo',  'sara.colombo@azienda.example',  '$2a$12$TXrsMAO1kMSuf/1V05M1YeISdeNJxJG1/Iwfm7iEzw3BlPKhNiJEG', 'Dipendente'),
  ('Paolo', 'Ricci',    'paolo.ricci@azienda.example',   '$2a$12$9X53pOKYwLy.MlMK2wiYA.Tl5rSEhLzcFAFyPDf4Q6YxRu66zp6YW', 'Dipendente'),
  ('Elena', 'Marino',   'elena.marino@azienda.example',  '$2a$12$/mh2BxA78z.l0hHM3qSk9.S.qErJCbQbaSfE/WUayF2BDiJgLKNpu', 'Dipendente');

-- ---------------------------------------------------------------------
-- Categorie corsi
-- ---------------------------------------------------------------------
INSERT INTO categorie_corso (nome) VALUES
  ('Sicurezza e Compliance'),
  ('Sviluppo Software'),
  ('Soft Skills e Leadership'),
  ('Cloud e DevOps'),
  ('Data & AI');

-- ---------------------------------------------------------------------
-- Catalogo corsi
-- ---------------------------------------------------------------------
INSERT INTO corsi (titolo, descrizione, categoria_id, durata_ore, obbligatorio, attivo)
SELECT v.titolo, v.descrizione, c.categoria_id, v.durata_ore, v.obbligatorio, v.attivo
FROM (VALUES
  ('Sicurezza sul lavoro D.Lgs. 81/08',      'Formazione generale e specifica sui rischi aziendali e prevenzione.',           'Sicurezza e Compliance',   8.00, true,  true),
  ('GDPR e Privacy aziendale',               'Trattamento dei dati personali, normativa europea e buone pratiche interne.',   'Sicurezza e Compliance',   4.00, true,  true),
  ('Cybersecurity Awareness',                'Riconoscimento phishing, gestione password e protezione dei dispositivi.',      'Sicurezza e Compliance',   3.50, true,  true),
  ('Architetture REST e Node.js',            'Progettazione di API RESTful sicure, validazione e gestione degli errori.',     'Sviluppo Software',       16.00, false, true),
  ('Frontend Moderno con React',             'Componenti, gestione dello stato, routing e integrazione con API.',           'Sviluppo Software',       20.00, false, true),
  ('Comunicazione Efficace e Feedback',      'Tecniche di comunicazione assertiva, ascolto attivo e gestione dei conflitti.', 'Soft Skills e Leadership', 6.00, false, true),
  ('Time Management e Priorità',             'Organizzazione del lavoro per obiettivi e gestione delle scadenze.',            'Soft Skills e Leadership', 4.50, false, true),
  ('Docker e Containerizzazione',            'Creazione di immagini, Docker Compose e deploy in ambienti di staging.',        'Cloud e DevOps',          12.00, false, true),
  ('Introduzione all''AI Generativa',        'Prompt engineering, casi d''uso aziendali e linee guida sull''uso sicuro.',     'Data & AI',                5.00, false, true),
  ('Corso Legacy AngularJS (Deprecato)',     'Corso obsoleto mantenuto solo per storico assegnazioni.',                       'Sviluppo Software',       10.00, false, false),
  ('Corso Pilota Blockchain (Bozza)',        'Corso attivo senza alcuna assegnazione: utile per testare DELETE /corsi.',     'Data & AI',                6.00, false, true)
) AS v(titolo, descrizione, categoria_nome, durata_ore, obbligatorio, attivo)
JOIN categorie_corso c ON c.nome = v.categoria_nome;

-- ---------------------------------------------------------------------
-- Assegnazioni corsi ai dipendenti (Settembre - Dicembre 2026)
-- ---------------------------------------------------------------------
INSERT INTO assegnazioni_corsi
  (utente_id, corso_id, assegnato_da_id, data_assegnazione, data_scadenza, stato, data_completamento)
SELECT u.utente_id,
       co.corso_id,
       ref.utente_id,
       v.data_assegnazione::date,
       v.data_scadenza::date,
       v.stato,
       v.data_completamento::date
FROM (VALUES
  -- Mario Rossi (Completati, Assegnati in corso, Scaduto)
  ('mario.rossi@azienda.example',   'Sicurezza sul lavoro D.Lgs. 81/08', 'laura.bianchi@azienda.example', '2026-09-01', '2026-09-30', 'Completato', '2026-09-18'),
  ('mario.rossi@azienda.example',   'GDPR e Privacy aziendale',          'laura.bianchi@azienda.example', '2026-10-05', '2026-10-31', 'Completato', '2026-10-20'),
  ('mario.rossi@azienda.example',   'Architetture REST e Node.js',       'marco.ferri@azienda.example',   '2026-11-02', '2026-11-30', 'Scaduto',    NULL),
  ('mario.rossi@azienda.example',   'Docker e Containerizzazione',       'marco.ferri@azienda.example',   '2026-12-01', '2026-12-28', 'Assegnato',  NULL),

  -- Giulia Verdi (Completati, Annullato, Assegnato)
  ('giulia.verdi@azienda.example',  'Sicurezza sul lavoro D.Lgs. 81/08', 'laura.bianchi@azienda.example', '2026-09-01', '2026-09-30', 'Completato', '2026-09-12'),
  ('giulia.verdi@azienda.example',  'Frontend Moderno con React',        'marco.ferri@azienda.example',   '2026-10-10', '2026-11-15', 'Completato', '2026-11-04'),
  ('giulia.verdi@azienda.example',  'Corso Legacy AngularJS (Deprecato)','marco.ferri@azienda.example',   '2026-10-12', '2026-11-20', 'Annullato',  NULL),
  ('giulia.verdi@azienda.example',  'Introduzione all''AI Generativa',   'laura.bianchi@azienda.example', '2026-12-03', '2026-12-30', 'Assegnato',  NULL),

  -- Luca Esposito (Completati e Scaduti su più categorie)
  ('luca.esposito@azienda.example', 'GDPR e Privacy aziendale',          'laura.bianchi@azienda.example', '2026-09-10', '2026-10-10', 'Completato', '2026-09-29'),
  ('luca.esposito@azienda.example', 'Comunicazione Efficace e Feedback', 'laura.bianchi@azienda.example', '2026-10-15', '2026-11-15', 'Completato', '2026-11-10'),
  ('luca.esposito@azienda.example', 'Cybersecurity Awareness',           'marco.ferri@azienda.example',   '2026-11-05', '2026-11-25', 'Scaduto',    NULL),
  ('luca.esposito@azienda.example', 'Time Management e Priorità',        'laura.bianchi@azienda.example', '2026-12-02', '2026-12-22', 'Assegnato',  NULL),

  -- Sara Colombo (Alto tasso di completamento)
  ('sara.colombo@azienda.example',  'Sicurezza sul lavoro D.Lgs. 81/08', 'laura.bianchi@azienda.example', '2026-09-05', '2026-10-05', 'Completato', '2026-09-22'),
  ('sara.colombo@azienda.example',  'Cybersecurity Awareness',           'laura.bianchi@azienda.example', '2026-10-01', '2026-10-30', 'Completato', '2026-10-14'),
  ('sara.colombo@azienda.example',  'Introduzione all''AI Generativa',   'marco.ferri@azienda.example',   '2026-11-10', '2026-12-05', 'Completato', '2026-11-28'),
  ('sara.colombo@azienda.example',  'Comunicazione Efficace e Feedback', 'laura.bianchi@azienda.example', '2026-12-04', '2026-12-29', 'Assegnato',  NULL),

  -- Paolo Ricci (Mix di stati)
  ('paolo.ricci@azienda.example',   'GDPR e Privacy aziendale',          'marco.ferri@azienda.example',   '2026-09-15', '2026-10-15', 'Scaduto',    NULL),
  ('paolo.ricci@azienda.example',   'Docker e Containerizzazione',       'marco.ferri@azienda.example',   '2026-10-20', '2026-11-30', 'Completato', '2026-11-18'),
  ('paolo.ricci@azienda.example',   'Architetture REST e Node.js',       'marco.ferri@azienda.example',   '2026-11-12', '2026-12-10', 'Annullato',  NULL),
  ('paolo.ricci@azienda.example',   'Cybersecurity Awareness',           'laura.bianchi@azienda.example', '2026-12-01', '2026-12-20', 'Assegnato',  NULL)
) AS v(email_dipendente, titolo_corso, email_referente, data_assegnazione, data_scadenza, stato, data_completamento)
JOIN utenti u           ON u.email = v.email_dipendente
JOIN corsi co           ON co.titolo = v.titolo_corso
LEFT JOIN utenti ref    ON ref.email = v.email_referente;

COMMIT;