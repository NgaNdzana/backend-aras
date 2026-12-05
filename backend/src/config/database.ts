import mysql from 'mysql2/promise';
import { env } from './environment';

export const pool = mysql.createPool({
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  waitForConnections: true,
  connectionLimit: env.DB_CONNECTION_LIMIT,
  queueLimit: env.DB_QUEUE_LIMIT,
  charset: 'utf8mb4',
  timezone: env.DB_TIMEZONE,
  enableKeepAlive: true,
  namedPlaceholders: true
});

export async function testDatabaseConnection(): Promise<void> {
  const connection = await pool.getConnection();
  try {
    await connection.ping();
    console.log(`[DB] Connexion réussie à la base ARAS: ${env.DB_NAME}@${env.DB_HOST}:${env.DB_PORT}`);
  } finally {
    connection.release();
  }
}
