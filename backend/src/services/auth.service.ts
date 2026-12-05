import { UtilisateurRepository } from '../repositories/utilisateur.repository';
import { PasswordUtils } from '../utils/password';
import { JwtUtils } from '../utils/jwt';
import { env } from '../config/environment';
import { UserTokenPayload } from '../types/api.types';
import crypto from 'crypto';
import { pool } from '../config/database';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export class AuthService {
  static async register(data: { nom: string; prenom: string; email: string; mot_de_passe: string; telephone?: string }) {
    const hashed = await PasswordUtils.hash(data.mot_de_passe);
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [roles] = await connection.query<RowDataPacket[]>(
        `SELECT id_role FROM role_systeme WHERE code = 'SYMPATHISANT'`
      );
      if (!roles.length) throw new Error('Le rôle sympathisant doit être configuré.');
      const [user] = await connection.query<ResultSetHeader>(
        `INSERT INTO utilisateur (nom, prenom) VALUES (?, ?)`, [data.nom, data.prenom]
      );
      await connection.query(
        `INSERT INTO profil (id_utilisateur, email, telephone) VALUES (?, ?, ?)`,
        [user.insertId, data.email, data.telephone || null]
      );
      const [account] = await connection.query<ResultSetHeader>(
        `INSERT INTO compte_authentification (id_utilisateur, email, mot_de_passe, statut) VALUES (?, ?, ?, 'ACTIF')`,
        [user.insertId, data.email, hashed]
      );
      await connection.query(
        `INSERT INTO compte_role (id_compte_auth, id_role) VALUES (?, ?)`, [account.insertId, roles[0].id_role]
      );
      await connection.query(
        `INSERT INTO sympathisant (id_utilisateur, date_inscription, statut) VALUES (?, CURRENT_DATE(), 'ACTIF')`,
        [user.insertId]
      );
      await connection.commit();
      return { email: data.email };
    } catch (error: any) {
      await connection.rollback();
      if (error.code === 'ER_DUP_ENTRY') {
        throw Object.assign(new Error('Un compte existe déjà avec cette adresse email.'), { statusCode: 409, code: 'EMAIL_ALREADY_EXISTS' });
      }
      throw error;
    } finally {
      connection.release();
    }
  }

  static async login(email: string, mot_de_passe: string, ip_adresse?: string) {
    const account = await UtilisateurRepository.findAuthAccountByEmail(email);
    if (!account) {
      throw new Error('Identifiants invalides.');
    }

    if (account.statut !== 'ACTIF') {
      throw new Error('Ce compte est désactivé ou suspendu.');
    }

    const isMatch = await PasswordUtils.compare(mot_de_passe, account.mot_de_passe);
    if (!isMatch) {
      await UtilisateurRepository.logAudit({
        id_utilisateur: account.id_utilisateur,
        action: 'LOGIN_FAILED',
        entite: 'compte_authentification',
        entite_id: account.id_compte_auth,
        details: { email },
        ip_adresse
      });
      throw new Error('Identifiants invalides.');
    }

    // Récupérer les permissions des rôles
    let permissions: string[] = [];
    if (account.roles && account.roles.length) {
      const [permRows] = await pool.query<RowDataPacket[]>(
        `SELECT DISTINCT p.code
         FROM role_permission rp
         INNER JOIN role_systeme r ON r.id_role = rp.id_role
         INNER JOIN permission p ON p.id_permission = rp.id_permission
         WHERE r.code IN (?)`,
        [account.roles]
      );
      permissions = permRows.map(p => p.code);
    }

    const payload: UserTokenPayload = {
      id_utilisateur: account.id_utilisateur,
      id_compte_auth: account.id_compte_auth,
      email: account.email,
      nom: account.nom,
      prenom: account.prenom,
      roles: account.roles,
      permissions
    };

    const accessToken = JwtUtils.generateAccessToken(payload);
    const refreshToken = JwtUtils.generateRefreshToken(payload);

    await UtilisateurRepository.updateLastLogin(account.id_compte_auth);
    await UtilisateurRepository.logAudit({
      id_utilisateur: account.id_utilisateur,
      action: 'LOGIN_SUCCESS',
      entite: 'compte_authentification',
      entite_id: account.id_compte_auth,
      ip_adresse
    });

    return {
      user: {
        id_utilisateur: account.id_utilisateur,
        id_compte_auth: account.id_compte_auth,
        email: account.email,
        nom: account.nom,
        prenom: account.prenom,
        photo: account.photo,
        telephone: account.telephone,
        roles: account.roles,
        permissions
      },
      tokens: {
        accessToken,
        refreshToken,
        expiresIn: env.JWT_EXPIRES_IN
      }
    };
  }

  static async refreshToken(token: string) {
    try {
      const decoded = JwtUtils.verifyRefreshToken(token);
      const account = await UtilisateurRepository.findAuthAccountById(decoded.id_compte_auth);
      if (!account || account.statut !== 'ACTIF') {
        throw new Error('Compte invalide ou inactif.');
      }

      const payload: UserTokenPayload = {
        id_utilisateur: account.id_utilisateur,
        id_compte_auth: account.id_compte_auth,
        email: account.email,
        nom: account.nom,
        prenom: account.prenom,
        roles: account.roles
      };

      const newAccessToken = JwtUtils.generateAccessToken(payload);
      return {
        accessToken: newAccessToken,
        expiresIn: env.JWT_EXPIRES_IN
      };
    } catch {
      throw new Error('Jeton de rafraîchissement expiré ou invalide.');
    }
  }

  static async getMe(id_compte_auth: number) {
    const account = await UtilisateurRepository.findAuthAccountById(id_compte_auth);
    if (!account) throw new Error('Compte introuvable.');

    const userProfile = await UtilisateurRepository.findById(account.id_utilisateur);
    return {
      ...userProfile,
      id_compte_auth: account.id_compte_auth,
      roles: account.roles
    };
  }

  static async forgotPassword(email: string) {
    const account = await UtilisateurRepository.findAuthAccountByEmail(email);
    if (!account) {
      // Pour des raisons de sécurité, ne pas divulguer si l'email existe
      return { sent: true };
    }

    const resetToken = crypto.randomBytes(32).toString('hex');
    const expires = new Date(Date.now() + 3600000); // 1 heure

    await pool.query(
      `UPDATE compte_authentification
       SET token_reinitialisation = ?, expiration_reinitialisation = ?
       WHERE id_compte_auth = ?`,
      [resetToken, expires, account.id_compte_auth]
    );

    // Dans un environnement de production, envoyer un email via nodemailer / Brevo.
    return { sent: true, resetToken };
  }

  static async resetPassword(token: string, nouveau_mot_de_passe: string) {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM compte_authentification
       WHERE token_reinitialisation = ? AND expiration_reinitialisation > NOW()`,
      [token]
    );
    if (!rows.length) {
      throw new Error('Jeton de réinitialisation invalide ou expiré.');
    }

    const account = rows[0];
    const hashedPassword = await PasswordUtils.hash(nouveau_mot_de_passe);
    await UtilisateurRepository.updatePassword(account.id_compte_auth, hashedPassword);

    await UtilisateurRepository.logAudit({
      id_utilisateur: account.id_utilisateur,
      action: 'PASSWORD_RESET',
      entite: 'compte_authentification',
      entite_id: account.id_compte_auth
    });
  }

  static async changePassword(id_compte_auth: number, ancien: string, nouveau: string) {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM compte_authentification WHERE id_compte_auth = ?`,
      [id_compte_auth]
    );
    if (!rows.length) throw new Error('Compte introuvable.');

    const account = rows[0];
    const isMatch = await PasswordUtils.compare(ancien, account.mot_de_passe);
    if (!isMatch) {
      throw new Error('L ancien mot de passe est incorrect.');
    }

    const hashedPassword = await PasswordUtils.hash(nouveau);
    await UtilisateurRepository.updatePassword(id_compte_auth, hashedPassword);
  }
}
