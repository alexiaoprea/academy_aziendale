import { Router } from 'express';
import { pool } from './db.js';
import { autentica, soloReferenti } from './auth.js';

const router = Router();

function parsaIdPositivo(valore) {
  const n = Number(valore);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function parsaBooleanoQuery(valore) {
  if (valore === 'true') return true;
  if (valore === 'false') return false;
  return null;
}

function formattaCorso(r) {
  return {
    id: r.corso_id,
    titolo: r.titolo,
    descrizione: r.descrizione,
    categoria_id: r.categoria_id,
    categoria_nome: r.categoria_nome,
    durata_ore: Number(r.durata_ore),
    obbligatorio: r.obbligatorio,
    attivo: r.attivo,
    data_creazione: r.data_creazione,
    numero_assegnazioni: Number(r.numero_assegnazioni ?? 0),
  };
}

function validaBodyCorso(body, { attivoOpzionale = false } = {}) {
  const { titolo, descrizione = '', categoria_id, durata_ore, obbligatorio = false, attivo } = body ?? {};

  if (typeof titolo !== 'string') {
    return { errore: 'Il titolo del corso è obbligatorio' };
  }
  const titoloPulito = titolo.trim();
  if (titoloPulito === '') {
    return { errore: 'Il titolo del corso non può essere vuoto' };
  }
  if (titoloPulito.length > 150) {
    return { errore: 'Il titolo del corso può avere al massimo 150 caratteri' };
  }

  if (typeof descrizione !== 'string') {
    return { errore: 'La descrizione deve essere una stringa' };
  }
  const descrizionePulita = descrizione.trim();

  const categoriaId = parsaIdPositivo(categoria_id);
  if (!categoriaId) {
    return { errore: 'categoria_id non valido' };
  }

  const durataOre = Number(durata_ore);
  if (!Number.isFinite(durataOre) || durataOre <= 0 || durataOre > 999.99) {
    return { errore: 'durata_ore deve essere un numero maggiore di 0 e al massimo 999.99' };
  }

  if (typeof obbligatorio !== 'boolean') {
    return { errore: 'obbligatorio deve essere booleano' };
  }

  let attivoVal = true;
  if (attivoOpzionale && attivo === undefined) {
    attivoVal = null;
  } else if (attivo !== undefined) {
    if (typeof attivo !== 'boolean') {
      return { errore: 'attivo deve essere booleano' };
    }
    attivoVal = attivo;
  }

  return {
    dati: {
      titolo: titoloPulito,
      descrizione: descrizionePulita,
      categoriaId,
      durataOre: Math.round(durataOre * 100) / 100,
      obbligatorio,
      attivo: attivoVal,
    },
  };
}

const SELECT_CORSO = `
  SELECT c.corso_id,
         c.titolo,
         c.descrizione,
         c.categoria_id,
         cat.nome AS categoria_nome,
         c.durata_ore,
         c.obbligatorio,
         c.attivo,
         c.data_creazione,
         (SELECT COUNT(*)::int FROM assegnazioni_corsi a WHERE a.corso_id = c.corso_id) AS numero_assegnazioni
  FROM corsi c
  JOIN categorie_corso cat ON cat.categoria_id = c.categoria_id
`;

async function trovaCorsoPerId(id) {
  const { rows } = await pool.query(`${SELECT_CORSO} WHERE c.corso_id = $1`, [id]);
  return rows[0] ? formattaCorso(rows[0]) : null;
}

// GET /api/corsi (autenticata - filtri: categoria_id, obbligatorio, attivo)
router.get('/', autentica, async (req, res) => {
  const condizioni = [];
  const parametri = [];

  if (req.query.categoria_id !== undefined && req.query.categoria_id !== '') {
    const categoriaId = parsaIdPositivo(req.query.categoria_id);
    if (!categoriaId) {
      return res.status(400).json({ errore: 'Parametro categoria_id non valido' });
    }
    parametri.push(categoriaId);
    condizioni.push(`c.categoria_id = $${parametri.length}`);
  }

  if (req.query.obbligatorio !== undefined && req.query.obbligatorio !== '') {
    const obbligatorio = parsaBooleanoQuery(req.query.obbligatorio);
    if (obbligatorio === null) {
      return res.status(400).json({ errore: 'Parametro obbligatorio non valido (usa true o false)' });
    }
    parametri.push(obbligatorio);
    condizioni.push(`c.obbligatorio = $${parametri.length}`);
  }

  // I dipendenti vedono solo i corsi attivi nel catalogo
  if (req.utente.ruolo === 'Dipendente') {
    condizioni.push('c.attivo = true');
  } else if (req.query.attivo !== undefined && req.query.attivo !== '') {
    const attivo = parsaBooleanoQuery(req.query.attivo);
    if (attivo === null) {
      return res.status(400).json({ errore: 'Parametro attivo non valido (usa true o false)' });
    }
    parametri.push(attivo);
    condizioni.push(`c.attivo = $${parametri.length}`);
  }

  const ricerca = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (ricerca !== '') {
    parametri.push(`%${ricerca}%`);
    condizioni.push(`(c.titolo ILIKE $${parametri.length} OR c.descrizione ILIKE $${parametri.length})`);
  }

  const where = condizioni.length > 0 ? `WHERE ${condizioni.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `${SELECT_CORSO} ${where} ORDER BY c.attivo DESC, c.titolo ASC`,
    parametri
  );

  return res.json(rows.map(formattaCorso));
});

// GET /api/corsi/:id (autenticata)
router.get('/:id', autentica, async (req, res) => {
  const id = parsaIdPositivo(req.params.id);
  if (!id) {
    return res.status(400).json({ errore: 'ID corso non valido' });
  }

  const corso = await trovaCorsoPerId(id);
  if (!corso) {
    return res.status(404).json({ errore: 'Corso non trovato' });
  }

  return res.json(corso);
});

// POST /api/corsi (solo Referente Academy)
router.post('/', autentica, soloReferenti, async (req, res) => {
  const { errore, dati } = validaBodyCorso(req.body);
  if (errore) {
    return res.status(400).json({ errore });
  }

  try {
    const { rows } = await pool.query(
      `INSERT INTO corsi (titolo, descrizione, categoria_id, durata_ore, obbligatorio, attivo)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING corso_id`,
      [dati.titolo, dati.descrizione, dati.categoriaId, dati.durataOre, dati.obbligatorio, dati.attivo]
    );

    const corso = await trovaCorsoPerId(rows[0].corso_id);
    return res.status(201).json(corso);
  } catch (err) {
    if (err.code === '23503') {
      return res.status(400).json({ errore: 'Categoria non trovata' });
    }
    throw err;
  }
});

// PUT /api/corsi/:id (solo Referente Academy)
router.put('/:id', autentica, soloReferenti, async (req, res) => {
  const id = parsaIdPositivo(req.params.id);
  if (!id) {
    return res.status(400).json({ errore: 'ID corso non valido' });
  }

  const { errore, dati } = validaBodyCorso(req.body, { attivoOpzionale: true });
  if (errore) {
    return res.status(400).json({ errore });
  }

  try {
    const { rows } = await pool.query(
      `UPDATE corsi
       SET titolo = $1,
           descrizione = $2,
           categoria_id = $3,
           durata_ore = $4,
           obbligatorio = $5,
           attivo = COALESCE($6, attivo)
       WHERE corso_id = $7
       RETURNING corso_id`,
      [dati.titolo, dati.descrizione, dati.categoriaId, dati.durataOre, dati.obbligatorio, dati.attivo, id]
    );

    if (!rows[0]) {
      return res.status(404).json({ errore: 'Corso non trovato' });
    }

    const corso = await trovaCorsoPerId(id);
    return res.json(corso);
  } catch (err) {
    if (err.code === '23503') {
      return res.status(400).json({ errore: 'Categoria non trovata' });
    }
    throw err;
  }
});

async function impostaAttivoCorso(req, res, attivo) {
  const id = parsaIdPositivo(req.params.id);
  if (!id) {
    return res.status(400).json({ errore: 'ID corso non valido' });
  }

  const { rows } = await pool.query(
    `UPDATE corsi
     SET attivo = $1
     WHERE corso_id = $2
     RETURNING corso_id`,
    [attivo, id]
  );

  if (!rows[0]) {
    return res.status(404).json({ errore: 'Corso non trovato' });
  }

  const corso = await trovaCorsoPerId(id);
  return res.json(corso);
}

// PUT /api/corsi/:id/disattiva (solo Referente Academy)
router.put('/:id/disattiva', autentica, soloReferenti, (req, res) =>
  impostaAttivoCorso(req, res, false)
);

// PUT /api/corsi/:id/riattiva (solo Referente Academy)
router.put('/:id/riattiva', autentica, soloReferenti, (req, res) =>
  impostaAttivoCorso(req, res, true)
);

// DELETE /api/corsi/:id (solo Referente Academy - 409 se esistono assegnazioni collegate)
router.delete('/:id', autentica, soloReferenti, async (req, res) => {
  const id = parsaIdPositivo(req.params.id);
  if (!id) {
    return res.status(400).json({ errore: 'ID corso non valido' });
  }

  try {
    const { rowCount } = await pool.query(
      `DELETE FROM corsi WHERE corso_id = $1`,
      [id]
    );

    if (rowCount === 0) {
      return res.status(404).json({ errore: 'Corso non trovato' });
    }

    return res.json({ messaggio: 'Corso eliminato', id });
  } catch (err) {
    // ON DELETE RESTRICT su assegnazioni_corsi.corso_id
    if (err.code === '23503') {
      return res.status(409).json({
        errore: 'Impossibile eliminare il corso: esistono assegnazioni collegate. Disattiva il corso invece di eliminarlo.',
      });
    }
    throw err;
  }
});

export default router;
