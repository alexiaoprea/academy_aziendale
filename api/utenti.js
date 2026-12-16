import { Router } from 'express';
import { pool } from './db.js';
import {
  autentica,
  soloReferenti,
  hashPassword,
  verificaPassword,
  creaToken,
} from './auth.js';

const router = Router();

// POST /api/utenti/register (pubblica)
router.post('/register', async (req, res) => {
  const { nome, cognome, email, password } = req.body ?? {};

  if (
    typeof nome !== 'string' ||
    typeof cognome !== 'string' ||
    typeof email !== 'string' ||
    typeof password !== 'string'
  ) {
    return res.status(400).json({ errore: 'Nome, cognome, email e password sono obbligatori' });
  }

  const nomePulito = nome.trim();
  const cognomePulito = cognome.trim();
  const emailPulita = email.trim().toLowerCase();

  if (nomePulito === '' || cognomePulito === '') {
    return res.status(400).json({ errore: 'Nome e cognome non possono essere vuoti' });
  }
  if (nomePulito.length > 50 || cognomePulito.length > 50) {
    return res.status(400).json({ errore: 'Nome e cognome possono avere al massimo 50 caratteri' });
  }
  if (emailPulita.indexOf('@') < 1) {
    return res.status(400).json({ errore: 'Email non valida' });
  }
  if (emailPulita.length > 100) {
    return res.status(400).json({ errore: 'Email troppo lunga (massimo 100 caratteri)' });
  }
  if (password.length < 8) {
    return res.status(400).json({ errore: 'La password deve avere almeno 8 caratteri' });
  }

  const passwordHash = await hashPassword(password);

  try {
    // Il ruolo non viene letto dal client: nel DB il default è 'Dipendente'
    const { rows } = await pool.query(
      `INSERT INTO utenti (nome, cognome, email, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING utente_id, nome, cognome, email, ruolo`,
      [nomePulito, cognomePulito, emailPulita, passwordHash]
    );

    const u = rows[0];
    return res.status(201).json({
      id: u.utente_id,
      nome: u.nome,
      cognome: u.cognome,
      email: u.email,
      ruolo: u.ruolo,
    });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ errore: 'Email già registrata' });
    }
    throw err;
  }
});

// POST /api/utenti/login (pubblica)
router.post('/login', async (req, res) => {
  const { email, password } = req.body ?? {};

  if (typeof email !== 'string' || typeof password !== 'string' || password === '') {
    return res.status(400).json({ errore: 'Email e password sono obbligatorie' });
  }

  const { rows } = await pool.query(
    `SELECT utente_id, nome, cognome, email, ruolo, password_hash
     FROM utenti
     WHERE lower(email) = lower($1)`,
    [email.trim()]
  );

  const utente = rows[0];
  if (!utente || !(await verificaPassword(password, utente.password_hash))) {
    return res.status(401).json({ errore: 'Credenziali non valide' });
  }

  return res.json({
    token: creaToken(utente),
    utente: {
      id: utente.utente_id,
      nome: utente.nome,
      cognome: utente.cognome,
      email: utente.email,
      ruolo: utente.ruolo,
    },
  });
});

// POST /api/utenti/logout (autenticata - con JWT stateless il token va rimosso dal frontend)
router.post('/logout', autentica, (req, res) => {
  return res.json({ messaggio: 'Logout effettuato' });
});

// GET /api/utenti/me (autenticata)
router.get('/me', autentica, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT utente_id, nome, cognome, email, ruolo
     FROM utenti
     WHERE utente_id = $1`,
    [req.utente.id]
  );

  const u = rows[0];
  if (!u) {
    return res.status(401).json({ errore: 'Token non valido' });
  }

  return res.json({
    id: u.utente_id,
    nome: u.nome,
    cognome: u.cognome,
    email: u.email,
    ruolo: u.ruolo,
  });
});

// GET /api/utenti/dipendenti (solo Referente Academy, utile per menu a tendina e filtri)
router.get('/dipendenti', autentica, soloReferenti, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT utente_id, nome, cognome, email
     FROM utenti
     WHERE ruolo = 'Dipendente'
     ORDER BY cognome ASC, nome ASC`
  );

  return res.json(
    rows.map((u) => ({
      id: u.utente_id,
      nome: u.nome,
      cognome: u.cognome,
      email: u.email,
    }))
  );
});

export default router;
