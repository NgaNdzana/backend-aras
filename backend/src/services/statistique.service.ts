import { pool } from '../config/database';
import { RowDataPacket } from 'mysql2';

export class StatistiqueService {
  static async getDashboard() {
    // Un seul aller-retour : tous les compteurs sont agrégés en sous-requêtes
    // scalaires. Chaque requête séparée ajouterait un RTT réseau vers MySQL.
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT
         (SELECT COUNT(*) FROM membre) AS total_membres,
         (SELECT COUNT(*) FROM membre WHERE statut = 'ACTIF') AS membres_actifs,
         (SELECT COUNT(*) FROM sympathisant) AS total_sympathisants,
         (SELECT COUNT(*) FROM cellule WHERE statut = 'ACTIVE') AS total_cellules,
         (SELECT COUNT(*) FROM activite) AS total_activites,
         (SELECT COUNT(*) FROM activite WHERE date_debut >= NOW()) AS activites_a_venir,
         (SELECT COUNT(*) FROM activite WHERE statut = 'TERMINEE') AS activites_terminees,
         (SELECT COUNT(*) FROM projet) AS total_projets,
         (SELECT COUNT(*) FROM projet WHERE statut = 'EN_COURS') AS projets_en_cours,
         (SELECT IFNULL(SUM(montant), 0) FROM operation_financiere
           WHERE statut = 'VALIDEE' AND type_operation = 'RECETTE') AS total_recettes,
         (SELECT IFNULL(SUM(montant), 0) FROM operation_financiere
           WHERE statut = 'VALIDEE' AND type_operation = 'DEPENSE') AS total_depenses,
         (SELECT IFNULL(SUM(solde_actuel), 0) FROM v_solde_compte) AS tresorerie_totale,
         (SELECT COUNT(*) FROM documentation WHERE type_document = 'LIVRE') AS total_livres,
         (SELECT COUNT(*) FROM emprunt WHERE statut = 'EN_COURS') AS emprunts_en_cours,
         (SELECT COUNT(*) FROM emprunt WHERE statut = 'EN_COURS' AND date_retour_prevue < NOW()) AS emprunts_en_retard`
    );

    const r = rows[0] || {};
    return {
      membres: {
        total: r.total_membres || 0,
        actifs: r.membres_actifs || 0,
        sympathisants: r.total_sympathisants || 0
      },
      cellules: {
        total: r.total_cellules || 0
      },
      activites: {
        total: r.total_activites || 0,
        a_venir: r.activites_a_venir || 0,
        terminees: r.activites_terminees || 0
      },
      projets: {
        total: r.total_projets || 0,
        en_cours: r.projets_en_cours || 0
      },
      finances: {
        total_recettes: r.total_recettes || 0,
        total_depenses: r.total_depenses || 0,
        tresorerie_totale: r.tresorerie_totale || 0
      },
      bibliotheque: {
        total_livres: r.total_livres || 0,
        emprunts_en_cours: r.emprunts_en_cours || 0,
        emprunts_en_retard: r.emprunts_en_retard || 0
      }
    };
  }

  static async getStatsMembres() {
    const [[parSexe], [parStatut], [evolutionAdhesion]] = await Promise.all([
      pool.query<RowDataPacket[]>(
        `SELECT u.sexe, COUNT(*) as total
         FROM membre m
         INNER JOIN utilisateur u ON u.id_utilisateur = m.id_utilisateur
         GROUP BY u.sexe`
      ),
      pool.query<RowDataPacket[]>(
        `SELECT statut, COUNT(*) as total FROM membre GROUP BY statut`
      ),
      pool.query<RowDataPacket[]>(
        `SELECT YEAR(date_adhesion) as annee, COUNT(*) as total
         FROM membre
         GROUP BY YEAR(date_adhesion)
         ORDER BY annee ASC`
      )
    ]);

    return {
      repartition_sexe: parSexe,
      repartition_statut: parStatut,
      evolution_adhesions: evolutionAdhesion
    };
  }

  static async getStatsActivites() {
    const [[parStatut], [participations]] = await Promise.all([
      pool.query<RowDataPacket[]>(
        `SELECT statut, COUNT(*) as total FROM activite GROUP BY statut`
      ),
      pool.query<RowDataPacket[]>(
      `SELECT a.titre, COUNT(pa.id_utilisateur) as nb_participants
       FROM activite a
       LEFT JOIN participation_activite pa ON pa.id_activite = a.id_activite
       GROUP BY a.id_activite, a.titre
       ORDER BY nb_participants DESC
       LIMIT 10`
      )
    ]);

    return {
      par_statut: parStatut,
      top_activites: participations
    };
  }

  static async getStatsProjets() {
    const [[parStatut], [suiviBudgets]] = await Promise.all([
      pool.query<RowDataPacket[]>(
        `SELECT statut, COUNT(*) as total FROM projet GROUP BY statut`
      ),
      pool.query<RowDataPacket[]>(
        `SELECT code_projet, titre, montant_previsionnel, depenses_reelles FROM v_suivi_budget_projet`
      )
    ]);

    return {
      par_statut: parStatut,
      suivi_budgets: suiviBudgets
    };
  }

  static async getStatsFinances() {
    const [[parCategorie], [soldes]] = await Promise.all([
      pool.query<RowDataPacket[]>(
        `SELECT c.libelle, c.type_categorie, SUM(o.montant) as total
         FROM operation_financiere o
         INNER JOIN categorie_financiere c ON c.id_categorie = o.id_categorie
         WHERE o.statut = 'VALIDEE'
         GROUP BY c.id_categorie, c.libelle, c.type_categorie`
      ),
      pool.query<RowDataPacket[]>(
        `SELECT * FROM v_solde_compte`
      )
    ]);

    return {
      par_categorie: parCategorie,
      soldes_comptes: soldes
    };
  }

  static async getStatsBibliotheque() {
    const [[parType], [empruntsStatut]] = await Promise.all([
      pool.query<RowDataPacket[]>(
        `SELECT type_document, COUNT(*) as total FROM documentation GROUP BY type_document`
      ),
      pool.query<RowDataPacket[]>(
        `SELECT statut, COUNT(*) as total FROM emprunt GROUP BY statut`
      )
    ]);

    return {
      documents_par_type: parType,
      emprunts_par_statut: empruntsStatut
    };
  }

  static async getStatsPatrimoine() {
    const [[etatEquipements], [etatMobiliers]] = await Promise.all([
      pool.query<RowDataPacket[]>(
        `SELECT etat, COUNT(*) as total FROM equipement GROUP BY etat`
      ),
      pool.query<RowDataPacket[]>(
        `SELECT etat, COUNT(*) as total FROM mobilier GROUP BY etat`
      )
    ]);

    return {
      equipements_par_etat: etatEquipements,
      mobiliers_par_etat: etatMobiliers
    };
  }

  static async getEvolution(annee?: number) {
    const year = annee || new Date().getFullYear();
    const [[finances], [adhesions]] = await Promise.all([
      pool.query<RowDataPacket[]>(
        `SELECT
           MONTH(date_operation) as mois,
           SUM(CASE WHEN type_operation = 'RECETTE' THEN montant ELSE 0 END) as recettes,
           SUM(CASE WHEN type_operation = 'DEPENSE' THEN montant ELSE 0 END) as depenses
         FROM operation_financiere
         WHERE statut = 'VALIDEE' AND YEAR(date_operation) = ?
         GROUP BY MONTH(date_operation)
         ORDER BY mois ASC`,
        [year]
      ),
      pool.query<RowDataPacket[]>(
        `SELECT
           MONTH(date_adhesion) as mois,
           COUNT(*) as nouveaux_membres
         FROM membre
         WHERE YEAR(date_adhesion) = ?
         GROUP BY MONTH(date_adhesion)
         ORDER BY mois ASC`,
        [year]
      )
    ]);

    return {
      annee: year,
      finances,
      adhesions
    };
  }
}
