import cors, { CorsOptions } from 'cors';
import { env } from './environment';

const allowedOrigins = new Set([
  'https://associationretourauxsources.org',
  'https://www.associationretourauxsources.org',
  env.FRONTEND_URL,
  ...env.FRONTEND_URLS
].filter(Boolean));

if (env.NODE_ENV === 'development') {
  ['http://localhost:4200', 'http://127.0.0.1:4200', 'http://localhost:3000']
    .forEach(origin => allowedOrigins.add(origin));
}

export const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    // Autoriser les requêtes sans origine (applications mobiles, curl, etc.)
    if (!origin) return callback(null, true);
    if (allowedOrigins.has(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`CORS non autorisé pour l'origine : ${origin}`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'X-Requested-With']
};

export const corsMiddleware = cors(corsOptions);
