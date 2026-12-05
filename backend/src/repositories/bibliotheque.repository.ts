import { pool } from '../config/database';
import { RowDataPacket, ResultSetHeader } from 'mysql2';
import { PaginationParams, PaginatedResult } from '../types/api.types';
import { PaginationUtils } from '../utils/pagination';

export class BibliothequeRepository {
  // ------------------------------------------------------------
  // BIBLIOTHEQUES
  // ------------------------------------------------------------
  static async findAllBibliotheques(): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT b.*,
              (SELECT COUNT(*) FROM documentation d WHERE d.id_bibliotheque = b.id_bibliotheque) as nb_documents,
              (SELECT CONCAT(u.prenom, ' ', u.nom)
               FROM responsable_bibliotheque rb
               INNER JOIN membre m ON m.id_membre = rb.id_membre
               INNER JOIN utilisateur u ON u.id_utilisateur = m.id_utilisateur
               WHERE rb.id_bibliotheque = b.id_bibliotheque AND (rb.date_fin IS NULL OR rb.date_fin >= CURDATE())
               ORDER BY rb.date_debut DESC LIMIT 1) as responsable_actuel
       FROM bibliotheque b
       ORDER BY b.nom ASC`
    );
    return rows;
  }

  static async findBibliothequeById(id: number): Promise<any | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM bibliotheque WHERE id_bibliotheque = ?`,
      [id]
    );
    if (!rows.length) return null;
    const biblio = rows[0];

    const [horaires] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM horaire_bibliotheque WHERE id_bibliotheque = ? ORDER BY jour_semaine ASC`,
      [id]
    );
    biblio.horaires = horaires;

    return biblio;
  }

  static async createBibliotheque(data: any): Promise<number> {
    const [res] = await pool.query<ResultSetHeader>(
      `INSERT INTO bibliotheque (code_bibliotheque, nom, quartier, ville, pays, adresse, latitude, longitude, telephone, email, statut)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.code_bibliotheque,
        data.nom,
        data.quartier || null,
        data.ville,
        data.pays,
        data.adresse || null,
        data.latitude || null,
        data.longitude || null,
        data.telephone || null,
        data.email || null,
        data.statut || 'ACTIVE'
      ]
    );
    return res.insertId;
  }

  static async updateBibliotheque(id: number, data: any): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];
    const allowed = ['nom', 'quartier', 'ville', 'pays', 'adresse', 'latitude', 'longitude', 'telephone', 'email', 'statut'];
    for (const key of allowed) {
      if (data[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(data[key]);
      }
    }
    if (!fields.length) return;
    values.push(id);
    await pool.query(`UPDATE bibliotheque SET ${fields.join(', ')} WHERE id_bibliotheque = ?`, values);
  }

  static async getHoraires(id_bibliotheque: number): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT * FROM horaire_bibliotheque WHERE id_bibliotheque = ? ORDER BY jour_semaine ASC`,
      [id_bibliotheque]
    );
    return rows;
  }

  static async setHoraire(id_bibliotheque: number, data: { jour_semaine: number; heure_ouverture?: string | null; heure_fermeture?: string | null; ferme: boolean }): Promise<void> {
    await pool.query(
      `INSERT INTO horaire_bibliotheque (id_bibliotheque, jour_semaine, heure_ouverture, heure_fermeture, ferme)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         heure_ouverture = VALUES(heure_ouverture),
         heure_fermeture = VALUES(heure_fermeture),
         ferme = VALUES(ferme)`,
      [
        id_bibliotheque,
        data.jour_semaine,
        data.ferme ? null : (data.heure_ouverture || null),
        data.ferme ? null : (data.heure_fermeture || null),
        data.ferme
      ]
    );
  }

  static async getResponsables(id_bibliotheque: number): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT rb.*, m.matricule, u.nom, u.prenom, p.email, p.telephone
       FROM responsable_bibliotheque rb
       INNER JOIN membre m ON m.id_membre = rb.id_membre
       INNER JOIN utilisateur u ON u.id_utilisateur = m.id_utilisateur
       LEFT JOIN profil p ON p.id_utilisateur = u.id_utilisateur
       WHERE rb.id_bibliotheque = ?
       ORDER BY rb.date_debut DESC`,
      [id_bibliotheque]
    );
    return rows;
  }

  static async nommerResponsable(data: { id_bibliotheque: number; id_membre: number; date_debut: string; date_fin?: string | null }): Promise<number> {
    const [res] = await pool.query<ResultSetHeader>(
      `INSERT INTO responsable_bibliotheque (id_bibliotheque, id_membre, date_debut, date_fin)
       VALUES (?, ?, ?, ?)`,
      [data.id_bibliotheque, data.id_membre, data.date_debut, data.date_fin || null]
    );
    return res.insertId;
  }

  // ------------------------------------------------------------
  // DOCUMENTS & LIVRES
  // ------------------------------------------------------------
  static async findAllDocuments(params: PaginationParams & { type_document?: string; id_bibliotheque?: number; publicOnly?: any }): Promise<PaginatedResult<any>> {
    const { page, limit, search } = PaginationUtils.extractParams(params);
    const offset = PaginationUtils.getOffset(page, limit);

    let whereClause = 'WHERE 1=1';
    const queryParams: any[] = [];

    // Convention de visibilite : document publie = date_publication renseignee
    if (params.publicOnly === '1' || params.publicOnly === 'true' || params.publicOnly === true) {
      whereClause += ' AND d.date_publication IS NOT NULL AND d.fichier_url IS NOT NULL';
    }

    if (params.type_document) {
      whereClause += ' AND d.type_document = ?';
      queryParams.push(params.type_document);
    }
    if (params.id_bibliotheque) {
      whereClause += ' AND d.id_bibliotheque = ?';
      queryParams.push(params.id_bibliotheque);
    }
    if (search) {
      whereClause += ' AND (d.titre LIKE ? OR d.resume LIKE ? OR l.isbn LIKE ?)';
      const term = `%${search}%`;
      queryParams.push(term, term, term);
    }

    const [countRows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(DISTINCT d.id_document) as total
       FROM documentation d
       LEFT JOIN livre l ON l.id_document = d.id_document
       ${whereClause}`,
      queryParams
    );
    const total = countRows[0].total;

    const [items] = await pool.query<RowDataPacket[]>(
      `SELECT d.*,
              b.nom as bibliotheque_nom,
              l.id_livre, l.isbn, l.editeur, l.edition, l.nombre_pages, l.categorie,
              (SELECT COUNT(*) FROM exemplaire_livre e WHERE e.id_livre = l.id_livre) as total_exemplaires,
              (SELECT COUNT(*) FROM exemplaire_livre e WHERE e.id_livre = l.id_livre AND e.statut = 'DISPONIBLE') as exemplaires_disponibles
       FROM documentation d
       LEFT JOIN bibliotheque b ON b.id_bibliotheque = d.id_bibliotheque
       LEFT JOIN livre l ON l.id_document = d.id_document
       ${whereClause}
       ORDER BY d.id_document DESC
       LIMIT ? OFFSET ?`,
      [...queryParams, limit, offset]
    );

    return { items, total, page, limit };
  }

  static async findDocumentById(id: number): Promise<any | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT d.*,
              b.nom as bibliotheque_nom,
              l.id_livre, l.isbn, l.editeur, l.edition, l.nombre_pages, l.categorie
       FROM documentation d
       LEFT JOIN bibliotheque b ON b.id_bibliotheque = d.id_bibliotheque
       LEFT JOIN livre l ON l.id_document = d.id_document
       WHERE d.id_document = ?`,
      [id]
    );
    if (!rows.length) return null;
    const doc = rows[0];

    // Auteurs
    const [auteurs] = await pool.query<RowDataPacket[]>(
      `SELECT a.*, da.ordre_auteur
       FROM document_auteur da
       INNER JOIN auteur a ON a.id_auteur = da.id_auteur
       WHERE da.id_document = ?
       ORDER BY da.ordre_auteur ASC`,
      [id]
    );
    doc.auteurs = auteurs;

    // Exemplaires si livre
    if (doc.id_livre) {
      const [exemplaires] = await pool.query<RowDataPacket[]>(
        `SELECT * FROM exemplaire_livre WHERE id_livre = ? ORDER BY cote ASC`,
        [doc.id_livre]
      );
      doc.exemplaires = exemplaires;
    }

    return doc;
  }

  static async createDocument(data: any): Promise<number> {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [resDoc] = await connection.query<ResultSetHeader>(
        `INSERT INTO documentation (titre, type_document, date_redaction, date_publication, resume, langue, fichier_url, id_bibliotheque)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.titre,
          data.type_document,
          data.date_redaction || null,
          data.date_publication || null,
          data.resume || null,
          data.langue || 'Français',
          data.fichier_url || null,
          data.id_bibliotheque || null
        ]
      );
      const documentId = resDoc.insertId;

      // Livre si applicable
      if (data.type_document === 'LIVRE' || data.livre_details) {
        const details = data.livre_details || {};
        await connection.query(
          `INSERT INTO livre (id_document, isbn, editeur, edition, nombre_pages, categorie)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [
            documentId,
            details.isbn || null,
            details.editeur || null,
            details.edition || null,
            details.nombre_pages || null,
            details.categorie || null
          ]
        );
      }

      // Auteurs
      if (data.auteurs && Array.isArray(data.auteurs)) {
        for (let i = 0; i < data.auteurs.length; i++) {
          const aut = data.auteurs[i];
          let auteurId: number;
          if (aut.id_auteur) {
            auteurId = aut.id_auteur;
          } else {
            const [resAut] = await connection.query<ResultSetHeader>(
              `INSERT INTO auteur (nom, prenom, organisme) VALUES (?, ?, ?)`,
              [aut.nom, aut.prenom || null, aut.organisme || null]
            );
            auteurId = resAut.insertId;
          }

          await connection.query(
            `INSERT INTO document_auteur (id_document, id_auteur, ordre_auteur) VALUES (?, ?, ?)`,
            [documentId, auteurId, aut.ordre || (i + 1)]
          );
        }
      }

      await connection.commit();
      return documentId;
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  static async updateDocument(id: number, data: any): Promise<void> {
    const fields: string[] = [];
    const values: any[] = [];
    const allowed = ['titre', 'type_document', 'date_redaction', 'date_publication', 'resume', 'langue', 'fichier_url', 'id_bibliotheque'];
    for (const key of allowed) {
      if (data[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(data[key]);
      }
    }
    if (!fields.length) return;
    values.push(id);
    await pool.query(`UPDATE documentation SET ${fields.join(', ')} WHERE id_document = ?`, values);
  }

  static async deleteDocument(id: number): Promise<void> {
    await pool.query(`DELETE FROM documentation WHERE id_document = ?`, [id]);
  }

  // ------------------------------------------------------------
  // EMPRUNTS
  // ------------------------------------------------------------
  static async findAllEmprunts(params: PaginationParams & { statut?: string; enRetard?: boolean; id_utilisateur?: number }): Promise<PaginatedResult<any>> {
    const { page, limit } = PaginationUtils.extractParams(params);
    const offset = PaginationUtils.getOffset(page, limit);

    let whereClause = 'WHERE 1=1';
    const queryParams: any[] = [];

    if (params.statut) {
      whereClause += ' AND emp.statut = ?';
      queryParams.push(params.statut);
    }
    if (params.enRetard) {
      whereClause += " AND emp.statut = 'EN_COURS' AND emp.date_retour_prevue < NOW()";
    }
    if (params.id_utilisateur) {
      whereClause += ' AND emp.id_utilisateur = ?';
      queryParams.push(params.id_utilisateur);
    }

    const [countRows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) as total FROM emprunt emp ${whereClause}`,
      queryParams
    );
    const total = countRows[0].total;

    const [items] = await pool.query<RowDataPacket[]>(
      `SELECT emp.*,
              e.cote, e.etat as etat_exemplaire,
              doc.titre as document_titre,
              l.isbn,
              CONCAT(u.prenom, ' ', u.nom) as emprunteur_nom,
              p.email as emprunteur_email,
              p.telephone as emprunteur_telephone
       FROM emprunt emp
       INNER JOIN exemplaire_livre e ON e.id_exemplaire = emp.id_exemplaire
       INNER JOIN livre l ON l.id_livre = e.id_livre
       INNER JOIN documentation doc ON doc.id_document = l.id_document
       INNER JOIN utilisateur u ON u.id_utilisateur = emp.id_utilisateur
       LEFT JOIN profil p ON p.id_utilisateur = u.id_utilisateur
       ${whereClause}
       ORDER BY emp.date_emprunt DESC
       LIMIT ? OFFSET ?`,
      [...queryParams, limit, offset]
    );

    return { items, total, page, limit };
  }

  static async findEmpruntById(id: number): Promise<any | null> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT emp.*,
              e.cote, e.etat as etat_exemplaire,
              doc.titre as document_titre,
              l.isbn,
              CONCAT(u.prenom, ' ', u.nom) as emprunteur_nom,
              p.email as emprunteur_email
       FROM emprunt emp
       INNER JOIN exemplaire_livre e ON e.id_exemplaire = emp.id_exemplaire
       INNER JOIN livre l ON l.id_livre = e.id_livre
       INNER JOIN documentation doc ON doc.id_document = l.id_document
       INNER JOIN utilisateur u ON u.id_utilisateur = emp.id_utilisateur
       LEFT JOIN profil p ON p.id_utilisateur = u.id_utilisateur
       WHERE emp.id_emprunt = ?`,
      [id]
    );
    return rows.length ? rows[0] : null;
  }

  static async createEmprunt(data: {
    id_exemplaire: number;
    id_utilisateur: number;
    date_retour_prevue: string;
    notes?: string | null;
  }): Promise<number> {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Vérification disponibilité
      const [exRows] = await connection.query<RowDataPacket[]>(
        `SELECT statut FROM exemplaire_livre WHERE id_exemplaire = ? FOR UPDATE`,
        [data.id_exemplaire]
      );
      if (!exRows.length) throw new Error('Exemplaire introuvable.');
      if (exRows[0].statut !== 'DISPONIBLE') {
        throw new Error(`Cet exemplaire n'est pas disponible pour l'emprunt (Statut actuel: ${exRows[0].statut}).`);
      }

      // Création de l'emprunt (le trigger trg_emprunt_ai mettra à jour le statut en 'EMPRUNTE')
      const [resEmp] = await connection.query<ResultSetHeader>(
        `INSERT INTO emprunt (id_exemplaire, id_utilisateur, date_emprunt, date_retour_prevue, statut, notes)
         VALUES (?, ?, NOW(), ?, 'EN_COURS', ?)`,
        [data.id_exemplaire, data.id_utilisateur, data.date_retour_prevue, data.notes || null]
      );

      await connection.commit();
      return resEmp.insertId;
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  static async enregistrerRetour(id_emprunt: number, data: { date_retour_effective?: string; notes?: string; etat_exemplaire?: string }): Promise<void> {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      const [rows] = await connection.query<RowDataPacket[]>(
        `SELECT * FROM emprunt WHERE id_emprunt = ? FOR UPDATE`,
        [id_emprunt]
      );
      if (!rows.length) throw new Error('Emprunt introuvable.');
      const emp = rows[0];

      if (emp.statut === 'RETOURNE') {
        throw new Error('Cet emprunt a déjà été retourné.');
      }

      // Mise à jour de l'emprunt (le trigger trg_emprunt_au remettra l'exemplaire en 'DISPONIBLE')
      await connection.query(
        `UPDATE emprunt
         SET statut = 'RETOURNE',
             date_retour_effective = COALESCE(?, NOW()),
             notes = COALESCE(?, notes)
         WHERE id_emprunt = ?`,
        [data.date_retour_effective || null, data.notes || null, id_emprunt]
      );

      if (data.etat_exemplaire) {
        await connection.query(
          `UPDATE exemplaire_livre SET etat = ? WHERE id_exemplaire = ?`,
          [data.etat_exemplaire, emp.id_exemplaire]
        );
      }

      await connection.commit();
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  }

  static async getExemplairesDisponibles(): Promise<any[]> {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT e.*, l.isbn, doc.titre as document_titre
       FROM exemplaire_livre e
       INNER JOIN livre l ON l.id_livre = e.id_livre
       INNER JOIN documentation doc ON doc.id_document = l.id_document
       WHERE e.statut = 'DISPONIBLE'
       ORDER BY doc.titre ASC, e.cote ASC`
    );
    return rows;
  }
}
