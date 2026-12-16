import { Router } from 'express';
import { pool } from './db.js';
import { autentica, soloReferenti } from './auth.js';
import { aggiornaScaduti } from './assegnazioni.js';

const router = Router();

function parsaIdPositivo(valore) {
  const n = Number(valore);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function validaFiltriStatistiche(query) {
  const condizioni = [];
  const parametri = [];

  if (query.mese !== undefined && query.mese !== '') {
    if (typeof query.mese !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(query.mese)) {
      return { errore: 'Parametro mese non valido (usa formato YYYY-MM)' };
    }
    parametri.push(query.mese);
    condizioni.push(`to_char(a.data_assegnazione, 'YYYY-MM') = $${parametri.length}`);
  }

  if (query.categoria_id !== undefined && query.categoria_id !== '') {
    const categoriaId = parsaIdPositivo(query.categoria_id);
    if (!categoriaId) {
      return { errore: 'Parametro categoria_id non valido' };
    }
    parametri.push(categoriaId);
    condizioni.push(`c.categoria_id = $${parametri.length}`);
  }

  return { condizioni, parametri };
}

async function calcolaKpi(condizioni, parametri) {
  const where = condizioni.length > 0 ? `WHERE ${condizioni.join(' AND ')}` : '';

  const [assegnazioniRes, catalogoRes] = await Promise.all([
    pool.query(
      `SELECT COUNT(*)::int AS totale_assegnazioni,
              COUNT(*) FILTER (WHERE a.stato = 'Assegnato')::int AS assegnati,
              COUNT(*) FILTER (WHERE a.stato = 'Completato')::int AS completati,
              COUNT(*) FILTER (WHERE a.stato = 'Scaduto')::int AS scaduti,
              COUNT(*) FILTER (WHERE a.stato = 'Annullato')::int AS annullati,
              COALESCE(SUM(c.durata_ore) FILTER (WHERE a.stato = 'Completato'), 0) AS ore_formazione_completate
       FROM assegnazioni_corsi a
       JOIN corsi c ON c.corso_id = a.corso_id
       ${where}`,
      parametri
    ),
    pool.query(
      `SELECT (SELECT COUNT(*)::int FROM corsi WHERE attivo = true) AS corsi_attivi,
              (SELECT COUNT(*)::int FROM utenti WHERE ruolo = 'Dipendente') AS dipendenti_totali`
    ),
  ]);

  const row = assegnazioniRes.rows[0];
  const catRow = catalogoRes.rows[0];
  const attiveNonAnnullate = row.totale_assegnazioni - row.annullati;
  const tassoCompletamento =
    attiveNonAnnullate > 0
      ? Math.round((row.completati / attiveNonAnnullate) * 1000) / 10
      : 0;

  return {
    totale_assegnazioni: row.totale_assegnazioni,
    assegnati: row.assegnati,
    completati: row.completati,
    scaduti: row.scaduti,
    annullati: row.annullati,
    tasso_completamento: tassoCompletamento,
    ore_formazione_completate: Number(row.ore_formazione_completate),
    corsi_attivi: catRow.corsi_attivi,
    dipendenti_totali: catRow.dipendenti_totali,
  };
}

// GET /api/statistiche/kpi (solo Referente Academy)
router.get('/kpi', autentica, soloReferenti, async (req, res) => {
  const { errore, condizioni, parametri } = validaFiltriStatistiche(req.query);
  if (errore) {
    return res.status(400).json({ errore });
  }

  await aggiornaScaduti();
  const kpi = await calcolaKpi(condizioni, parametri);
  return res.json(kpi);
});

// GET /api/statistiche/riepilogo (solo Referente Academy - filtri opzionali: mese=YYYY-MM, categoria_id)
router.get('/riepilogo', autentica, soloReferenti, async (req, res) => {
  const { errore, condizioni, parametri } = validaFiltriStatistiche(req.query);
  if (errore) {
    return res.status(400).json({ errore });
  }

  await aggiornaScaduti();

  const where = condizioni.length > 0 ? `WHERE ${condizioni.join(' AND ')}` : '';
  const filtroJoin = condizioni.length > 0 ? `AND ${condizioni.join(' AND ')}` : '';

  const [kpi, perMeseRes, perCategoriaRes, perDipendenteRes] = await Promise.all([
    calcolaKpi(condizioni, parametri),
    pool.query(
      `SELECT to_char(a.data_assegnazione, 'YYYY-MM') AS mese,
              COUNT(*)::int AS totale,
              COUNT(*) FILTER (WHERE a.stato = 'Assegnato')::int AS assegnati,
              COUNT(*) FILTER (WHERE a.stato = 'Completato')::int AS completati,
              COUNT(*) FILTER (WHERE a.stato = 'Scaduto')::int AS scaduti,
              COUNT(*) FILTER (WHERE a.stato = 'Annullato')::int AS annullati,
              COALESCE(SUM(c.durata_ore) FILTER (WHERE a.stato = 'Completato'), 0) AS ore_completate
       FROM assegnazioni_corsi a
       JOIN corsi c ON c.corso_id = a.corso_id
       ${where}
       GROUP BY mese
       ORDER BY mese ASC`,
      parametri
    ),
    pool.query(
      `SELECT cat.categoria_id,
              cat.nome AS categoria_nome,
              COUNT(a.assegnazione_id)::int AS totale,
              COUNT(a.assegnazione_id) FILTER (WHERE a.stato = 'Assegnato')::int AS assegnati,
              COUNT(a.assegnazione_id) FILTER (WHERE a.stato = 'Completato')::int AS completati,
              COUNT(a.assegnazione_id) FILTER (WHERE a.stato = 'Scaduto')::int AS scaduti,
              COUNT(a.assegnazione_id) FILTER (WHERE a.stato = 'Annullato')::int AS annullati,
              COALESCE(SUM(c.durata_ore) FILTER (WHERE a.stato = 'Completato'), 0) AS ore_completate
       FROM categorie_corso cat
       LEFT JOIN corsi c ON c.categoria_id = cat.categoria_id
       LEFT JOIN assegnazioni_corsi a ON a.corso_id = c.corso_id ${filtroJoin}
       GROUP BY cat.categoria_id, cat.nome
       ORDER BY cat.nome ASC`,
      parametri
    ),
    pool.query(
      `SELECT u.utente_id,
              u.nome,
              u.cognome,
              u.email,
              COUNT(a.assegnazione_id)::int AS totale,
              COUNT(a.assegnazione_id) FILTER (WHERE a.stato = 'Assegnato')::int AS assegnati,
              COUNT(a.assegnazione_id) FILTER (WHERE a.stato = 'Completato')::int AS completati,
              COUNT(a.assegnazione_id) FILTER (WHERE a.stato = 'Scaduto')::int AS scaduti,
              COUNT(a.assegnazione_id) FILTER (WHERE a.stato = 'Annullato')::int AS annullati,
              COALESCE(SUM(a.durata_ore) FILTER (WHERE a.stato = 'Completato'), 0) AS ore_completate
       FROM utenti u
       LEFT JOIN (
         SELECT a.utente_id, a.assegnazione_id, a.stato, c.durata_ore
         FROM assegnazioni_corsi a
         JOIN corsi c ON c.corso_id = a.corso_id
         ${where}
       ) a ON a.utente_id = u.utente_id
       WHERE u.ruolo = 'Dipendente'
       GROUP BY u.utente_id, u.nome, u.cognome, u.email
       ORDER BY u.cognome ASC, u.nome ASC`,
      parametri
    ),
  ]);

  return res.json({
    kpi,
    per_mese: perMeseRes.rows.map((r) => ({
      mese: r.mese,
      totale: r.totale,
      assegnati: r.assegnati,
      completati: r.completati,
      scaduti: r.scaduti,
      annullati: r.annullati,
      ore_completate: Number(r.ore_completate),
    })),
    per_categoria: perCategoriaRes.rows.map((r) => ({
      categoria_id: r.categoria_id,
      categoria_nome: r.categoria_nome,
      totale: r.totale,
      assegnati: r.assegnati,
      completati: r.completati,
      scaduti: r.scaduti,
      annullati: r.annullati,
      ore_completate: Number(r.ore_completate),
    })),
    per_dipendente: perDipendenteRes.rows.map((r) => ({
      utente_id: r.utente_id,
      nome: r.nome,
      cognome: r.cognome,
      email: r.email,
      totale: r.totale,
      assegnati: r.assegnati,
      completati: r.completati,
      scaduti: r.scaduti,
      annullati: r.annullati,
      ore_completate: Number(r.ore_completate),
    })),
  });
});

export default router;
