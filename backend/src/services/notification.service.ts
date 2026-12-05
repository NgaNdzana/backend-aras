import nodemailer from 'nodemailer';
import { pool } from '../config/database';
import { env } from '../config/environment';
import { RowDataPacket } from 'mysql2';

// Service de notification par email (SMTP configurable via .env).
// Si EMAIL_ENABLED != 'true' ou si le serveur SMTP n est pas configure,
// les envois sont ignores silencieusement (log warning) : jamais bloquant.
export class NotificationService {
  private static transporter: nodemailer.Transporter | null = null;

  private static getTransporter(): nodemailer.Transporter | null {
    if (env.EMAIL_ENABLED !== 'true' || !env.SMTP_HOST) {
      return null;
    }
    if (!this.transporter) {
      this.transporter = nodemailer.createTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        secure: env.SMTP_SECURE === 'true',
        auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined
      });
    }
    return this.transporter;
  }

  static isEnabled(): boolean {
    return env.EMAIL_ENABLED === 'true' && !!env.SMTP_HOST;
  }

  static async sendMail(to: string, subject: string, text: string, html?: string): Promise<boolean> {
    const transporter = this.getTransporter();
    if (!transporter) {
      console.warn('[NOTIFICATION] Email non envoye (service non configure) :', subject);
      return false;
    }
    try {
      await transporter.sendMail({
        from: env.EMAIL_FROM,
        to,
        subject,
        text,
        html: html || undefined
      });
      return true;
    } catch (err) {
      console.warn('[NOTIFICATION] Echec d envoi de l email :', err);
      return false;
    }
  }

  // Recherche l email du profil d un utilisateur puis envoie (best-effort).
  static async notifyUserById(id_utilisateur: number, subject: string, text: string, html?: string): Promise<boolean> {
    try {
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT email FROM profil WHERE id_utilisateur = ?`,
        [id_utilisateur]
      );
      const email = rows.length ? rows[0].email : null;
      if (!email) return false;
      return await this.sendMail(email, subject, text, html);
    } catch (err) {
      console.warn('[NOTIFICATION] Notification utilisateur impossible :', err);
      return false;
    }
  }

  // Journalise une action sensible dans journal_audit (best-effort).
  static async logAudit(idUtilisateur: number | null, action: string, entite: string, details: any): Promise<void> {
    try {
      await pool.query(
        `INSERT INTO journal_audit (id_utilisateur, action, entite, details)
         VALUES (?, ?, ?, ?)`,
        [idUtilisateur, action, entite, JSON.stringify(details || {})]
      );
    } catch (err) {
      console.warn('[AUDIT] Journalisation impossible :', err);
    }
  }
}
