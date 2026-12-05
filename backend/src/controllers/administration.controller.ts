import { Request, Response, NextFunction } from 'express';
import { pool } from '../config/database';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { ResponseUtils } from '../utils/response';
import { PasswordUtils } from '../utils/password';
import { PaginationUtils } from '../utils/pagination';
import { UtilisateurRepository } from '../repositories/utilisateur.repository';
import { CandidatureRepository } from '../repositories/candidature.repository';

export class AdministrationController {
  // Comptes applicatifs
  static async listUtilisateurs(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit } = PaginationUtils.extractParams(req.query as any);
      const offset = PaginationUtils.getOffset(page, limit);

      const [countRows] = await pool.query<RowDataPacket[]>(
        `SELECT COUNT(*) as total FROM compte_authentification`
      );
      const total = countRows[0].total;

      // Une seule requête : les rôles sont agrégés en sous-requête (évite le N+1)
      const [items] = await pool.query<RowDataPacket[]>(
        `SELECT ca.id_compte_auth, ca.id_utilisateur, ca.email, ca.statut, ca.derniere_connexion, ca.date_creation,
                u.nom, u.prenom, p.telephone, p.photo,
                (SELECT GROUP_CONCAT(r.code ORDER BY r.code SEPARATOR ',')
                 FROM compte_role cr
                 INNER JOIN role_systeme r ON r.id_role = cr.id_role
                 WHERE cr.id_compte_auth = ca.id_compte_auth) AS roles_codes
         FROM compte_authentification ca
         INNER JOIN utilisateur u ON u.id_utilisateur = ca.id_utilisateur
         LEFT JOIN profil p ON p.id_utilisateur = u.id_utilisateur
         ORDER BY ca.id_compte_auth DESC
         LIMIT ? OFFSET ?`,
        [limit, offset]
      );

      for (const item of items) {
        item.roles = item.roles_codes ? String(item.roles_codes).split(',') : [];
        delete item.roles_codes;
      }

      return ResponseUtils.paginated(res, items, total, page, limit, 'Comptes applicatifs récupérés.');
    } catch (err) {
      next(err);
    }
  }

  static async createCompte(req: Request, res: Response, next: NextFunction) {
    try {
      const { nom, prenom, email, mot_de_passe, roles } = req.body;
      const roleCodes: string[] = Array.isArray(roles) ? roles : [];
      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();

        // Vérifier que tous les codes de rôles existent (une seule requête)
        let roleIds: number[] = [];
        if (roleCodes.length) {
          const [roleRows] = await connection.query<RowDataPacket[]>(
            `SELECT id_role, code FROM role_systeme WHERE code IN (?)`,
            [roleCodes]
          );
          const found = new Set(roleRows.map(r => r.code));
          const inconnus = roleCodes.filter(c => !found.has(c));
          if (inconnus.length) {
            throw Object.assign(
              new Error(`Rôle(s) inconnu(s) : ${inconnus.join(', ')}.`),
              { statusCode: 400, code: 'UNKNOWN_ROLE' }
            );
          }
          roleIds = roleRows.map(r => r.id_role);
        }

        const [resUser] = await connection.query<ResultSetHeader>(
          `INSERT INTO utilisateur (nom, prenom) VALUES (?, ?)`,
          [nom, prenom]
        );
        const userId = resUser.insertId;

        await connection.query(
          `INSERT INTO profil (id_utilisateur, email) VALUES (?, ?)`,
          [userId, email]
        );

        const hashed = await PasswordUtils.hash(mot_de_passe);
        const [resAuth] = await connection.query<ResultSetHeader>(
          `INSERT INTO compte_authentification (id_utilisateur, email, mot_de_passe, statut)
           VALUES (?, ?, ?, 'ACTIF')`,
          [userId, email, hashed]
        );
        const authId = resAuth.insertId;

        for (const roleId of roleIds) {
          await connection.query(
            `INSERT INTO compte_role (id_compte_auth, id_role) VALUES (?, ?)`,
            [authId, roleId]
          );
        }

        // Fiche métier : un membre possède un matricule, un sympathisant une fiche dédiée.
        // Les triggers SQL interdisent la coexistence membre/sympathisant.
        let matricule: string | null = null;
        if (roleCodes.includes('MEMBRE')) {
          matricule = await CandidatureRepository.genererMatricule(connection);
          await connection.query(
            `INSERT INTO membre (id_utilisateur, matricule, date_adhesion, statut)
             VALUES (?, ?, CURDATE(), 'ACTIF')`,
            [userId, matricule]
          );
        } else if (roleCodes.includes('SYMPATHISANT')) {
          await connection.query(
            `INSERT INTO sympathisant (id_utilisateur, date_inscription, statut)
             VALUES (?, CURDATE(), 'ACTIF')`,
            [userId]
          );
        }

        await connection.commit();
        await UtilisateurRepository.logAudit({
          id_utilisateur: req.user?.id_utilisateur,
          action: 'ACCOUNT_CREATED',
          entite: 'compte_authentification',
          entite_id: authId,
          details: { email, roles: roleCodes, matricule },
          ip_adresse: req.ip
        });
        return ResponseUtils.created(
          res,
          { id_compte_auth: authId, id_utilisateur: userId, email, roles: roleCodes, matricule },
          'Compte créé avec succès.'
        );
      } catch (err) {
        await connection.rollback();
        throw err;
      } finally {
        connection.release();
      }
    } catch (err) {
      next(err);
    }
  }

  static async activerCompte(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      await pool.query(
        `UPDATE compte_authentification SET statut = 'ACTIF' WHERE id_compte_auth = ?`,
        [id]
      );
      await UtilisateurRepository.logAudit({
        id_utilisateur: req.user?.id_utilisateur,
        action: 'ACCOUNT_ACTIVATED',
        entite: 'compte_authentification',
        entite_id: id,
        ip_adresse: req.ip
      });
      return ResponseUtils.success(res, null, 'Compte activé.');
    } catch (err) {
      next(err);
    }
  }

  static async desactiverCompte(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      await pool.query(
        `UPDATE compte_authentification SET statut = 'INACTIF' WHERE id_compte_auth = ?`,
        [id]
      );
      await UtilisateurRepository.logAudit({
        id_utilisateur: req.user?.id_utilisateur,
        action: 'ACCOUNT_DEACTIVATED',
        entite: 'compte_authentification',
        entite_id: id,
        ip_adresse: req.ip
      });
      return ResponseUtils.success(res, null, 'Compte désactivé.');
    } catch (err) {
      next(err);
    }
  }

  // Rôles
  static async listRoles(req: Request, res: Response, next: NextFunction) {
    try {
      const [roles] = await pool.query<RowDataPacket[]>(
        `SELECT * FROM role_systeme ORDER BY id_role ASC`
      );
      return ResponseUtils.success(res, roles, 'Liste des rôles.');
    } catch (err) {
      next(err);
    }
  }

  static async createRole(req: Request, res: Response, next: NextFunction) {
    try {
      const { code, libelle, description } = req.body;
      const [resRole] = await pool.query<ResultSetHeader>(
        `INSERT INTO role_systeme (code, libelle, description) VALUES (?, ?, ?)`,
        [code, libelle, description || null]
      );
      await UtilisateurRepository.logAudit({
        id_utilisateur: req.user?.id_utilisateur,
        action: 'ROLE_CREATED',
        entite: 'role_systeme',
        entite_id: resRole.insertId,
        details: { code },
        ip_adresse: req.ip
      });
      return ResponseUtils.created(res, { id_role: resRole.insertId, code, libelle, description }, 'Rôle créé.');
    } catch (err) {
      next(err);
    }
  }

  static async updateRole(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const { libelle, description } = req.body;
      await pool.query(
        `UPDATE role_systeme SET libelle = COALESCE(?, libelle), description = COALESCE(?, description) WHERE id_role = ?`,
        [libelle || null, description ?? null, id]
      );
      return ResponseUtils.success(res, null, 'Rôle mis à jour.');
    } catch (err) {
      next(err);
    }
  }

  // Permissions
  static async getRolePermissions(req: Request, res: Response, next: NextFunction) {
    try {
      const id_role = Number(req.params.id);
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT id_permission FROM role_permission WHERE id_role = ?`,
        [id_role]
      );
      return ResponseUtils.success(res, rows.map(r => r.id_permission), 'Permissions du rôle.');
    } catch (err) {
      next(err);
    }
  }

  static async listPermissions(req: Request, res: Response, next: NextFunction) {
    try {
      const [permissions] = await pool.query<RowDataPacket[]>(
        `SELECT * FROM permission ORDER BY module ASC, code ASC`
      );
      return ResponseUtils.success(res, permissions, 'Liste des permissions.');
    } catch (err) {
      next(err);
    }
  }

  static async affecterPermissions(req: Request, res: Response, next: NextFunction) {
    try {
      const id_role = Number(req.params.id);
      const { permissions } = req.body; // array of permission IDs

      const connection = await pool.getConnection();
      try {
        await connection.beginTransaction();

        await connection.query(`DELETE FROM role_permission WHERE id_role = ?`, [id_role]);

        if (permissions && Array.isArray(permissions)) {
          for (const permId of permissions) {
            await connection.query(
              `INSERT INTO role_permission (id_role, id_permission) VALUES (?, ?)`,
              [id_role, permId]
            );
          }
        }

        await connection.commit();
        await UtilisateurRepository.logAudit({
          id_utilisateur: req.user?.id_utilisateur,
          action: 'ROLE_PERMISSIONS_UPDATED',
          entite: 'role_systeme',
          entite_id: id_role,
          details: { permissions },
          ip_adresse: req.ip
        });
        return ResponseUtils.success(res, null, 'Permissions affectées au rôle.');
      } catch (err) {
        await connection.rollback();
        throw err;
      } finally {
        connection.release();
      }
    } catch (err) {
      next(err);
    }
  }

  // Journaux d'audit
  static async listJournaux(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit } = PaginationUtils.extractParams(req.query as any);
      const offset = PaginationUtils.getOffset(page, limit);

      const [countRows] = await pool.query<RowDataPacket[]>(
        `SELECT COUNT(*) as total FROM journal_audit`
      );
      const total = countRows[0].total;

      const [items] = await pool.query<RowDataPacket[]>(
        `SELECT j.*, CONCAT(u.prenom, ' ', u.nom) as utilisateur_nom
         FROM journal_audit j
         LEFT JOIN utilisateur u ON u.id_utilisateur = j.id_utilisateur
         ORDER BY j.date_action DESC
         LIMIT ? OFFSET ?`,
        [limit, offset]
      );

      return ResponseUtils.paginated(res, items, total, page, limit, 'Journaux d audit récupérés.');
    } catch (err) {
      next(err);
    }
  }
}
