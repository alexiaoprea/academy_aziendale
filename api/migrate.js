import fs from 'node:fs';
import { creaPool } from './pool.js';

const pool = creaPool();

try {
  // Controllo idempotente: esegue schema.sql solo se la tabella utenti non esiste ancora
  const { rows } = await pool.query(`SELECT to_regclass('public.utenti') AS tabella`);
  if (rows[0].tabella) {
    console.log('Schema già presente: nessuna migrazione da eseguire.');
  } else {
    const sql = fs.readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8');
    await pool.query(sql);
    console.log('Migrazione completata: tabelle create da db/schema.sql.');
  }
} finally {
  await pool.end();
}
