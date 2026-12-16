import { creaPool } from './pool.js';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error('JWT_SECRET non è impostata o è troppo corta (minimo 32 caratteri).');
  process.exit(1);
}

const rawOrigin = process.env.CORS_ORIGIN ?? process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173';

export const config = {
  port: process.env.PORT ?? 3000,
  corsOrigin: rawOrigin.replace(/\/+$/, ''),
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? process.env.JWT_SCADENZA ?? '1h',
};

export const pool = creaPool();
