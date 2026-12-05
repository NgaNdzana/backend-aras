import { pool } from '../config/database';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { PaginationParams, PaginatedResult } from '../types/api.types';
import { PaginationUtils } from '../utils/pagination';

export class PatrimoineRepository {
  // ------------------------------------------------------------
  // EQUIPEMENTS
  // ------------------------------------------------------------
  static async findAllEquipements(params: PaginationParams & { statut?: string; etat?: string }): Promise<PaginatedResult<any>> {
    const { page, limit, search } = PaginationUtils.extractParams(params);
    const offset = PaginationUtils.getOffset(page, limit);

    let whereClause = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (params.statut) {
      whereClause += ' AND eq.statut = ?';
      queryParams.push(params.statut);
    }
    if (params.etat) {
      whereClause += ' AND eq.etat = ?';
      queryParams.push(params.etat);
    }
    if (search) {
      whereClause += ' AND (eq.titre LIKE ? OR eq.code_inventaire LIKE ?)';
      const term = `%${search}%`;
      queryParams.push(term, term);
    }

    const [countRows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) as total FROM equipement eq ${whereClause}`,
      queryParams
    );
    const total = countRows[0].total;

    const [items] = await pool.query<RowDataPacket[]>(
      `SELECT eq.*,
              CONCAT(u.prenom, ' ', u.nom) as responsable_nom,
              m.matricule as responsable_matricule,
              cf.libelle as compte_achat_libelle,
              (SELECT lieu_affectation FROM affectation_bien ab WHERE ab.id_equipement = eq.id_equipement AND (ab.date_fin IS NULL OR ab.date_fin >= CURDATE()) ORDER BY ab.date_debut DESC LIMIT 1) as lieu_actuel
       FROM equipement eq
       LEFT JOIN membre m ON m.id_membre = eq.id_responsable
       LEFT JOIN utilisateur u ON u.id_utilisateur = m.id_utilisateur
       LEFT JOIN compte_financier cf ON cf.id_compte = eq.id_compte_achat
       ${whereClause}
       ORDER BY eq.id_equipement DESC
       LIMIT ? OFFSET ?`,
      [...queryParams, limit, offset]
    );

    return { items, total, page, limit };
  }

  static async findEquipementById(id: number): Promise<any | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT eq.*,
              CONCAT(u.prenom, ' ', u.nom) as responsable_nom,
              m.matricule as responsable_matricule,
              cf.libelle as compte_achat_libelle,
              (SELECT lieu_affectation FROM affectation_bien ab WHERE ab.id_equipement = eq.id_equipement AND (ab.date_fin IS NULL OR ab.date_fin >= CURDATE()) ORDER BY ab.date_debut DESC LIMIT 1) as lieu_actuel
       FROM equipement eq
       LEFT JOIN membre m ON m.id_membre = eq.id_responsable
       LEFT JOIN utilisateur u ON u.id_utilisateur = m.id_utilisateur
       LEFT JOIN compte_financier cf ON cf.id_compte = eq.id_compte_achat
       WHERE eq.id_equipement = ?`,
      [id]
    );
    return rows.length ? rows[0] : null;
  }

  static async createEquipement(data: any): Promise<number> {
    const [res] = await pool.query<ResultSetHeader>(
      `INSERT INTO equipement (
        code_inventaire, titre, description, date_achat, prix_achat,
        etat, statut, id_responsable, id_compte_achat, reference_facture, garantie_jusqua
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.code_inventaire,
        data.titre,
        data.description || null,
        data.date_achat || null,
        data.prix_achat || 0,
        data.etat || 'BON',
        data.statut || 'EN_SERVICE',
        data.id_responsable || null,
        data.id_compte_achat || null,
        data.reference_facture || null,
        data.garantie_jusqua || null
      ]
    );
    return res.insertId;
  }

  static async updateEquipement(id: number, data: any): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];
    const allowed = ['titre', 'description', 'date_achat', 'prix_achat', 'etat', 'statut', 'id_responsable', 'id_compte_achat', 'reference_facture', 'garantie_jusqua'];
    for (const key of allowed) {
      if (data[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(data[key]);
      }
    }
    if (!fields.length) return;
    values.push(id);
    await pool.query(`UPDATE equipement SET ${fields.join(', ')} WHERE id_equipement = ?`, values);
  }

  static async updateEquipementStatut(id: number, statut: string): Promise<void> {
    await pool.query(`UPDATE equipement SET statut = ? WHERE id_equipement = ?`, [statut, id]);
  }

  // ------------------------------------------------------------
  // MOBILIER
  // ------------------------------------------------------------
  static async findAllMobiliers(params: PaginationParams & { statut?: string; etat?: string }): Promise<PaginatedResult<any>> {
    const { page, limit, search } = PaginationUtils.extractParams(params);
    const offset = PaginationUtils.getOffset(page, limit);

    let whereClause = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (params.statut) {
      whereClause += ' AND mob.statut = ?';
      queryParams.push(params.statut);
    }
    if (params.etat) {
      whereClause += ' AND mob.etat = ?';
      queryParams.push(params.etat);
    }
    if (search) {
      whereClause += ' AND (mob.titre LIKE ? OR mob.code_inventaire LIKE ?)';
      const term = `%${search}%`;
      queryParams.push(term, term);
    }

    const [countRows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) as total FROM mobilier mob ${whereClause}`,
      queryParams
    );
    const total = countRows[0].total;

    const [items] = await pool.query<RowDataPacket[]>(
      `SELECT mob.*,
              CONCAT(u.prenom, ' ', u.nom) as responsable_nom,
              m.matricule as responsable_matricule,
              cf.libelle as compte_achat_libelle,
              (SELECT lieu_affectation FROM affectation_bien ab WHERE ab.id_mobilier = mob.id_mobilier AND (ab.date_fin IS NULL OR ab.date_fin >= CURDATE()) ORDER BY ab.date_debut DESC LIMIT 1) as lieu_actuel
       FROM mobilier mob
       LEFT JOIN membre m ON m.id_membre = mob.id_responsable
       LEFT JOIN utilisateur u ON u.id_utilisateur = m.id_utilisateur
       LEFT JOIN compte_financier cf ON cf.id_compte = mob.id_compte_achat
       ${whereClause}
       ORDER BY mob.id_mobilier DESC
       LIMIT ? OFFSET ?`,
      [...queryParams, limit, offset]
    );

    return { items, total, page, limit };
  }

  static async findMobilierById(id: number): Promise<any | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT mob.*,
              CONCAT(u.prenom, ' ', u.nom) as responsable_nom,
              m.matricule as responsable_matricule,
              cf.libelle as compte_achat_libelle,
              (SELECT lieu_affectation FROM affectation_bien ab WHERE ab.id_mobilier = mob.id_mobilier AND (ab.date_fin IS NULL OR ab.date_fin >= CURDATE()) ORDER BY ab.date_debut DESC LIMIT 1) as lieu_actuel
       FROM mobilier mob
       LEFT JOIN membre m ON m.id_membre = mob.id_responsable
       LEFT JOIN utilisateur u ON u.id_utilisateur = m.id_utilisateur
       LEFT JOIN compte_financier cf ON cf.id_compte = mob.id_compte_achat
       WHERE mob.id_mobilier = ?`,
      [id]
    );
    return rows.length ? rows[0] : null;
  }

  static async createMobilier(data: any): Promise<number> {
    const [res] = await pool.query<ResultSetHeader>(
      `INSERT INTO mobilier (
        code_inventaire, titre, description, date_achat, prix_achat,
        etat, statut, id_responsable, id_compte_achat, reference_facture
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.code_inventaire,
        data.titre,
        data.description || null,
        data.date_achat || null,
        data.prix_achat || 0,
        data.etat || 'BON',
        data.statut || 'EN_SERVICE',
        data.id_responsable || null,
        data.id_compte_achat || null,
        data.reference_facture || null
      ]
    );
    return res.insertId;
  }

  static async updateMobilier(id: number, data: any): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];
    const allowed = ['titre', 'description', 'date_achat', 'prix_achat', 'etat', 'statut', 'id_responsable', 'id_compte_achat', 'reference_facture'];
    for (const key of allowed) {
      if (data[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(data[key]);
      }
    }
    if (!fields.length) return;
    values.push(id);
    await pool.query(`UPDATE mobilier SET ${fields.join(', ')} WHERE id_mobilier = ?`, values);
  }

  static async updateMobilierStatut(id: number, statut: string): Promise<void> {
    await pool.query(`UPDATE mobilier SET statut = ? WHERE id_mobilier = ?`, [statut, id]);
  }

  // ------------------------------------------------------------
  // AFFECTATIONS
  // ------------------------------------------------------------
  static async findAllAffectations(): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT ab.*,
              eq.titre as equipement_titre, eq.code_inventaire as equipement_code,
              mob.titre as mobilier_titre, mob.code_inventaire as mobilier_code
       FROM affectation_bien ab
       LEFT JOIN equipement eq ON eq.id_equipement = ab.id_equipement
       LEFT JOIN mobilier mob ON mob.id_mobilier = ab.id_mobilier
       ORDER BY ab.date_debut DESC`
    );
    return rows;
  }

  static async createAffectation(data: { id_equipement?: number | null; id_mobilier?: number | null; lieu_affectation: string; date_debut: string; date_fin?: string | null }): Promise<number> {
    const [res] = await pool.query<ResultSetHeader>(
      `INSERT INTO affectation_bien (id_equipement, id_mobilier, lieu_affectation, date_debut, date_fin)
       VALUES (?, ?, ?, ?, ?)`,
      [data.id_equipement || null, data.id_mobilier || null, data.lieu_affectation, data.date_debut, data.date_fin || null]
    );
    return res.insertId;
  }

  static async updateAffectation(id: number, data: { lieu_affectation?: string; date_fin?: string | null }): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];
    if (data.lieu_affectation) {
      fields.push('lieu_affectation = ?');
      values.push(data.lieu_affectation);
    }
    if (data.date_fin !== undefined) {
      fields.push('date_fin = ?');
      values.push(data.date_fin);
    }
    if (!fields.length) return;
    values.push(id);
    await pool.query(`UPDATE affectation_bien SET ${fields.join(', ')} WHERE id_affectation = ?`, values);
  }

  // ------------------------------------------------------------
  // INVENTAIRE GLOBAL
  // ------------------------------------------------------------
  static async getInventaireGlobal(): Promise<any> {
    const [eqSummary] = await pool.query<RowDataPacket[]>(
      `SELECT
         COUNT(*) as total_equipements,
         SUM(prix_achat) as valeur_totale_equipements,
         SUM(CASE WHEN statut = 'EN_SERVICE' THEN 1 ELSE 0 END) as equipements_en_service,
         SUM(CASE WHEN statut = 'EN_REPARATION' THEN 1 ELSE 0 END) as equipements_en_reparation
       FROM equipement`
    );

    const [mobSummary] = await pool.query<RowDataPacket[]>(
      `SELECT
         COUNT(*) as total_mobiliers,
         SUM(prix_achat) as valeur_totale_mobiliers,
         SUM(CASE WHEN statut = 'EN_SERVICE' THEN 1 ELSE 0 END) as mobiliers_en_service,
         SUM(CASE WHEN statut = 'EN_REPARATION' THEN 1 ELSE 0 END) as mobiliers_en_reparation
       FROM mobilier`
    );

    return {
      equipements: eqSummary[0],
      mobiliers: mobSummary[0],
      valeur_totale_patrimoine: (Number(eqSummary[0].valeur_totale_equipements || 0) + Number(mobSummary[0].valeur_totale_mobiliers || 0))
    };
  }
}
