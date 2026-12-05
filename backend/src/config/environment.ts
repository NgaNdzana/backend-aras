import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: Number(process.env.PORT || 3000),

  // Database
  DB_HOST: process.env.DB_HOST || '127.0.0.1',
  DB_PORT: Number(process.env.DB_PORT || 3306),
  DB_NAME: process.env.DB_NAME || 'u518593226_aras_db',
  DB_USER: process.env.DB_USER || 'root',
  DB_PASSWORD: process.env.DB_PASSWORD || '',
  DB_CONNECTION_LIMIT: Number(process.env.DB_CONNECTION_LIMIT || 10),
  DB_QUEUE_LIMIT: Number(process.env.DB_QUEUE_LIMIT || 0),
  DB_TIMEZONE: process.env.DB_TIMEZONE || '+01:00',

  // Frontend
  FRONTEND_URL: (process.env.FRONTEND_URL || 'http://localhost:4200').replace(/\/$/, ''),
  FRONTEND_URLS: (process.env.FRONTEND_URLS || '')
    .split(',')
    .map(origin => origin.trim().replace(/\/$/, ''))
    .filter(Boolean),

  // JWT
  JWT_SECRET: process.env.JWT_SECRET || 'aras_super_secret_jwt_key_default',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '15m',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'aras_super_refresh_jwt_key_default',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',

  // Uploads
  UPLOAD_DIR: process.env.UPLOAD_DIR || 'uploads',
  // Stockage privé (hors dossier statique /uploads) : pièces des candidatures
  PRIVATE_UPLOAD_DIR: process.env.PRIVATE_UPLOAD_DIR || 'uploads_private',
  MAX_FILE_SIZE: Number(process.env.MAX_FILE_SIZE || 5242880), // 5MB
  ALLOWED_MIME_TYPES: (process.env.ALLOWED_MIME_TYPES || 'image/jpeg,image/png,image/webp,application/pdf').split(','),

  // Notifications par email (SMTP)
  EMAIL_ENABLED: process.env.EMAIL_ENABLED || 'false',
  SMTP_HOST: process.env.SMTP_HOST || '',
  SMTP_PORT: Number(process.env.SMTP_PORT || 587),
  SMTP_SECURE: process.env.SMTP_SECURE || 'false',
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  EMAIL_FROM: process.env.EMAIL_FROM || 'Association Retour Aux Sources <no-reply@aras.local>',
  CONTACT_EMAIL: process.env.CONTACT_EMAIL || ''
};
