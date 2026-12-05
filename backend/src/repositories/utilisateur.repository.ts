import { pool } from '../config/database';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export interface UtilisateurRecord {
  id_utilisateur: number;
  nom: string;
  prenom: string;
  date_naissance?: string | null;
  sexe?: string | null;
  date_creation: Date;
  date_modification: Date;
  photo?: string | null;
  email?: string | null;
  profession?: string | null;
  telephone?: string | null;
  adresse?: string | null;
}

export class UtilisateurRepository {
  static async findById(id: number): Promise<UtilisateurRecord | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT u.*, p.photo, p.email, p.profession, p.telephone, p.adresse
       FROM utilisateur u
       LEFT JOIN profil p ON p.id_utilisateur = u.id_utilisateur
       WHERE u.id_utilisateur = ?`,
      [id]
    );
    if (!rows.length) return null;
    return rows[0] as UtilisateurRecord;
  }

  static async findByEmail(email: string): Promise<UtilisateurRecord | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT u.*, p.photo, p.email, p.profession, p.telephone, p.adresse
       FROM utilisateur u
       INNER JOIN profil p ON p.id_utilisateur = u.id_utilisateur
       WHERE p.email = ?`,
      [email]
    );
    if (!rows.length) return null;
    return rows[0] as UtilisateurRecord;
  }

  static async findAuthAccountByEmail(email: string): Promise<any | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT ca.*, u.nom, u.prenom, p.photo, p.telephone
       FROM compte_authentification ca
       INNER JOIN utilisateur u ON u.id_utilisateur = ca.id_utilisateur
       LEFT JOIN profil p ON p.id_utilisateur = u.id_utilisateur
       WHERE ca.email = ?`,
      [email]
    );
    if (!rows.length) return null;

    const account = rows[0];
    const [roles] = await pool.query<RowDataPacket[]>(
      `SELECT r.code
       FROM compte_role cr
       INNER JOIN role_systeme r ON r.id_role = cr.id_role
       WHERE cr.id_compte_auth = ?`,
      [account.id_compte_auth]
    );
    account.roles = roles.map(r => r.code);
    return account;
  }

  static async findAuthAccountById(id_compte_auth: number): Promise<any | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT ca.*, u.nom, u.prenom, p.photo, p.telephone
       FROM compte_authentification ca
       INNER JOIN utilisateur u ON u.id_utilisateur = ca.id_utilisateur
       LEFT JOIN profil p ON p.id_utilisateur = u.id_utilisateur
       WHERE ca.id_compte_auth = ?`,
      [id_compte_auth]
    );
    if (!rows.length) return null;

    const account = rows[0];
    const [roles] = await pool.query<RowDataPacket[]>(
      `SELECT r.code
       FROM compte_role cr
       INNER JOIN role_systeme r ON r.id_role = cr.id_role
       WHERE cr.id_compte_auth = ?`,
      [account.id_compte_auth]
    );
    account.roles = roles.map(r => r.code);
    return account;
  }

  static async create(data: {
    nom: string;
    prenom: string;
    date_naissance?: string | null;
    sexe?: string | null;
    email?: string | null;
    telephone?: string | null;
    adresse?: string | null;
    profession?: string | null;
    photo?: string | null;
  }): Promise<number> {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [resUser] = await connection.query<ResultSetHeader>(
        `INSERT INTO utilisateur (nom, prenom, date_naissance, sexe)
         VALUES (?, ?, ?, ?)`,
        [data.nom, data.prenom, data.date_naissance || null, data.sexe || null]
      );
      const userId = resUser.insertId;

      await connection.query(
        `INSERT INTO profil (id_utilisateur, email, telephone, adresse, profession, photo)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [userId, data.email || null, data.telephone || null, data.adresse || null, data.profession || null, data.photo || null]
      );

      await connection.commit();
      return userId;
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  static async createAuthAccount(
    id_utilisateur: number,
    email: string,
    hashedPassword: string,
    roles: string[] = ['MEMBRE']
  ): Promise<number> {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [resAuth] = await connection.query<ResultSetHeader>(
        `INSERT INTO compte_authentification (id_utilisateur, email, mot_de_passe, statut)
         VALUES (?, ?, ?, 'ACTIF')`,
        [id_utilisateur, email, hashedPassword]
      );
      const authId = resAuth.insertId;

      for (const roleCode of roles) {
        const [roleRows] = await connection.query<RowDataPacket[]>(
          `SELECT id_role FROM role_systeme WHERE code = ?`,
          [roleCode]
        );
        if (roleRows.length) {
          await connection.query(
            `INSERT IGNORE INTO compte_role (id_compte_auth, id_role) VALUES (?, ?)`,
            [authId, roleRows[0].id_role]
          );
        }
      }

      await connection.commit();
      return authId;
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  static async updateProfil(
    id_utilisateur: number,
    data: {
      nom?: string;
      prenom?: string;
      date_naissance?: string | null;
      sexe?: string | null;
      photo?: string | null;
      profession?: string | null;
      telephone?: string | null;
      adresse?: string | null;
      email?: string | null;
    }
  ): Promise<void> {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      if (data.nom || data.prenom || data.date_naissance !== undefined || data.sexe !== undefined) {
        await connection.query(
          `UPDATE utilisateur
           SET nom = COALESCE(?, nom),
               prenom = COALESCE(?, prenom),
               date_naissance = COALESCE(?, date_naissance),
               sexe = COALESCE(?, sexe)
           WHERE id_utilisateur = ?`,
          [data.nom || null, data.prenom || null, data.date_naissance ?? null, data.sexe ?? null, id_utilisateur]
        );
      }

      await connection.query(
        `UPDATE profil
         SET photo = COALESCE(?, photo),
             profession = COALESCE(?, profession),
             telephone = COALESCE(?, telephone),
             adresse = COALESCE(?, adresse),
             email = COALESCE(?, email)
         WHERE id_utilisateur = ?`,
        [data.photo ?? null, data.profession ?? null, data.telephone ?? null, data.adresse ?? null, data.email ?? null, id_utilisateur]
      );

      await connection.commit();
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  static async updateLastLogin(id_compte_auth: number): Promise<void> {
    await pool.query(
      `UPDATE compte_authentification SET derniere_connexion = NOW() WHERE id_compte_auth = ?`,
      [id_compte_auth]
    );
  }

  static async updatePassword(id_compte_auth: number, hashedPassword: string): Promise<void> {
    await pool.query(
      `UPDATE compte_authentification
       SET mot_de_passe = ?,
           token_reinitialisation = NULL,
           expiration_reinitialisation = NULL
       WHERE id_compte_auth = ?`,
      [hashedPassword, id_compte_auth]
    );
  }

  static async logAudit(data: {
    id_utilisateur?: number | null;
    action: string;
    entite: string;
    entite_id?: number | null;
    details?: any;
    ip_adresse?: string | null;
  }): Promise<void> {
    try {
      await pool.query(
        `INSERT INTO journal_audit (id_utilisateur, action, entite, entite_id, details, ip_adresse)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          data.id_utilisateur || null,
          data.action,
          data.entite,
          data.entite_id || null,
          data.details ? JSON.stringify(data.details) : null,
          data.ip_adresse || null
        ]
      );
    } catch (err) {
      console.error('[AUDIT ERROR]', err);
    }
  }
}
