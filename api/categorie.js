import { Router } from 'express';
import { pool } from './db.js';
import { autentica, soloReferenti } from './auth.js';

const router = Router();

// GET /api/categorie (autenticata - elenco categorie ordinate per nome)
router.get('/', autentica, async (req, res) => {
  const { rows } = await pool.query(
    `SELECT categoria_id, nome
     FROM categorie_corso
     ORDER BY nome ASC`
  );

  return res.json(
    rows.map((c) => ({
      id: c.categoria_id,
      nome: c.nome,
    }))
  );
});

// POST /api/categorie (solo Referente Academy)
router.post('/', autentica, soloReferenti, async (req, res) => {
  const { nome } = req.body ?? {};

  if (typeof nome !== 'string') {
    return res.status(400).json({ errore: 'Il nome della categoria è obbligatorio' });
  }

  const nomePulito = nome.trim();
  if (nomePulito === '') {
    return res.status(400).json({ errore: 'Il nome della categoria non può essere vuoto' });
  }
  if (nomePulito.length > 100) {
    return res.status(400).json({ errore: 'Il nome della categoria può avere al massimo 100 caratteri' });
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO categorie_corso (nome)
       VALUES ($1)
       RETURNING categoria_id, nome`,
      [nomePulito]
    );

    const c = rows[0];
    return res.status(201).json({
      id: c.categoria_id,
      nome: c.nome,
    });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ errore: 'Esiste già una categoria con questo nome' });
    }
    throw err;
  }
});

export default router;
