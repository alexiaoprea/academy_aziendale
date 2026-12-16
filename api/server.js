import fs from 'node:fs';
import express from 'express';
import swaggerUi from 'swagger-ui-express';
import { config } from './db.js';
import utentiRouter from './utenti.js';
import categorieRouter from './categorie.js';
import corsiRouter from './corsi.js';
import assegnazioniRouter from './assegnazioni.js';
import statisticheRouter from './statistiche.js';

const openapiSpec = JSON.parse(
  fs.readFileSync(new URL('./openapi.json', import.meta.url), 'utf8')
);

const app = express();

// Log essenziale delle chiamate in console
app.use((req, res, next) => {
  const inizio = Date.now();
  res.on('finish', () => {
    const durata = Date.now() - inizio;
    const utente = req.utente?.id ?? '-';
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${durata}ms utente=${utente}`);
  });
  next();
});

// Abilita le chiamate dal frontend React (CSR) senza installare pacchetti extra
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', config.corsOrigin);
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

app.use(express.json());

app.get('/', (req, res) => {
  res.json({ messaggio: 'API Academy attiva', docs: '/api/docs' });
});

// Documentazione interattiva OpenAPI / Swagger UI
app.get('/api/docs.json', (req, res) => {
  res.json(openapiSpec);
});
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapiSpec));

// Rotte dell'API
app.use('/api/utenti', utentiRouter);
app.use('/api/categorie', categorieRouter);
app.use('/api/corsi', corsiRouter);
app.use('/api/assegnazioni-corsi', assegnazioniRouter);
app.use('/api/statistiche', statisticheRouter);

// Rotta non trovata (404)
app.use((req, res) => {
  res.status(404).json({ errore: 'Rotta non trovata' });
});

// Gestore finale degli errori
app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ errore: 'JSON non valido' });
  }
  console.error(err);
  res.status(500).json({ errore: 'Errore interno del server' });
});

app.listen(config.port, () => {
  console.log(`API Academy attiva su http://localhost:${config.port}`);
});
