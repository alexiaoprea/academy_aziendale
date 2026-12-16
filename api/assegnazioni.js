import { Router } from 'express';
import { pool } from './db.js';
import { autentica, soloReferenti, soloDipendenti } from './auth.js';

const router = Router();

const STATI_VALIDI = new Set(['Assegnato', 'Completato', 'Scaduto', 'Annullato']);

function parsaIdPositivo(valore) {
  const n = Number(valore);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function validaDataISO(valore) {
  if (typeof valore !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valore)) {
    return false;
  }
  const [anno, mese, giorno] = valore.split('-').map(Number);
  const d = new Date(Date.UTC(anno, mese - 1, giorno));
  return (
    d.getUTCFullYear() === anno &&
    d.getUTCMonth() === mese - 1 &&
    d.getUTCDate() === giorno
  );
}

// Aggiorna automaticamente ad 'Scaduto' le assegnazioni ancora in stato 'Assegnato' con scadenza passata
export async function aggiornaScaduti() {
  await pool.query(
    `UPDATE assegnazioni_corsi
     SET stato = 'Scaduto'
     WHERE stato = 'Assegnato'
       AND data_scadenza < CURRENT_DATE`
  );
}

function formattaAssegnazione(r) {
  return {
    id: r.assegnazione_id,
    corso_id: r.corso_id,
    corso_titolo: r.corso_titolo,
    corso_durata_ore: Number(r.corso_durata_ore),
    corso_obbligatorio: r.corso_obbligatorio,
    corso_attivo: r.corso_attivo,
    categoria_id: r.categoria_id,
    categoria_nome: r.categoria_nome,
    utente_id: r.utente_id,
    dipendente_nome: r.dipendente_nome,
    dipendente_cognome: r.dipendente_cognome,
    dipendente_email: r.dipendente_email,
    assegnato_da_id: r.assegnato_da_id,
    assegnato_da_nome: r.assegnato_da_nome,
    assegnato_da_cognome: r.assegnato_da_cognome,
    data_assegnazione: r.data_assegnazione,
    data_scadenza: r.data_scadenza,
    stato: r.stato,
    data_completamento: r.data_completamento,
  };
}

const SELECT_ASSEGNAZIONE = `
  SELECT a.assegnazione_id,
         a.corso_id,
         c.titolo AS corso_titolo,
         c.durata_ore AS corso_durata_ore,
         c.obbligatorio AS corso_obbligatorio,
         c.attivo AS corso_attivo,
         cat.categoria_id,
         cat.nome AS categoria_nome,
         a.utente_id,
         u.nome AS dipendente_nome,
         u.cognome AS dipendente_cognome,
         u.email AS dipendente_email,
         a.assegnato_da_id,
         ref.nome AS assegnato_da_nome,
         ref.cognome AS assegnato_da_cognome,
         to_char(a.data_assegnazione, 'YYYY-MM-DD') AS data_assegnazione,
         to_char(a.data_scadenza, 'YYYY-MM-DD') AS data_scadenza,
         a.stato,
         to_char(a.data_completamento, 'YYYY-MM-DD') AS data_completamento
  FROM assegnazioni_corsi a
  JOIN corsi c ON c.corso_id = a.corso_id
  JOIN categorie_corso cat ON cat.categoria_id = c.categoria_id
  JOIN utenti u ON u.utente_id = a.utente_id
  LEFT JOIN utenti ref ON ref.utente_id = a.assegnato_da_id
`;

async function trovaAssegnazionePerId(id) {
  const { rows } = await pool.query(`${SELECT_ASSEGNAZIONE} WHERE a.assegnazione_id = $1`, [id]);
  return rows[0] ? formattaAssegnazione(rows[0]) : null;
}

// GET /api/assegnazioni-corsi
// Dipendente vede solo le proprie; Referente Academy vede tutte e può filtrare per stato
router.get('/', autentica, async (req, res) => {
  await aggiornaScaduti();

  const condizioni = [];
  const parametri = [];

  if (req.utente.ruolo === 'Dipendente') {
    parametri.push(req.utente.id);
    condizioni.push(`a.utente_id = $${parametri.length}`);
  } else if (req.query.utente_id !== undefined && req.query.utente_id !== '') {
    const utenteId = parsaIdPositivo(req.query.utente_id);
    if (!utenteId) {
      return res.status(400).json({ errore: 'Parametro utente_id non valido' });
    }
    parametri.push(utenteId);
    condizioni.push(`a.utente_id = $${parametri.length}`);
  }

  if (req.query.stato !== undefined && req.query.stato !== '') {
    if (!STATI_VALIDI.has(req.query.stato)) {
      return res.status(400).json({ errore: 'Parametro stato non valido' });
    }
    parametri.push(req.query.stato);
    condizioni.push(`a.stato = $${parametri.length}`);
  }

  if (req.query.categoria_id !== undefined && req.query.categoria_id !== '') {
    const categoriaId = parsaIdPositivo(req.query.categoria_id);
    if (!categoriaId) {
      return res.status(400).json({ errore: 'Parametro categoria_id non valido' });
    }
    parametri.push(categoriaId);
    condizioni.push(`c.categoria_id = $${parametri.length}`);
  }

  if (req.query.corso_id !== undefined && req.query.corso_id !== '') {
    const corsoId = parsaIdPositivo(req.query.corso_id);
    if (!corsoId) {
      return res.status(400).json({ errore: 'Parametro corso_id non valido' });
    }
    parametri.push(corsoId);
    condizioni.push(`a.corso_id = $${parametri.length}`);
  }

  const ricerca = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (ricerca !== '') {
    parametri.push(`%${ricerca}%`);
    condizioni.push(
      `(c.titolo ILIKE $${parametri.length} OR u.nome ILIKE $${parametri.length} OR u.cognome ILIKE $${parametri.length})`
    );
  }

  const where = condizioni.length > 0 ? `WHERE ${condizioni.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `${SELECT_ASSEGNAZIONE} ${where} ORDER BY a.data_assegnazione DESC, a.assegnazione_id DESC`,
    parametri
  );

  return res.json(rows.map(formattaAssegnazione));
});

// GET /api/assegnazioni-corsi/:id (autenticata; Dipendente solo sulle proprie)
router.get('/:id', autentica, async (req, res) => {
  const id = parsaIdPositivo(req.params.id);
  if (!id) {
    return res.status(400).json({ errore: 'ID assegnazione non valido' });
  }

  await aggiornaScaduti();

  const assegnazione = await trovaAssegnazionePerId(id);
  if (!assegnazione) {
    return res.status(404).json({ errore: 'Assegnazione non trovata' });
  }

  if (req.utente.ruolo === 'Dipendente' && assegnazione.utente_id !== req.utente.id) {
    return res.status(403).json({ errore: 'Operazione non consentita per questa assegnazione' });
  }

  return res.json(assegnazione);
});

// POST /api/assegnazioni-corsi (solo Referente Academy)
router.post('/', autentica, soloReferenti, async (req, res) => {
  const { corso_id, utente_id, data_assegnazione, data_scadenza } = req.body ?? {};

  const corsoId = parsaIdPositivo(corso_id);
  if (!corsoId) {
    return res.status(400).json({ errore: 'corso_id non valido' });
  }

  const utenteId = parsaIdPositivo(utente_id);
  if (!utenteId) {
    return res.status(400).json({ errore: 'utente_id non valido' });
  }

  if (!validaDataISO(data_scadenza)) {
    return res.status(400).json({ errore: 'data_scadenza obbligatoria in formato YYYY-MM-DD' });
  }

  const dataAssegnazione =
    data_assegnazione !== undefined && data_assegnazione !== ''
      ? data_assegnazione
      : new Date().toISOString().slice(0, 10);

  if (!validaDataISO(dataAssegnazione)) {
    return res.status(400).json({ errore: 'data_assegnazione non valida (usa formato YYYY-MM-DD)' });
  }

  if (data_scadenza < dataAssegnazione) {
    return res.status(400).json({ errore: 'La data di scadenza non può precedere la data di assegnazione' });
  }

  // Verifica che il corso esista e sia attivo
  const corsoRes = await pool.query('SELECT corso_id, attivo FROM corsi WHERE corso_id = $1', [corsoId]);
  if (!corsoRes.rows[0]) {
    return res.status(404).json({ errore: 'Corso non trovato' });
  }
  if (!corsoRes.rows[0].attivo) {
    return res.status(400).json({ errore: 'Impossibile assegnare un corso disattivato' });
  }

  // Verifica che il destinatario esista e sia un Dipendente
  const utenteRes = await pool.query('SELECT utente_id, ruolo FROM utenti WHERE utente_id = $1', [utenteId]);
  if (!utenteRes.rows[0]) {
    return res.status(404).json({ errore: 'Dipendente non trovato' });
  }
  if (utenteRes.rows[0].ruolo !== 'Dipendente') {
    return res.status(400).json({ errore: 'I corsi possono essere assegnati solo agli utenti con ruolo Dipendente' });
  }

  // Evita doppie assegnazioni attive sullo stesso corso per lo stesso dipendente
  await aggiornaScaduti();
  const duplicatoRes = await pool.query(
    `SELECT assegnazione_id
     FROM assegnazioni_corsi
     WHERE corso_id = $1 AND utente_id = $2 AND stato = 'Assegnato'`,
    [corsoId, utenteId]
  );
  if (duplicatoRes.rows[0]) {
    return res.status(409).json({
      errore: 'Il dipendente ha già un\'assegnazione attiva per questo corso',
    });
  }

  const { rows } = await pool.query(
    `INSERT INTO assegnazioni_corsi (corso_id, utente_id, assegnato_da_id, data_assegnazione, data_scadenza)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING assegnazione_id`,
    [corsoId, utenteId, req.utente.id, dataAssegnazione, data_scadenza]
  );

  await aggiornaScaduti();
  const assegnazione = await trovaAssegnazionePerId(rows[0].assegnazione_id);
  return res.status(201).json(assegnazione);
});

// PUT /api/assegnazioni-corsi/:id (solo Referente Academy)
router.put('/:id', autentica, soloReferenti, async (req, res) => {
  const id = parsaIdPositivo(req.params.id);
  if (!id) {
    return res.status(400).json({ errore: 'ID assegnazione non valido' });
  }

  await aggiornaScaduti();

  const esistente = await trovaAssegnazionePerId(id);
  if (!esistente) {
    return res.status(404).json({ errore: 'Assegnazione non trovata' });
  }

  if (esistente.stato === 'Completato' || esistente.stato === 'Annullato') {
    return res.status(409).json({
      errore: 'Non è possibile modificare un\'assegnazione completata o annullata',
    });
  }

  const body = req.body ?? {};
  const corsoId = body.corso_id !== undefined ? parsaIdPositivo(body.corso_id) : esistente.corso_id;
  if (!corsoId) {
    return res.status(400).json({ errore: 'corso_id non valido' });
  }

  const utenteId = body.utente_id !== undefined ? parsaIdPositivo(body.utente_id) : esistente.utente_id;
  if (!utenteId) {
    return res.status(400).json({ errore: 'utente_id non valido' });
  }

  const dataAssegnazione =
    body.data_assegnazione !== undefined ? body.data_assegnazione : esistente.data_assegnazione;
  if (!validaDataISO(dataAssegnazione)) {
    return res.status(400).json({ errore: 'data_assegnazione non valida (usa formato YYYY-MM-DD)' });
  }

  const dataScadenza =
    body.data_scadenza !== undefined ? body.data_scadenza : esistente.data_scadenza;
  if (!validaDataISO(dataScadenza)) {
    return res.status(400).json({ errore: 'data_scadenza non valida (usa formato YYYY-MM-DD)' });
  }

  if (dataScadenza < dataAssegnazione) {
    return res.status(400).json({ errore: 'La data di scadenza non può precedere la data di assegnazione' });
  }

  if (corsoId !== esistente.corso_id) {
    const corsoRes = await pool.query('SELECT corso_id, attivo FROM corsi WHERE corso_id = $1', [corsoId]);
    if (!corsoRes.rows[0]) {
      return res.status(404).json({ errore: 'Corso non trovato' });
    }
    if (!corsoRes.rows[0].attivo) {
      return res.status(400).json({ errore: 'Impossibile assegnare un corso disattivato' });
    }
  }

  if (utenteId !== esistente.utente_id) {
    const utenteRes = await pool.query('SELECT utente_id, ruolo FROM utenti WHERE utente_id = $1', [utenteId]);
    if (!utenteRes.rows[0]) {
      return res.status(404).json({ errore: 'Dipendente non trovato' });
    }
    if (utenteRes.rows[0].ruolo !== 'Dipendente') {
      return res.status(400).json({ errore: 'I corsi possono essere assegnati solo ai dipendenti' });
    }
  }

  // Se era Scaduto e la nuova scadenza è oggi o futura, torna Assegnato
  await pool.query(
    `UPDATE assegnazioni_corsi
     SET corso_id = $1,
         utente_id = $2,
         data_assegnazione = $3,
         data_scadenza = $4,
         stato = CASE
           WHEN stato = 'Scaduto' AND $4::date >= CURRENT_DATE THEN 'Assegnato'
           ELSE stato
         END
     WHERE assegnazione_id = $5`,
    [corsoId, utenteId, dataAssegnazione, dataScadenza, id]
  );

  await aggiornaScaduti();
  const aggiornata = await trovaAssegnazionePerId(id);
  return res.json(aggiornata);
});

// PUT /api/assegnazioni-corsi/:id/completa (solo Dipendente assegnato)
router.put('/:id/completa', autentica, soloDipendenti, async (req, res) => {
  const id = parsaIdPositivo(req.params.id);
  if (!id) {
    return res.status(400).json({ errore: 'ID assegnazione non valido' });
  }

  await aggiornaScaduti();

  const esistente = await trovaAssegnazionePerId(id);
  if (!esistente) {
    return res.status(404).json({ errore: 'Assegnazione non trovata' });
  }

  if (esistente.utente_id !== req.utente.id) {
    return res.status(403).json({ errore: 'Puoi completare solo i corsi assegnati a te' });
  }

  if (esistente.stato === 'Completato') {
    return res.status(409).json({ errore: 'Corso già completato' });
  }
  if (esistente.stato === 'Scaduto') {
    return res.status(409).json({ errore: 'Impossibile completare un corso scaduto' });
  }
  if (esistente.stato === 'Annullato') {
    return res.status(409).json({ errore: 'Impossibile completare un\'assegnazione annullata' });
  }

  try {
    await pool.query(
      `UPDATE assegnazioni_corsi
       SET stato = 'Completato',
           data_completamento = CURRENT_DATE
       WHERE assegnazione_id = $1`,
      [id]
    );
  } catch (err) {
    if (err.code === '23514') {
      return res.status(400).json({
        errore: 'Impossibile completare il corso prima della data di assegnazione',
      });
    }
    throw err;
  }

  const aggiornata = await trovaAssegnazionePerId(id);
  return res.json(aggiornata);
});

// PUT /api/assegnazioni-corsi/:id/annulla (solo Referente Academy)
router.put('/:id/annulla', autentica, soloReferenti, async (req, res) => {
  const id = parsaIdPositivo(req.params.id);
  if (!id) {
    return res.status(400).json({ errore: 'ID assegnazione non valido' });
  }

  await aggiornaScaduti();

  const esistente = await trovaAssegnazionePerId(id);
  if (!esistente) {
    return res.status(404).json({ errore: 'Assegnazione non trovata' });
  }

  if (esistente.stato === 'Completato') {
    return res.status(409).json({ errore: 'Impossibile annullare un\'assegnazione già completata' });
  }
  if (esistente.stato === 'Annullato') {
    return res.status(409).json({ errore: 'Assegnazione già annullata' });
  }

  await pool.query(
    `UPDATE assegnazioni_corsi
     SET stato = 'Annullato',
         data_completamento = NULL
     WHERE assegnazione_id = $1`,
    [id]
  );

  const aggiornata = await trovaAssegnazionePerId(id);
  return res.json(aggiornata);
});

// DELETE /api/assegnazioni-corsi/:id (solo Referente Academy)
router.delete('/:id', autentica, soloReferenti, async (req, res) => {
  const id = parsaIdPositivo(req.params.id);
  if (!id) {
    return res.status(400).json({ errore: 'ID assegnazione non valido' });
  }

  const { rowCount } = await pool.query(
    `DELETE FROM assegnazioni_corsi WHERE assegnazione_id = $1`,
    [id]
  );

  if (rowCount === 0) {
    return res.status(404).json({ errore: 'Assegnazione non trovata' });
  }

  return res.json({ messaggio: 'Assegnazione eliminata', id });
});

export default router;
