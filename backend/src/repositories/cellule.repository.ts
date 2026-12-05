import { pool } from '../config/database';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { PaginationParams, PaginatedResult } from '../types/api.types';
import { PaginationUtils } from '../utils/pagination';

export class CelluleRepository {
  static async findAll(params: PaginationParams & { statut?: string }): Promise<PaginatedResult<any>> {
    const { page, limit, search } = PaginationUtils.extractParams(params);
    const offset = PaginationUtils.getOffset(page, limit);

    let whereClause = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (params.statut) {
      whereClause += ' AND c.statut = ?';
      queryParams.push(params.statut);
    }

    if (search) {
      whereClause += ' AND (c.titre LIKE ? OR c.code_cellule LIKE ?)';
      const term = `%${search}%`;
      queryParams.push(term, term);
    }

    const [countRows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) as total FROM cellule c ${whereClause}`,
      queryParams
    );
    const total = countRows[0].total;

    const [items] = await pool.query<RowDataPacket[]>(
      `SELECT c.*,
              (SELECT COUNT(*) FROM affectation_cellule ac WHERE ac.id_cellule = c.id_cellule AND (ac.date_fin IS NULL OR ac.date_fin >= CURDATE())) as nb_membres_actifs,
              (SELECT CONCAT(u.prenom, ' ', u.nom)
               FROM responsabilite_cellule rc
               INNER JOIN membre m ON m.id_membre = rc.id_membre
               INNER JOIN utilisateur u ON u.id_utilisateur = m.id_utilisateur
               WHERE rc.id_cellule = c.id_cellule AND (rc.date_fin IS NULL OR rc.date_fin >= CURDATE())
               ORDER BY rc.date_debut DESC LIMIT 1) as responsable_actuel
       FROM cellule c
       ${whereClause}
       ORDER BY c.titre ASC
       LIMIT ? OFFSET ?`,
      [...queryParams, limit, offset]
    );

    return { items, total, page, limit };
  }

  static async findById(id_cellule: number): Promise<any | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT c.* FROM cellule c WHERE c.id_cellule = ?`,
      [id_cellule]
    );
    if (!rows.length) return null;
    return rows[0];
  }

  static async create(data: {
    code_cellule: string;
    titre: string;
    logo?: string | null;
    description?: string | null;
    date_creation?: string | null;
    statut?: string;
  }): Promise<number> {
    const [res] = await pool.query<ResultSetHeader>(
      `INSERT INTO cellule (code_cellule, titre, logo, description, date_creation, statut)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        data.code_cellule,
        data.titre,
        data.logo || null,
        data.description || null,
        data.date_creation || null,
        data.statut || 'ACTIVE'
      ]
    );
    return res.insertId;
  }

  static async update(id_cellule: number, data: any): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];

    const allowed = ['code_cellule', 'titre', 'logo', 'description', 'date_creation', 'statut'];
    for (const key of allowed) {
      if (data[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(data[key]);
      }
    }

    if (!fields.length) return;
    values.push(id_cellule);

    await pool.query(`UPDATE cellule SET ${fields.join(', ')} WHERE id_cellule = ?`, values);
  }

  static async updateStatut(id_cellule: number, statut: string): Promise<void> {
    await pool.query(`UPDATE cellule SET statut = ? WHERE id_cellule = ?`, [statut, id_cellule]);
  }

  // Affectations membres
  static async getMembres(id_cellule: number): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT ac.*, m.matricule, u.nom, u.prenom, p.email, p.telephone, p.photo
       FROM affectation_cellule ac
       INNER JOIN membre m ON m.id_membre = ac.id_membre
       INNER JOIN utilisateur u ON u.id_utilisateur = m.id_utilisateur
       LEFT JOIN profil p ON p.id_utilisateur = u.id_utilisateur
       WHERE ac.id_cellule = ?
       ORDER BY ac.date_debut DESC`,
      [id_cellule]
    );
    return rows;
  }

  static async affecterMembre(data: {
    id_cellule: number;
    id_membre: number;
    fonction?: string | null;
    date_debut: string;
    date_fin?: string | null;
  }): Promise<number> {
    const [res] = await pool.query<ResultSetHeader>(
      `INSERT INTO affectation_cellule (id_cellule, id_membre, fonction, date_debut, date_fin)
       VALUES (?, ?, ?, ?, ?)`,
      [data.id_cellule, data.id_membre, data.fonction || null, data.date_debut, data.date_fin || null]
    );
    return res.insertId;
  }

  static async updateAffectation(id_cellule: number, id_membre: number, data: { fonction?: string; date_fin?: string | null }): Promise<void> {
    await pool.query(
      `UPDATE affectation_cellule
       SET fonction = COALESCE(?, fonction),
           date_fin = ?
       WHERE id_cellule = ? AND id_membre = ? AND (date_fin IS NULL OR date_fin >= CURDATE())`,
      [data.fonction || null, data.date_fin ?? null, id_cellule, id_membre]
    );
  }

  static async terminerAffectation(id_cellule: number, id_membre: number): Promise<void> {
    await pool.query(
      `UPDATE affectation_cellule
       SET date_fin = CURDATE()
       WHERE id_cellule = ? AND id_membre = ? AND (date_fin IS NULL OR date_fin >= CURDATE())`,
      [id_cellule, id_membre]
    );
  }

  // Responsables
  static async getResponsables(id_cellule: number): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT rc.*, m.matricule, u.nom, u.prenom, p.email, p.telephone, p.photo
       FROM responsabilite_cellule rc
       INNER JOIN membre m ON m.id_membre = rc.id_membre
       INNER JOIN utilisateur u ON u.id_utilisateur = m.id_utilisateur
       LEFT JOIN profil p ON p.id_utilisateur = u.id_utilisateur
       WHERE rc.id_cellule = ?
       ORDER BY rc.date_debut DESC`,
      [id_cellule]
    );
    return rows;
  }

  static async nommerResponsable(data: {
    id_cellule: number;
    id_membre: number;
    date_debut: string;
    date_fin?: string | null;
  }): Promise<number> {
    const [res] = await pool.query<ResultSetHeader>(
      `INSERT INTO responsabilite_cellule (id_cellule, id_membre, date_debut, date_fin)
       VALUES (?, ?, ?, ?)`,
      [data.id_cellule, data.id_membre, data.date_debut, data.date_fin || null]
    );
    return res.insertId;
  }
}
