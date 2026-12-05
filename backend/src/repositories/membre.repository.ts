import { pool } from '../config/database';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { PaginationParams, PaginatedResult } from '../types/api.types';
import { PaginationUtils } from '../utils/pagination';

export class MembreRepository {
  static async findAllMembres(params: PaginationParams & { statut?: string }): Promise<PaginatedResult<any>> {
    const { page, limit, search } = PaginationUtils.extractParams(params);
    const offset = PaginationUtils.getOffset(page, limit);

    let whereClause = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (params.statut) {
      whereClause += ' AND m.statut = ?';
      queryParams.push(params.statut);
    }

    if (search) {
      whereClause += ' AND (u.nom LIKE ? OR u.prenom LIKE ? OR m.matricule LIKE ? OR p.email LIKE ?)';
      const term = `%${search}%`;
      queryParams.push(term, term, term, term);
    }

    const [countRows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) as total
       FROM membre m
       INNER JOIN utilisateur u ON u.id_utilisateur = m.id_utilisateur
       LEFT JOIN profil p ON p.id_utilisateur = u.id_utilisateur
       ${whereClause}`,
      queryParams
    );
    const total = countRows[0].total;

    const [items] = await pool.query<RowDataPacket[]>(
      `SELECT m.*, u.nom, u.prenom, u.date_naissance, u.sexe,
              p.photo, p.email, p.profession, p.telephone, p.adresse
       FROM membre m
       INNER JOIN utilisateur u ON u.id_utilisateur = m.id_utilisateur
       LEFT JOIN profil p ON p.id_utilisateur = u.id_utilisateur
       ${whereClause}
       ORDER BY m.id_membre DESC
       LIMIT ? OFFSET ?`,
      [...queryParams, limit, offset]
    );

    return { items, total, page, limit };
  }

  static async findMembreById(id_membre: number): Promise<any | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT m.*, u.nom, u.prenom, u.date_naissance, u.sexe,
              p.photo, p.email, p.profession, p.telephone, p.adresse
       FROM membre m
       INNER JOIN utilisateur u ON u.id_utilisateur = m.id_utilisateur
       LEFT JOIN profil p ON p.id_utilisateur = u.id_utilisateur
       WHERE m.id_membre = ?`,
      [id_membre]
    );
    if (!rows.length) return null;
    return rows[0];
  }

  static async findMembreByUserId(id_utilisateur: number): Promise<any | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM membre WHERE id_utilisateur = ?`,
      [id_utilisateur]
    );
    return rows.length ? rows[0] : null;
  }

  static async findSympathisantByUserId(id_utilisateur: number): Promise<any | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM sympathisant WHERE id_utilisateur = ?`,
      [id_utilisateur]
    );
    return rows.length ? rows[0] : null;
  }

  static async createMembre(data: {
    id_utilisateur: number;
    matricule: string;
    date_adhesion: string;
    statut?: string;
    date_fin_adhesion?: string | null;
  }): Promise<number> {
    const [res] = await pool.query<ResultSetHeader>(
      `INSERT INTO membre (id_utilisateur, matricule, date_adhesion, statut, date_fin_adhesion)
       VALUES (?, ?, ?, ?, ?)`,
      [data.id_utilisateur, data.matricule, data.date_adhesion, data.statut || 'ACTIF', data.date_fin_adhesion || null]
    );
    return res.insertId;
  }

  static async updateMembre(id_membre: number, data: any): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];

    if (data.matricule) {
      fields.push('matricule = ?');
      values.push(data.matricule);
    }
    if (data.date_adhesion) {
      fields.push('date_adhesion = ?');
      values.push(data.date_adhesion);
    }
    if (data.statut) {
      fields.push('statut = ?');
      values.push(data.statut);
    }
    if (data.date_fin_adhesion !== undefined) {
      fields.push('date_fin_adhesion = ?');
      values.push(data.date_fin_adhesion);
    }

    if (!fields.length) return;
    values.push(id_membre);

    await pool.query(
      `UPDATE membre SET ${fields.join(', ')} WHERE id_membre = ?`,
      values
    );
  }

  static async updateStatut(id_membre: number, statut: string): Promise<void> {
    await pool.query(
      `UPDATE membre SET statut = ? WHERE id_membre = ?`,
      [statut, id_membre]
    );
  }

  // Sympathisants
  static async findAllSympathisants(params: PaginationParams & { statut?: string }): Promise<PaginatedResult<any>> {
    const { page, limit, search } = PaginationUtils.extractParams(params);
    const offset = PaginationUtils.getOffset(page, limit);

    let whereClause = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (params.statut) {
      whereClause += ' AND s.statut = ?';
      queryParams.push(params.statut);
    }

    if (search) {
      whereClause += ' AND (u.nom LIKE ? OR u.prenom LIKE ? OR p.email LIKE ?)';
      const term = `%${search}%`;
      queryParams.push(term, term, term);
    }

    const [countRows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) as total
       FROM sympathisant s
       INNER JOIN utilisateur u ON u.id_utilisateur = s.id_utilisateur
       LEFT JOIN profil p ON p.id_utilisateur = u.id_utilisateur
       ${whereClause}`,
      queryParams
    );
    const total = countRows[0].total;

    const [items] = await pool.query<RowDataPacket[]>(
      `SELECT s.*, u.nom, u.prenom, u.date_naissance, u.sexe,
              p.photo, p.email, p.profession, p.telephone, p.adresse
       FROM sympathisant s
       INNER JOIN utilisateur u ON u.id_utilisateur = s.id_utilisateur
       LEFT JOIN profil p ON p.id_utilisateur = u.id_utilisateur
       ${whereClause}
       ORDER BY s.id_sympathisant DESC
       LIMIT ? OFFSET ?`,
      [...queryParams, limit, offset]
    );

    return { items, total, page, limit };
  }

  static async findSympathisantById(id_sympathisant: number): Promise<any | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT s.*, u.nom, u.prenom, u.date_naissance, u.sexe,
              p.photo, p.email, p.profession, p.telephone, p.adresse
       FROM sympathisant s
       INNER JOIN utilisateur u ON u.id_utilisateur = s.id_utilisateur
       LEFT JOIN profil p ON p.id_utilisateur = u.id_utilisateur
       WHERE s.id_sympathisant = ?`,
      [id_sympathisant]
    );
    if (!rows.length) return null;
    return rows[0];
  }

  static async createSympathisant(id_utilisateur: number, date_inscription: string): Promise<number> {
    const [res] = await pool.query<ResultSetHeader>(
      `INSERT INTO sympathisant (id_utilisateur, date_inscription, statut)
       VALUES (?, ?, 'ACTIF')`,
      [id_utilisateur, date_inscription]
    );
    return res.insertId;
  }

  static async convertSympathisantToMembre(
    id_sympathisant: number,
    matricule: string,
    date_adhesion: string
  ): Promise<number> {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [sympRows] = await connection.query<RowDataPacket[]>(
        `SELECT id_utilisateur FROM sympathisant WHERE id_sympathisant = ?`,
        [id_sympathisant]
      );
      if (!sympRows.length) {
        throw new Error('Sympathisant introuvable.');
      }
      const id_utilisateur = sympRows[0].id_utilisateur;

      // On supprime de sympathisant d'abord pour respecter la contrainte d'exclusion mutuelle
      await connection.query(
        `DELETE FROM sympathisant WHERE id_sympathisant = ?`,
        [id_sympathisant]
      );

      // On insère dans membre
      const [memRes] = await connection.query<ResultSetHeader>(
        `INSERT INTO membre (id_utilisateur, matricule, date_adhesion, statut)
         VALUES (?, ?, ?, 'ACTIF')`,
        [id_utilisateur, matricule, date_adhesion]
      );

      await connection.commit();
      return memRes.insertId;
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  static async getActivitesMembre(id_membre: number): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT a.*, pa.date_inscription, pa.statut_participation
       FROM membre m
       INNER JOIN participation_activite pa ON pa.id_utilisateur = m.id_utilisateur
       INNER JOIN activite a ON a.id_activite = pa.id_activite
       WHERE m.id_membre = ?
       ORDER BY a.date_debut DESC`,
      [id_membre]
    );
    return rows;
  }

  static async getProjetsMembre(id_membre: number): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT p.*, pp.role_participant, pp.statut_participation
       FROM membre m
       INNER JOIN participation_projet pp ON pp.id_utilisateur = m.id_utilisateur
       INNER JOIN projet p ON p.id_projet = pp.id_projet
       WHERE m.id_membre = ?
       ORDER BY p.date_debut DESC`,
      [id_membre]
    );
    return rows;
  }

  static async getCellulesMembre(id_membre: number): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT c.*, ac.fonction, ac.date_debut, ac.date_fin
       FROM affectation_cellule ac
       INNER JOIN cellule c ON c.id_cellule = ac.id_cellule
       WHERE ac.id_membre = ?
       ORDER BY ac.date_debut DESC`,
      [id_membre]
    );
    return rows;
  }
}
