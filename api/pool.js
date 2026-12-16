import pg from 'pg';

export function creaPool() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error('DATABASE_URL non è impostata.');
    process.exit(1);
  }

  // Le connessioni esterne su Render (es. *.render.com o ?sslmode=require) richiedono TLS
  const usaSsl = url.includes('render.com') || url.includes('sslmode=require');

  return new pg.Pool({
    connectionString: url,
    ...(usaSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  });
}
