import { pool } from '../config/database';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { PoolConnection } from 'mysql2/promise';
import { PaginationParams, PaginatedResult } from '../types/api.types';
import { PaginationUtils } from '../utils/pagination';

const fail = (msg: string, status = 400): Error => {
  const e = new Error(msg) as Error & { statusCode?: number; code?: string };
  e.statusCode = status;
  e.code = 'CANDIDATURE_ERROR';
  return e;
};

export interface CandidatureListParams extends PaginationParams {
  statut?: string;
  mode_paiement?: string;
  date_debut?: string;
  date_fin?: string;
}

export class CandidatureRepository {
  // ------------------------------------------------------------
  // PARAMETRES D'ADHESION
  // ------------------------------------------------------------
  static async getParametres(): Promise<any | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM parametre_adhesion WHERE id_parametre = 1`
    );
    return rows.length ? rows[0] : null;
  }

  static async updateParametres(data: Record<string, any>): Promise<void> {
    const allowed = [
      'frais_adhesion', 'devise', 'compte_uba_libelle', 'compte_uba_numero',
      'orange_money_numero', 'mtn_momo_numero', 'adresse_siege', 'candidature_active'
    ];
    const fields: string[] = [];
    const values: any[] = [];

    for (const key of allowed) {
      if (data[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(data[key]);
      }
    }
    if (!fields.length) return;

    await pool.query(
      `UPDATE parametre_adhesion SET ${fields.join(', ')} WHERE id_parametre = 1`,
      values
    );
  }

  // ------------------------------------------------------------
  // CANDIDATURES
  // ------------------------------------------------------------
  static async createCandidature(data: {
    code_candidature: string;
    nom: string;
    prenom: string;
    date_naissance?: string | null;
    sexe?: string | null;
    email: string;
    telephone: string;
    adresse?: string | null;
    profession?: string | null;
    motivation: string;
    montant_frais: number;
    devise: string;
  }): Promise<number> {
    const [res] = await pool.query<ResultSetHeader>(
      `INSERT INTO candidature_adhesion (
        code_candidature, nom, prenom, date_naissance, sexe,
        email, telephone, adresse, profession, motivation,
        montant_frais, devise, statut
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'BROUILLON')`,
      [
        data.code_candidature, data.nom, data.prenom, data.date_naissance || null,
        data.sexe || null, data.email, data.telephone, data.adresse || null,
        data.profession || null, data.motivation, data.montant_frais, data.devise
      ]
    );
    return res.insertId;
  }

  static async findById(id_candidature: number): Promise<any | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM candidature_adhesion WHERE id_candidature = ?`,
      [id_candidature]
    );
    return rows.length ? rows[0] : null;
  }

  static async findByCode(code_candidature: string): Promise<any | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM candidature_adhesion WHERE code_candidature = ?`,
      [code_candidature]
    );
    return rows.length ? rows[0] : null;
  }

  static async findByEmail(email: string): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT id_candidature, code_candidature, statut, motif_rejet,
              date_soumission, date_decision, date_creation, date_modification
       FROM candidature_adhesion
       WHERE email = ?
       ORDER BY date_creation DESC`,
      [email]
    );
    return rows;
  }

  static async listCandidatures(params: CandidatureListParams): Promise<PaginatedResult<any>> {
    const { page, limit, search } = PaginationUtils.extractParams(params);
    const offset = PaginationUtils.getOffset(page, limit);

    let whereClause = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (params.statut) {
      whereClause += ' AND c.statut = ?';
      queryParams.push(params.statut);
    }
    if (params.mode_paiement) {
      whereClause += ' AND EXISTS (SELECT 1 FROM candidature_paiement cp WHERE cp.id_candidature = c.id_candidature AND cp.mode_paiement = ?)';
      queryParams.push(params.mode_paiement);
    }
    if (params.date_debut) {
      whereClause += ' AND c.date_soumission >= ?';
      queryParams.push(`${params.date_debut} 00:00:00`);
    }
    if (params.date_fin) {
      whereClause += ' AND c.date_soumission <= ?';
      queryParams.push(`${params.date_fin} 23:59:59`);
    }
    if (search) {
      whereClause += ' AND (c.nom LIKE ? OR c.prenom LIKE ? OR c.email LIKE ? OR c.code_candidature LIKE ?)';
      const term = `%${search}%`;
      queryParams.push(term, term, term, term);
    }

    const [countRows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) as total FROM candidature_adhesion c ${whereClause}`,
      queryParams
    );
    const total = countRows[0].total;

    const [items] = await pool.query<RowDataPacket[]>(
      `SELECT c.*,
              (SELECT COUNT(*) FROM candidature_piece p WHERE p.id_candidature = c.id_candidature) AS nb_pieces,
              (SELECT GROUP_CONCAT(DISTINCT cp.mode_paiement) FROM candidature_paiement cp WHERE cp.id_candidature = c.id_candidature) AS modes_paiement,
              (SELECT GROUP_CONCAT(DISTINCT cp.statut) FROM candidature_paiement cp WHERE cp.id_candidature = c.id_candidature) AS statuts_paiement
       FROM candidature_adhesion c
       ${whereClause}
       ORDER BY c.id_candidature DESC
       LIMIT ? OFFSET ?`,
      [...queryParams, limit, offset]
    );

    return { items, total, page, limit };
  }

  static async soumettre(id_candidature: number): Promise<void> {
    await pool.query(
      `UPDATE candidature_adhesion
       SET statut = 'SOUMISE', date_soumission = NOW()
       WHERE id_candidature = ? AND statut IN ('BROUILLON','A_COMPLETER')`,
      [id_candidature]
    );
  }

  static async updateStatutAdmin(
    id_candidature: number,
    statut: string,
    adminId: number,
    motif_rejet?: string | null,
    commentaire_interne?: string | null
  ): Promise<void> {
    const isDecision = statut === 'ACCEPTEE' || statut === 'REJETEE';
    await pool.query(
      `UPDATE candidature_adhesion
       SET statut = ?,
           motif_rejet = ?,
           commentaire_interne = COALESCE(?, commentaire_interne),
           traite_par = ?,
           date_decision = ${isDecision ? 'NOW()' : 'date_decision'}
       WHERE id_candidature = ?`,
      [statut, motif_rejet ?? null, commentaire_interne ?? null, adminId, id_candidature]
    );
  }

  // ------------------------------------------------------------
  // PIECES
  // ------------------------------------------------------------
  static async upsertPiece(
    id_candidature: number,
    type_piece: string,
    file: { nom_fichier: string; chemin_fichier: string; type_mime: string; taille_octets: number }
  ): Promise<{ id_piece: number; ancien_chemin: string | null }> {
    const [existing] = await pool.query<RowDataPacket[]>(
      `SELECT id_piece, chemin_fichier FROM candidature_piece
       WHERE id_candidature = ? AND type_piece = ?`,
      [id_candidature, type_piece]
    );

    if (existing.length) {
      await pool.query(
        `UPDATE candidature_piece
         SET nom_fichier = ?, chemin_fichier = ?, type_mime = ?, taille_octets = ?,
             statut_verification = 'A_VERIFIER', commentaire_verification = NULL,
             verifie_par = NULL, date_verification = NULL, date_depot = NOW()
         WHERE id_piece = ?`,
        [file.nom_fichier, file.chemin_fichier, file.type_mime, file.taille_octets, existing[0].id_piece]
      );
      return { id_piece: existing[0].id_piece, ancien_chemin: existing[0].chemin_fichier };
    }

    const [res] = await pool.query<ResultSetHeader>(
      `INSERT INTO candidature_piece (
        id_candidature, type_piece, nom_fichier, chemin_fichier,
        type_mime, taille_octets, statut_verification
      ) VALUES (?, ?, ?, ?, ?, ?, 'A_VERIFIER')`,
      [id_candidature, type_piece, file.nom_fichier, file.chemin_fichier, file.type_mime, file.taille_octets]
    );
    return { id_piece: res.insertId, ancien_chemin: null };
  }

  static async getPieces(id_candidature: number): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT p.*, u.nom AS verificateur_nom, u.prenom AS verificateur_prenom
       FROM candidature_piece p
       LEFT JOIN utilisateur u ON u.id_utilisateur = p.verifie_par
       WHERE p.id_candidature = ?
       ORDER BY p.id_piece`,
      [id_candidature]
    );
    return rows;
  }

  static async findPieceById(id_piece: number): Promise<any | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM candidature_piece WHERE id_piece = ?`,
      [id_piece]
    );
    return rows.length ? rows[0] : null;
  }

  static async verifyPiece(
    id_piece: number,
    statut_verification: string,
    commentaire: string | null | undefined,
    adminId: number
  ): Promise<void> {
    await pool.query(
      `UPDATE candidature_piece
       SET statut_verification = ?, commentaire_verification = ?,
           verifie_par = ?, date_verification = NOW()
       WHERE id_piece = ?`,
      [statut_verification, commentaire ?? null, adminId, id_piece]
    );
  }

  // ------------------------------------------------------------
  // PAIEMENTS
  // ------------------------------------------------------------
  static async createPaiement(data: {
    id_candidature: number;
    mode_paiement: string;
    montant: number;
    devise: string;
    reference_transaction?: string | null;
    nom_deposant?: string | null;
    chemin_justificatif?: string | null;
  }): Promise<number> {
    const [res] = await pool.query<ResultSetHeader>(
      `INSERT INTO candidature_paiement (
        id_candidature, mode_paiement, montant, devise,
        reference_transaction, nom_deposant, chemin_justificatif, statut
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'EN_ATTENTE')`,
      [
        data.id_candidature, data.mode_paiement, data.montant, data.devise,
        data.reference_transaction || null, data.nom_deposant || null,
        data.chemin_justificatif || null
      ]
    );
    return res.insertId;
  }

  static async getPaiements(id_candidature: number): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT p.*, u.nom AS verificateur_nom, u.prenom AS verificateur_prenom
       FROM candidature_paiement p
       LEFT JOIN utilisateur u ON u.id_utilisateur = p.verifie_par
       WHERE p.id_candidature = ?
       ORDER BY p.id_paiement DESC`,
      [id_candidature]
    );
    return rows;
  }

  static async findPaiementById(id_paiement: number): Promise<any | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM candidature_paiement WHERE id_paiement = ?`,
      [id_paiement]
    );
    return rows.length ? rows[0] : null;
  }

  static async verifyPaiement(
    id_paiement: number,
    statut: string,
    commentaire: string | null | undefined,
    adminId: number
  ): Promise<void> {
    await pool.query(
      `UPDATE candidature_paiement
       SET statut = ?, commentaire_verification = ?,
           verifie_par = ?, date_verification = NOW()
       WHERE id_paiement = ?`,
      [statut, commentaire ?? null, adminId, id_paiement]
    );
  }

  static async setPaiementOperation(id_paiement: number, id_operation: number): Promise<void> {
    await pool.query(
      `UPDATE candidature_paiement SET id_operation = ? WHERE id_paiement = ?`,
      [id_operation, id_paiement]
    );
  }

  // ------------------------------------------------------------
  // ACCEPTATION : transaction utilisateur + profil + membre
  //               + compte d'authentification + candidature
  // ------------------------------------------------------------
  static async genererMatricule(connection: PoolConnection): Promise<string> {
    const annee = new Date().getFullYear();
    const prefixe = `ARAS-${annee}-`;

    const [rows] = await connection.query<RowDataPacket[]>(
      `SELECT matricule FROM membre WHERE matricule LIKE ?
       ORDER BY matricule DESC LIMIT 1`,
      [`${prefixe}%`]
    );

    let prochain = 1;
    if (rows.length) {
      const suffixe = parseInt(String(rows[0].matricule).replace(prefixe, ''), 10);
      if (!isNaN(suffixe)) prochain = suffixe + 1;
    }
    return `${prefixe}${String(prochain).padStart(4, '0')}`;
  }

  static async accepterCandidature(
    candidature: any,
    adminId: number,
    motDePasseHash: string
  ): Promise<{ id_utilisateur: number; id_membre: number; matricule: string }> {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Verrouiller la candidature pendant la transaction
      const [lockRows] = await connection.query<RowDataPacket[]>(
        `SELECT statut FROM candidature_adhesion WHERE id_candidature = ? FOR UPDATE`,
        [candidature.id_candidature]
      );
      if (!lockRows.length) throw fail('Candidature introuvable.', 404);
      if (lockRows[0].statut === 'ACCEPTEE') throw fail('Cette candidature est déjà acceptée.');

      // 1. Retrouver ou créer l'utilisateur (email unique dans profil)
      let idUtilisateur: number | null = null;
      const [userRows] = await connection.query<RowDataPacket[]>(
        `SELECT p.id_utilisateur FROM profil p WHERE p.email = ?`,
        [candidature.email]
      );

      if (userRows.length) {
        idUtilisateur = userRows[0].id_utilisateur;

        // Déjà membre ?
        const [membreRows] = await connection.query<RowDataPacket[]>(
          `SELECT id_membre FROM membre WHERE id_utilisateur = ?`,
          [idUtilisateur]
        );
        if (membreRows.length) {
          throw fail('Cette personne est déjà membre de l\'association.');
        }

        // Sympathisant ? Conversion : on retire la fiche sympathisant
        // (les triggers interdisent la coexistence membre/sympathisant)
        await connection.query(
          `DELETE FROM sympathisant WHERE id_utilisateur = ?`,
          [idUtilisateur]
        );

        // Compléter le profil avec les données de la candidature
        await connection.query(
          `UPDATE profil
           SET telephone = COALESCE(telephone, ?),
               adresse = COALESCE(adresse, ?),
               profession = COALESCE(profession, ?)
           WHERE id_utilisateur = ?`,
          [candidature.telephone, candidature.adresse || null, candidature.profession || null, idUtilisateur]
        );
      } else {
        const [resUser] = await connection.query<ResultSetHeader>(
          `INSERT INTO utilisateur (nom, prenom, date_naissance, sexe)
           VALUES (?, ?, ?, ?)`,
          [candidature.nom, candidature.prenom, candidature.date_naissance || null, candidature.sexe || null]
        );
        idUtilisateur = resUser.insertId;

        await connection.query(
          `INSERT INTO profil (id_utilisateur, email, telephone, adresse, profession)
           VALUES (?, ?, ?, ?, ?)`,
          [idUtilisateur, candidature.email, candidature.telephone, candidature.adresse || null, candidature.profession || null]
        );
      }

      if (idUtilisateur === null) {
        throw fail('Impossible de déterminer l\'utilisateur à associer au membre.');
      }

      // 2. Fiche membre avec matricule unique
      const matricule = await this.genererMatricule(connection);
      const [resMembre] = await connection.query<ResultSetHeader>(
        `INSERT INTO membre (id_utilisateur, matricule, date_adhesion, statut)
         VALUES (?, ?, CURDATE(), 'ACTIF')`,
        [idUtilisateur, matricule]
      );
      const idMembre = resMembre.insertId;

      // 3. Compte d'authentification (rôle MEMBRE) s'il n'en existe pas
      const [authRows] = await connection.query<RowDataPacket[]>(
        `SELECT id_compte_auth FROM compte_authentification WHERE id_utilisateur = ? OR email = ?`,
        [idUtilisateur, candidature.email]
      );
      if (!authRows.length) {
        const [resAuth] = await connection.query<ResultSetHeader>(
          `INSERT INTO compte_authentification (id_utilisateur, email, mot_de_passe, statut)
           VALUES (?, ?, ?, 'ACTIF')`,
          [idUtilisateur, candidature.email, motDePasseHash]
        );
        const [roleRows] = await connection.query<RowDataPacket[]>(
          `SELECT id_role FROM role_systeme WHERE code = 'MEMBRE'`
        );
        if (roleRows.length) {
          await connection.query(
            `INSERT IGNORE INTO compte_role (id_compte_auth, id_role) VALUES (?, ?)`,
            [resAuth.insertId, roleRows[0].id_role]
          );
        }
      }

      // 4. Clôturer la candidature
      await connection.query(
        `UPDATE candidature_adhesion
         SET statut = 'ACCEPTEE', id_utilisateur_cree = ?, traite_par = ?, date_decision = NOW()
         WHERE id_candidature = ?`,
        [idUtilisateur, adminId, candidature.id_candidature]
      );

      await connection.commit();
      return { id_utilisateur: idUtilisateur, id_membre: idMembre, matricule };
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }
}
