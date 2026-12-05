import { pool } from '../config/database';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { PaginationParams, PaginatedResult } from '../types/api.types';
import { PaginationUtils } from '../utils/pagination';

export class ProjetRepository {
  static async findAll(params: PaginationParams & { statut?: string }): Promise<PaginatedResult<any>> {
    const { page, limit, search } = PaginationUtils.extractParams(params);
    const offset = PaginationUtils.getOffset(page, limit);

    let whereClause = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (params.statut) {
      whereClause += ' AND p.statut = ?';
      queryParams.push(params.statut);
    }

    if (search) {
      whereClause += ' AND (p.titre LIKE ? OR p.code_projet LIKE ? OR p.lieu LIKE ?)';
      const term = `%${search}%`;
      queryParams.push(term, term, term);
    }

    const [countRows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) as total FROM projet p ${whereClause}`,
      queryParams
    );
    const total = countRows[0].total;

    const [items] = await pool.query<RowDataPacket[]>(
      `SELECT p.*,
              (SELECT chemin_image FROM image_projet WHERE id_projet = p.id_projet ORDER BY id_image ASC LIMIT 1) as image_principale,
              (SELECT COUNT(*) FROM participation_projet WHERE id_projet = p.id_projet) as nb_participants,
              bp.montant_previsionnel, bp.montant_revise, bp.devise
       FROM projet p
       LEFT JOIN budget_projet bp ON bp.id_projet = p.id_projet
       ${whereClause}
       ORDER BY p.date_debut DESC
       LIMIT ? OFFSET ?`,
      [...queryParams, limit, offset]
    );

    return { items, total, page, limit };
  }

  static async findById(id_projet: number): Promise<any | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT p.*,
              bp.montant_previsionnel, bp.montant_revise, bp.devise, bp.date_validation as budget_date_validation
       FROM projet p
       LEFT JOIN budget_projet bp ON bp.id_projet = p.id_projet
       WHERE p.id_projet = ?`,
      [id_projet]
    );
    if (!rows.length) return null;

    const projet = rows[0];

    const [images] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM image_projet WHERE id_projet = ? ORDER BY id_image ASC`,
      [id_projet]
    );
    projet.images = images;

    return projet;
  }

  static async create(data: {
    code_projet: string;
    titre: string;
    date_debut: string;
    date_fin_prevue?: string | null;
    description?: string | null;
    objectifs?: string | null;
    statut?: string;
    lieu?: string | null;
    montant_previsionnel?: number;
  }): Promise<number> {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [res] = await connection.query<ResultSetHeader>(
        `INSERT INTO projet (code_projet, titre, date_debut, date_fin_prevue, description, objectifs, statut, lieu)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.code_projet,
          data.titre,
          data.date_debut,
          data.date_fin_prevue || null,
          data.description || null,
          data.objectifs || null,
          data.statut || 'BROUILLON',
          data.lieu || null
        ]
      );
      const projetId = res.insertId;

      if (data.montant_previsionnel !== undefined && data.montant_previsionnel >= 0) {
        await connection.query(
          `INSERT INTO budget_projet (id_projet, montant_previsionnel) VALUES (?, ?)`,
          [projetId, data.montant_previsionnel]
        );
      }

      await connection.commit();
      return projetId;
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  static async update(id_projet: number, data: any): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];

    const allowed = ['code_projet', 'titre', 'date_debut', 'date_fin_prevue', 'date_fin_reelle', 'description', 'objectifs', 'statut', 'lieu'];
    for (const key of allowed) {
      if (data[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(data[key]);
      }
    }

    if (!fields.length) return;
    values.push(id_projet);

    await pool.query(`UPDATE projet SET ${fields.join(', ')} WHERE id_projet = ?`, values);
  }

  static async updateStatut(id_projet: number, statut: string): Promise<void> {
    await pool.query(`UPDATE projet SET statut = ? WHERE id_projet = ?`, [statut, id_projet]);
  }

  static async delete(id_projet: number): Promise<void> {
    await pool.query(`DELETE FROM projet WHERE id_projet = ?`, [id_projet]);
  }

  // Images
  static async addImage(id_projet: number, chemin_image: string, legende?: string | null): Promise<number> {
    const [res] = await pool.query<ResultSetHeader>(
      `INSERT INTO image_projet (id_projet, chemin_image, legende) VALUES (?, ?, ?)`,
      [id_projet, chemin_image, legende || null]
    );
    return res.insertId;
  }

  // Participants
  static async getParticipants(id_projet: number): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT pp.*, u.nom, u.prenom, p.email, p.telephone, p.photo
       FROM participation_projet pp
       INNER JOIN utilisateur u ON u.id_utilisateur = pp.id_utilisateur
       LEFT JOIN profil p ON p.id_utilisateur = u.id_utilisateur
       WHERE pp.id_projet = ?
       ORDER BY pp.date_inscription ASC`,
      [id_projet]
    );
    return rows;
  }

  static async addParticipant(id_projet: number, id_utilisateur: number, role_participant?: string | null): Promise<void> {
    await pool.query(
      `INSERT INTO participation_projet (id_projet, id_utilisateur, role_participant, statut_participation)
       VALUES (?, ?, ?, 'ACTIF')
       ON DUPLICATE KEY UPDATE role_participant = VALUES(role_participant), statut_participation = 'ACTIF'`,
      [id_projet, id_utilisateur, role_participant || null]
    );
  }

  static async updateParticipant(id_projet: number, id_utilisateur: number, data: { role_participant?: string; statut_participation?: string }): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];
    if (data.role_participant !== undefined) {
      fields.push('role_participant = ?');
      values.push(data.role_participant);
    }
    if (data.statut_participation !== undefined) {
      fields.push('statut_participation = ?');
      values.push(data.statut_participation);
    }
    if (!fields.length) return;
    values.push(id_projet, id_utilisateur);
    await pool.query(
      `UPDATE participation_projet SET ${fields.join(', ')} WHERE id_projet = ? AND id_utilisateur = ?`,
      values
    );
  }

  static async removeParticipant(id_projet: number, id_utilisateur: number): Promise<void> {
    await pool.query(
      `DELETE FROM participation_projet WHERE id_projet = ? AND id_utilisateur = ?`,
      [id_projet, id_utilisateur]
    );
  }

  // Budget & Finances
  static async getBudget(id_projet: number): Promise<any | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM budget_projet WHERE id_projet = ?`,
      [id_projet]
    );
    return rows.length ? rows[0] : null;
  }

  static async setBudget(id_projet: number, data: { montant_previsionnel: number; montant_revise?: number | null; devise?: string; date_validation?: string | null }): Promise<void> {
    await pool.query(
      `INSERT INTO budget_projet (id_projet, montant_previsionnel, montant_revise, devise, date_validation)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         montant_previsionnel = VALUES(montant_previsionnel),
         montant_revise = VALUES(montant_revise),
         devise = VALUES(devise),
         date_validation = VALUES(date_validation)`,
      [
        id_projet,
        data.montant_previsionnel,
        data.montant_revise || null,
        data.devise || 'XAF',
        data.date_validation || null
      ]
    );
  }

  static async getFinances(id_projet: number): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT o.*, c.libelle as categorie_libelle, cf.libelle as compte_libelle
       FROM operation_financiere o
       INNER JOIN categorie_financiere c ON c.id_categorie = o.id_categorie
       INNER JOIN compte_financier cf ON cf.id_compte = o.id_compte
       WHERE o.id_projet = ?
       ORDER BY o.date_operation DESC`,
      [id_projet]
    );
    return rows;
  }

  static async getRapport(id_projet: number): Promise<any | null> {
    const [suivi] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM v_suivi_budget_projet WHERE id_projet = ?`,
      [id_projet]
    );
    const projet = await this.findById(id_projet);
    if (!projet) return null;

    const participants = await this.getParticipants(id_projet);
    const finances = await this.getFinances(id_projet);

    return {
      projet,
      suivi_budgetaire: suivi.length ? suivi[0] : null,
      participants,
      operations_financieres: finances
    };
  }
}
