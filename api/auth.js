import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from './db.js';

// --- Password (bcrypt costo 12, compatibile con il seed.sql) ---

export function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

export function verificaPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

// --- Token JWT ---

export function creaToken(utente) {
  return jwt.sign(
    { sub: String(utente.utente_id), ruolo: utente.ruolo },
    config.jwtSecret,
    { algorithm: 'HS256', expiresIn: config.jwtExpiresIn }
  );
}

export function verificaToken(token) {
  return jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
}

// --- Middleware di autenticazione e ruoli ---

export function autentica(req, res, next) {
  const intestazione = req.get('Authorization') ?? '';
  const [schema, token] = intestazione.split(' ');

  if (schema !== 'Bearer' || !token) {
    res.set('WWW-Authenticate', 'Bearer');
    return res.status(401).json({ errore: 'Token mancante' });
  }

  try {
    const payload = verificaToken(token);
    req.utente = { id: Number(payload.sub), ruolo: payload.ruolo };
    next();
  } catch (err) {
    res.set('WWW-Authenticate', 'Bearer error="invalid_token"');
    const errore = err.name === 'TokenExpiredError' ? 'Token scaduto' : 'Token non valido';
    return res.status(401).json({ errore });
  }
}

export function richiediRuolo(...ruoliAmmessi) {
  return (req, res, next) => {
    if (!req.utente) {
      res.set('WWW-Authenticate', 'Bearer');
      return res.status(401).json({ errore: 'Token mancante' });
    }
    if (!ruoliAmmessi.includes(req.utente.ruolo)) {
      return res.status(403).json({ errore: 'Operazione non consentita per il tuo ruolo' });
    }
    next();
  };
}

export const soloReferenti = richiediRuolo('Referente Academy');
export const soloDipendenti = richiediRuolo('Dipendente');
