import { pool } from '../config/database';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { PaginationParams, PaginatedResult } from '../types/api.types';
import { PaginationUtils } from '../utils/pagination';

export class FinanceRepository {
  // ------------------------------------------------------------
  // COMPTES FINANCIERS
  // ------------------------------------------------------------
  static async findAllComptes(): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT c.*, v.solde_actuel
       FROM compte_financier c
       LEFT JOIN v_solde_compte v ON v.id_compte = c.id_compte
       ORDER BY c.id_compte ASC`
    );
    return rows;
  }

  static async findCompteById(id_compte: number): Promise<any | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT c.*, v.solde_actuel
       FROM compte_financier c
       LEFT JOIN v_solde_compte v ON v.id_compte = c.id_compte
       WHERE c.id_compte = ?`,
      [id_compte]
    );
    return rows.length ? rows[0] : null;
  }

  static async createCompte(data: {
    libelle: string;
    type_compte: string;
    reference_compte?: string | null;
    devise?: string;
    solde_initial?: number;
    date_ouverture?: string | null;
    statut?: string;
  }): Promise<number> {
    const [res] = await pool.query<ResultSetHeader>(
      `INSERT INTO compte_financier (libelle, type_compte, reference_compte, devise, solde_initial, date_ouverture, statut)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        data.libelle,
        data.type_compte,
        data.reference_compte || null,
        data.devise || 'XAF',
        data.solde_initial || 0,
        data.date_ouverture || null,
        data.statut || 'ACTIF'
      ]
    );
    return res.insertId;
  }

  static async updateCompte(id_compte: number, data: any): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];
    const allowed = ['libelle', 'type_compte', 'reference_compte', 'statut'];
    for (const key of allowed) {
      if (data[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(data[key]);
      }
    }
    if (!fields.length) return;
    values.push(id_compte);
    await pool.query(`UPDATE compte_financier SET ${fields.join(', ')} WHERE id_compte = ?`, values);
  }

  static async getSoldeCompte(id_compte: number): Promise<any | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM v_solde_compte WHERE id_compte = ?`,
      [id_compte]
    );
    return rows.length ? rows[0] : null;
  }

  // ------------------------------------------------------------
  // CATEGORIES FINANCIERES
  // ------------------------------------------------------------
  static async findAllCategories(): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM categorie_financiere ORDER BY type_categorie ASC, libelle ASC`
    );
    return rows;
  }

  static async createCategorie(data: {
    libelle: string;
    type_categorie: string;
    description?: string | null;
  }): Promise<number> {
    const [res] = await pool.query<ResultSetHeader>(
      `INSERT INTO categorie_financiere (libelle, type_categorie, description)
       VALUES (?, ?, ?)`,
      [data.libelle, data.type_categorie, data.description || null]
    );
    return res.insertId;
  }

  static async updateCategorie(id_categorie: number, data: { libelle?: string; type_categorie?: string; description?: string | null }): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];
    if (data.libelle) {
      fields.push('libelle = ?');
      values.push(data.libelle);
    }
    if (data.type_categorie) {
      fields.push('type_categorie = ?');
      values.push(data.type_categorie);
    }
    if (data.description !== undefined) {
      fields.push('description = ?');
      values.push(data.description);
    }
    if (!fields.length) return;
    values.push(id_categorie);
    await pool.query(`UPDATE categorie_financiere SET ${fields.join(', ')} WHERE id_categorie = ?`, values);
  }

  // ------------------------------------------------------------
  // OPERATIONS FINANCIERES
  // ------------------------------------------------------------
  static async findAllOperations(params: PaginationParams & {
    id_compte?: number;
    id_categorie?: number;
    type_operation?: string;
    statut?: string;
    date_debut?: string;
    date_fin?: string;
  }): Promise<PaginatedResult<any>> {
    const { page, limit, search } = PaginationUtils.extractParams(params);
    const offset = PaginationUtils.getOffset(page, limit);

    let whereClause = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (params.id_compte) {
      whereClause += ' AND o.id_compte = ?';
      queryParams.push(params.id_compte);
    }
    if (params.id_categorie) {
      whereClause += ' AND o.id_categorie = ?';
      queryParams.push(params.id_categorie);
    }
    if (params.type_operation) {
      whereClause += ' AND o.type_operation = ?';
      queryParams.push(params.type_operation);
    }
    if (params.statut) {
      whereClause += ' AND o.statut = ?';
      queryParams.push(params.statut);
    }
    if (params.date_debut) {
      whereClause += ' AND o.date_operation >= ?';
      queryParams.push(params.date_debut);
    }
    if (params.date_fin) {
      whereClause += ' AND o.date_operation <= ?';
      queryParams.push(params.date_fin);
    }
    if (search) {
      whereClause += ' AND (o.libelle LIKE ? OR o.reference_piece LIKE ?)';
      const term = `%${search}%`;
      queryParams.push(term, term);
    }

    const [countRows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) as total FROM operation_financiere o ${whereClause}`,
      queryParams
    );
    const total = countRows[0].total;

    const [items] = await pool.query<RowDataPacket[]>(
      `SELECT o.*,
              c.libelle as categorie_libelle, c.type_categorie,
              cf.libelle as compte_libelle, cf.devise,
              CONCAT(u.prenom, ' ', u.nom) as createur_nom,
              a.titre as activite_titre,
              p.titre as projet_titre,
              eq.titre as equipement_titre,
              mob.titre as mobilier_titre
       FROM operation_financiere o
       INNER JOIN categorie_financiere c ON c.id_categorie = o.id_categorie
       INNER JOIN compte_financier cf ON cf.id_compte = o.id_compte
       LEFT JOIN utilisateur u ON u.id_utilisateur = o.cree_par
       LEFT JOIN activite a ON a.id_activite = o.id_activite
       LEFT JOIN projet p ON p.id_projet = o.id_projet
       LEFT JOIN equipement eq ON eq.id_equipement = o.id_equipement
       LEFT JOIN mobilier mob ON mob.id_mobilier = o.id_mobilier
       ${whereClause}
       ORDER BY o.date_operation DESC
       LIMIT ? OFFSET ?`,
      [...queryParams, limit, offset]
    );

    return { items, total, page, limit };
  }

  static async findOperationById(id_operation: number): Promise<any | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT o.*,
              c.libelle as categorie_libelle, c.type_categorie,
              cf.libelle as compte_libelle, cf.devise,
              CONCAT(u.prenom, ' ', u.nom) as createur_nom,
              a.titre as activite_titre,
              p.titre as projet_titre
       FROM operation_financiere o
       INNER JOIN categorie_financiere c ON c.id_categorie = o.id_categorie
       INNER JOIN compte_financier cf ON cf.id_compte = o.id_compte
       LEFT JOIN utilisateur u ON u.id_utilisateur = o.cree_par
       LEFT JOIN activite a ON a.id_activite = o.id_activite
       LEFT JOIN projet p ON p.id_projet = o.id_projet
       WHERE o.id_operation = ?`,
      [id_operation]
    );
    return rows.length ? rows[0] : null;
  }

  static async createOperation(data: {
    id_compte: number;
    id_categorie: number;
    id_activite?: number | null;
    id_projet?: number | null;
    id_equipement?: number | null;
    id_mobilier?: number | null;
    type_operation: string;
    montant: number;
    date_operation: string;
    libelle: string;
    justificatif?: string | null;
    reference_piece?: string | null;
    statut?: string;
    cree_par?: number | null;
  }): Promise<number> {
    const [res] = await pool.query<ResultSetHeader>(
      `INSERT INTO operation_financiere (
        id_compte, id_categorie, id_activite, id_projet, id_equipement, id_mobilier,
        type_operation, montant, date_operation, libelle, justificatif, reference_piece,
        statut, cree_par
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.id_compte,
        data.id_categorie,
        data.id_activite || null,
        data.id_projet || null,
        data.id_equipement || null,
        data.id_mobilier || null,
        data.type_operation,
        data.montant,
        data.date_operation,
        data.libelle,
        data.justificatif || null,
        data.reference_piece || null,
        data.statut || 'BROUILLON',
        data.cree_par || null
      ]
    );
    return res.insertId;
  }

  static async validerOperation(id_operation: number): Promise<void> {
    await pool.query(
      `UPDATE operation_financiere
       SET statut = 'VALIDEE', date_validation = NOW()
       WHERE id_operation = ? AND statut = 'BROUILLON'`,
      [id_operation]
    );
  }

  static async annulerOperation(id_operation: number, motifs: string, cree_par?: number | null): Promise<number> {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [rows] = await connection.query<RowDataPacket[]>(
        `SELECT * FROM operation_financiere WHERE id_operation = ?`,
        [id_operation]
      );
      if (!rows.length) throw new Error('Opération introuvable.');
      const op = rows[0];

      if (op.statut === 'ANNULEE') {
        throw new Error('Cette opération est déjà annulée.');
      }

      // Marquer l'opération originale comme ANNULEE
      await connection.query(
        `UPDATE operation_financiere SET statut = 'ANNULEE' WHERE id_operation = ?`,
        [id_operation]
      );

      // Créer l'opération inverse (contre-passation comptable tracée)
      const typeInverse = op.type_operation === 'RECETTE' ? 'DEPENSE' : 'RECETTE';
      const [resRev] = await connection.query<ResultSetHeader>(
        `INSERT INTO operation_financiere (
          id_compte, id_categorie, id_activite, id_projet, id_equipement, id_mobilier,
          type_operation, montant, date_operation, libelle, justificatif, reference_piece,
          statut, id_operation_annulee, cree_par, date_validation
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?, ?, ?, 'VALIDEE', ?, ?, NOW())`,
        [
          op.id_compte,
          op.id_categorie,
          op.id_activite,
          op.id_projet,
          op.id_equipement,
          op.id_mobilier,
          typeInverse,
          op.montant,
          `Annulation/Contre-passation de l'opération #${id_operation} : ${motifs}`,
          op.justificatif,
          op.reference_piece ? `ANNUL-${op.reference_piece}` : null,
          id_operation,
          cree_par || null
        ]
      );

      await connection.commit();
      return resRev.insertId;
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  // ------------------------------------------------------------
  // SUIVI BUDGETAIRE & RAPPORTS
  // ------------------------------------------------------------
  static async getSuiviBudgetsActivites(): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM v_suivi_budget_activite ORDER BY id_activite DESC`
    );
    return rows;
  }

  static async getSuiviBudgetsProjets(): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM v_suivi_budget_projet ORDER BY id_projet DESC`
    );
    return rows;
  }

  static async getSyntheseRecettesDepenses(annee?: number): Promise<any> {
    const year = annee || new Date().getFullYear();
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT
         MONTH(date_operation) as mois,
         SUM(CASE WHEN type_operation = 'RECETTE' THEN montant ELSE 0 END) as total_recettes,
         SUM(CASE WHEN type_operation = 'DEPENSE' THEN montant ELSE 0 END) as total_depenses
       FROM operation_financiere
       WHERE statut = 'VALIDEE' AND YEAR(date_operation) = ?
       GROUP BY MONTH(date_operation)
       ORDER BY mois ASC`,
      [year]
    );

    const [totals] = await pool.query<RowDataPacket[]>(
      `SELECT
         SUM(CASE WHEN type_operation = 'RECETTE' THEN montant ELSE 0 END) as total_recettes,
         SUM(CASE WHEN type_operation = 'DEPENSE' THEN montant ELSE 0 END) as total_depenses
       FROM operation_financiere
       WHERE statut = 'VALIDEE' AND YEAR(date_operation) = ?`,
      [year]
    );

    return {
      annee: year,
      synthese_mensuelle: rows,
      totaux_annuels: totals[0] || { total_recettes: 0, total_depenses: 0 }
    };
  }

  static async getEtatTresorerie(): Promise<any> {
    const [comptes] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM v_solde_compte`
    );
    const totalTresorerie = comptes.reduce((acc, c) => acc + Number(c.solde_actuel || 0), 0);
    return {
      comptes,
      total_global: totalTresorerie
    };
  }
}
