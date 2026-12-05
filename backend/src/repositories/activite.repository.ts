import { pool } from '../config/database';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { PaginationParams, PaginatedResult } from '../types/api.types';
import { PaginationUtils } from '../utils/pagination';

export class ActiviteRepository {
  static async findAll(params: PaginationParams & { statut?: string; publicOnly?: boolean; aVenir?: boolean; terminee?: boolean }): Promise<PaginatedResult<any>> {
    const { page, limit, search } = PaginationUtils.extractParams(params);
    const offset = PaginationUtils.getOffset(page, limit);

    let whereClause = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (params.publicOnly) {
      whereClause += " AND a.statut IN ('PLANIFIEE', 'EN_COURS', 'TERMINEE')";
    }

    if (params.aVenir) {
      whereClause += ' AND a.date_debut >= NOW()';
    }

    if (params.terminee) {
      whereClause += " AND (a.statut = 'TERMINEE' OR a.date_fin < NOW())";
    }

    if (params.statut) {
      whereClause += ' AND a.statut = ?';
      queryParams.push(params.statut);
    }

    if (search) {
      whereClause += ' AND (a.titre LIKE ? OR a.code_activite LIKE ? OR a.lieu LIKE ?)';
      const term = `%${search}%`;
      queryParams.push(term, term, term);
    }

    const [countRows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) as total FROM activite a ${whereClause}`,
      queryParams
    );
    const total = countRows[0].total;

    const [items] = await pool.query<RowDataPacket[]>(
      `SELECT a.*,
              (SELECT chemin_image FROM image_activite WHERE id_activite = a.id_activite ORDER BY id_image ASC LIMIT 1) as image_principale,
              (SELECT COUNT(*) FROM participation_activite WHERE id_activite = a.id_activite) as nb_participants,
              ba.montant_previsionnel, ba.montant_revise, ba.devise
       FROM activite a
       LEFT JOIN budget_activite ba ON ba.id_activite = a.id_activite
       ${whereClause}
       ORDER BY a.en_avant DESC, a.date_debut DESC
       LIMIT ? OFFSET ?`,
      [...queryParams, limit, offset]
    );

    return { items, total, page, limit };
  }

  static async findById(id_activite: number): Promise<any | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT a.*,
              ba.montant_previsionnel, ba.montant_revise, ba.devise, ba.date_validation as budget_date_validation
       FROM activite a
       LEFT JOIN budget_activite ba ON ba.id_activite = a.id_activite
       WHERE a.id_activite = ?`,
      [id_activite]
    );
    if (!rows.length) return null;

    const activite = rows[0];

    // Images
    const [images] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM image_activite WHERE id_activite = ? ORDER BY id_image ASC`,
      [id_activite]
    );
    activite.images = images;

    return activite;
  }

  static async create(data: {
    code_activite: string;
    titre: string;
    date_debut: string;
    date_fin?: string | null;
    description?: string | null;
    statut?: string;
    lieu?: string | null;
    en_avant?: boolean | number;
    montant_previsionnel?: number;
  }): Promise<number> {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [res] = await connection.query<ResultSetHeader>(
        `INSERT INTO activite (code_activite, titre, date_debut, date_fin, description, statut, lieu, en_avant)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.code_activite,
          data.titre,
          data.date_debut,
          data.date_fin || null,
          data.description || null,
          data.statut || 'PLANIFIEE',
          data.lieu || null,
          data.en_avant ? 1 : 0
        ]
      );
      const activiteId = res.insertId;

      if (data.montant_previsionnel !== undefined && data.montant_previsionnel >= 0) {
        await connection.query(
          `INSERT INTO budget_activite (id_activite, montant_previsionnel) VALUES (?, ?)`,
          [activiteId, data.montant_previsionnel]
        );
      }

      await connection.commit();
      return activiteId;
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  static async update(id_activite: number, data: any): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];

    const allowed = ['code_activite', 'titre', 'date_debut', 'date_fin', 'description', 'statut', 'lieu', 'en_avant'];
    for (const key of allowed) {
      if (data[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(data[key]);
      }
    }

    if (!fields.length) return;
    values.push(id_activite);

    await pool.query(`UPDATE activite SET ${fields.join(', ')} WHERE id_activite = ?`, values);
  }

  static async updateStatut(id_activite: number, statut: string): Promise<void> {
    await pool.query(`UPDATE activite SET statut = ? WHERE id_activite = ?`, [statut, id_activite]);
  }

  static async delete(id_activite: number): Promise<void> {
    await pool.query(`DELETE FROM activite WHERE id_activite = ?`, [id_activite]);
  }

  // Images
  static async addImage(id_activite: number, chemin_image: string, legende?: string | null): Promise<number> {
    const [res] = await pool.query<ResultSetHeader>(
      `INSERT INTO image_activite (id_activite, chemin_image, legende) VALUES (?, ?, ?)`,
      [id_activite, chemin_image, legende || null]
    );
    return res.insertId;
  }

  static async getImages(id_activite: number): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM image_activite WHERE id_activite = ?`,
      [id_activite]
    );
    return rows;
  }

  static async deleteImage(id_activite: number, id_image: number): Promise<void> {
    await pool.query(`DELETE FROM image_activite WHERE id_activite = ? AND id_image = ?`, [id_activite, id_image]);
  }

  // Participants
  static async getParticipants(id_activite: number): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT pa.*, u.nom, u.prenom, p.email, p.telephone, p.photo
       FROM participation_activite pa
       INNER JOIN utilisateur u ON u.id_utilisateur = pa.id_utilisateur
       LEFT JOIN profil p ON p.id_utilisateur = u.id_utilisateur
       WHERE pa.id_activite = ?
       ORDER BY pa.date_inscription ASC`,
      [id_activite]
    );
    return rows;
  }

  static async addParticipant(id_activite: number, id_utilisateur: number): Promise<void> {
    await pool.query(
      `INSERT INTO participation_activite (id_activite, id_utilisateur, statut_participation)
       VALUES (?, ?, 'INSCRIT')
       ON DUPLICATE KEY UPDATE statut_participation = 'INSCRIT'`,
      [id_activite, id_utilisateur]
    );
  }

  static async findInscriptionsUtilisateur(id_utilisateur: number): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT a.id_activite, a.code_activite, a.titre, a.date_debut, a.date_fin,
              a.statut, a.lieu, a.description,
              pa.statut_participation, pa.date_inscription,
              (SELECT chemin_image FROM image_activite WHERE id_activite = a.id_activite ORDER BY id_image ASC LIMIT 1) as image_principale
       FROM participation_activite pa
       INNER JOIN activite a ON a.id_activite = pa.id_activite
       WHERE pa.id_utilisateur = ?
       ORDER BY a.date_debut DESC`,
      [id_utilisateur]
    );
    return rows;
  }

  static async removeParticipant(id_activite: number, id_utilisateur: number): Promise<void> {
    await pool.query(
      `DELETE FROM participation_activite WHERE id_activite = ? AND id_utilisateur = ?`,
      [id_activite, id_utilisateur]
    );
  }

  static async updatePresence(id_activite: number, id_utilisateur: number, statut_participation: string): Promise<void> {
    await pool.query(
      `UPDATE participation_activite
       SET statut_participation = ?
       WHERE id_activite = ? AND id_utilisateur = ?`,
      [statut_participation, id_activite, id_utilisateur]
    );
  }

  // Budget & Finances
  static async getBudget(id_activite: number): Promise<any | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM budget_activite WHERE id_activite = ?`,
      [id_activite]
    );
    return rows.length ? rows[0] : null;
  }

  static async setBudget(id_activite: number, data: { montant_previsionnel: number; montant_revise?: number | null; devise?: string; date_validation?: string | null }): Promise<void> {
    await pool.query(
      `INSERT INTO budget_activite (id_activite, montant_previsionnel, montant_revise, devise, date_validation)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         montant_previsionnel = VALUES(montant_previsionnel),
         montant_revise = VALUES(montant_revise),
         devise = VALUES(devise),
         date_validation = VALUES(date_validation)`,
      [
        id_activite,
        data.montant_previsionnel,
        data.montant_revise || null,
        data.devise || 'XAF',
        data.date_validation || null
      ]
    );
  }

  static async getFinances(id_activite: number): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT o.*, c.libelle as categorie_libelle, cf.libelle as compte_libelle
       FROM operation_financiere o
       INNER JOIN categorie_financiere c ON c.id_categorie = o.id_categorie
       INNER JOIN compte_financier cf ON cf.id_compte = o.id_compte
       WHERE o.id_activite = ?
       ORDER BY o.date_operation DESC`,
      [id_activite]
    );
    return rows;
  }

  static async getRapport(id_activite: number): Promise<any | null> {
    const [suivi] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM v_suivi_budget_activite WHERE id_activite = ?`,
      [id_activite]
    );
    const activite = await this.findById(id_activite);
    if (!activite) return null;

    const participants = await this.getParticipants(id_activite);
    const finances = await this.getFinances(id_activite);

    return {
      activite,
      suivi_budgetaire: suivi.length ? suivi[0] : null,
      participants_statistiques: {
        total: participants.length,
        presents: participants.filter(p => p.statut_participation === 'PRESENT').length,
        absents: participants.filter(p => p.statut_participation === 'ABSENT').length,
        inscrits: participants.filter(p => p.statut_participation === 'INSCRIT').length
      },
      operations_financieres: finances
    };
  }
}
