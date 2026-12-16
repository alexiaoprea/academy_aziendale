import fs from 'node:fs';
import { creaPool } from './pool.js';

const pool = creaPool();

try {
  const sql = fs.readFileSync(new URL('../db/seed.sql', import.meta.url), 'utf8');
  await pool.query(sql);
  console.log('Seed completato: dati di test caricati da db/seed.sql.');
} finally {
  await pool.end();
}
