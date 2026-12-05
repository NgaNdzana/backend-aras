import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

export const helmetMiddleware = helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }
});

export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // limite chaque IP à 200 requêtes par fenêtre
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Trop de requêtes effectuées depuis cette adresse IP. Veuillez réessayer plus tard.',
    error: {
      code: 'RATE_LIMIT_EXCEEDED'
    }
  }
});

export const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 heure
  max: 10, // 10 messages de contact par heure et par IP
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Trop de messages envoyes. Veuillez reessayer plus tard.',
    error: {
      code: 'CONTACT_RATE_LIMIT_EXCEEDED'
    }
  }
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // 20 tentatives pour les routes sensibles d'authentification
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Trop de tentatives de connexion. Compte temporairement restreint pour 15 minutes.',
    error: {
      code: 'AUTH_RATE_LIMIT_EXCEEDED'
    }
  }
});
