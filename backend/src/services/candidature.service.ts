import crypto from 'crypto';
import fs from 'fs';
import { pool } from '../config/database';
import { RowDataPacket } from 'mysql2';
import { CandidatureRepository, CandidatureListParams } from '../repositories/candidature.repository';
import { FinanceRepository } from '../repositories/finance.repository';
import { NotificationService } from './notification.service';
import { PasswordUtils } from '../utils/password';
import { TYPES_PIECE } from '../validators/candidature.validator';

const fail = (msg: string, status = 400, code = 'CANDIDATURE_ERROR'): Error => {
  const e = new Error(msg) as Error & { statusCode?: number; code?: string };
  e.statusCode = status;
  e.code = code;
  return e;
};

const STATUTS_REQUIS_PIECES = [...TYPES_PIECE] as string[];

// Transitions de statut autorisées côté administration
const TRANSITIONS_ADMIN: Record<string, string[]> = {
  SOUMISE: ['EN_EXAMEN', 'A_COMPLETER', 'ACCEPTEE', 'REJETEE'],
  EN_EXAMEN: ['A_COMPLETER', 'ACCEPTEE', 'REJETEE'],
  A_COMPLETER: ['EN_EXAMEN', 'ACCEPTEE', 'REJETEE'],
  BROUILLON: [],
  ACCEPTEE: [],
  REJETEE: []
};

// Statuts pendant lesquels le candidat peut encore déposer des documents
const STATUTS_DEPOT_AUTORISE = ['BROUILLON', 'A_COMPLETER'];

const MIME_PAR_TYPE_PIECE: Record<string, string[]> = {
  PHOTO_1: ['image/jpeg', 'image/png', 'image/webp'],
  PHOTO_2: ['image/jpeg', 'image/png', 'image/webp'],
  DEMANDE_MOTIVEE: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf',
    'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  CNI_PASSEPORT: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
  CV: ['application/pdf', 'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
};

const TYPE_COMPTE_PAR_MODE: Record<string, string> = {
  UBA: 'BANQUE',
  ORANGE_MONEY: 'MOBILE_MONEY',
  MTN_MOMO: 'MOBILE_MONEY',
  ESPECES: 'CAISSE'
};

export class CandidatureService {
  // ------------------------------------------------------------
  // PARAMETRES
  // ------------------------------------------------------------
  static async getParametres() {
    const parametres = await CandidatureRepository.getParametres();
    if (!parametres) throw fail('Paramètres d\'adhésion non configurés.');
    return parametres;
  }

  static async updateParametres(data: any) {
    await CandidatureRepository.updateParametres(data);
    return await CandidatureRepository.getParametres();
  }

  // ------------------------------------------------------------
  // DEPOT PUBLIC
  // ------------------------------------------------------------
  private static async genererCode(): Promise<string> {
    const annee = new Date().getFullYear();
    for (let i = 0; i < 10; i++) {
      const code = `ARAS-${annee}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      const existing = await CandidatureRepository.findByCode(code);
      if (!existing) return code;
    }
    throw fail('Impossible de générer un code de candidature unique.');
  }

  static async createCandidature(data: any) {
    const parametres = await this.getParametres();
    if (!parametres.candidature_active) {
      throw fail('Le dépôt de candidature est momentanément fermé.');
    }

    const code = await this.genererCode();
    const id = await CandidatureRepository.createCandidature({
      ...data,
      code_candidature: code,
      montant_frais: parametres.frais_adhesion,
      devise: parametres.devise
    });

    return await CandidatureRepository.findById(id);
  }

  private static async getCandidatureDepotAutorise(code: string) {
    const candidature = await CandidatureRepository.findByCode(code);
    if (!candidature) throw fail('Candidature introuvable.', 404);
    if (!STATUTS_DEPOT_AUTORISE.includes(candidature.statut)) {
      throw fail('Cette candidature ne peut plus être modifiée.');
    }
    return candidature;
  }

  static async ajouterPiece(code: string, type_piece: string, file: Express.Multer.File) {
    const candidature = await this.getCandidatureDepotAutorise(code);

    if (!STATUTS_REQUIS_PIECES.includes(type_piece)) {
      throw fail('Type de pièce inconnu.');
    }
    const mimes = MIME_PAR_TYPE_PIECE[type_piece] || [];
    if (!mimes.includes(file.mimetype)) {
      fs.unlink(file.path, () => {});
      throw fail(`Format de fichier non autorisé pour la pièce ${type_piece}.`);
    }

    const { id_piece, ancien_chemin } = await CandidatureRepository.upsertPiece(
      candidature.id_candidature,
      type_piece,
      {
        nom_fichier: file.originalname,
        chemin_fichier: file.path,
        type_mime: file.mimetype,
        taille_octets: file.size
      }
    );

    // Supprimer l'ancien fichier remplacé
    if (ancien_chemin && ancien_chemin !== file.path) {
      fs.unlink(ancien_chemin, () => {});
    }

    return await CandidatureRepository.findPieceById(id_piece);
  }

  static async declarerPaiement(code: string, data: any, file?: Express.Multer.File) {
    const candidature = await this.getCandidatureDepotAutorise(code);

    const id = await CandidatureRepository.createPaiement({
      id_candidature: candidature.id_candidature,
      mode_paiement: data.mode_paiement,
      montant: candidature.montant_frais,
      devise: candidature.devise,
      reference_transaction: data.reference_transaction,
      nom_deposant: data.nom_deposant,
      chemin_justificatif: file ? file.path : null
    });

    return await CandidatureRepository.findPaiementById(id);
  }

  static async soumettre(code: string) {
    const candidature = await this.getCandidatureDepotAutorise(code);

    // Vérifier la présence des 5 pièces requises
    const pieces = await CandidatureRepository.getPieces(candidature.id_candidature);
    const typesDeposes = pieces.map((p: any) => p.type_piece);
    const manquantes = STATUTS_REQUIS_PIECES.filter(t => !typesDeposes.includes(t));
    if (manquantes.length) {
      throw fail(`Dossier incomplet. Pièces manquantes : ${manquantes.join(', ')}.`);
    }

    // Vérifier qu'au moins un paiement est déclaré
    const paiements = await CandidatureRepository.getPaiements(candidature.id_candidature);
    const aUnPaiement = paiements.some((p: any) => p.statut !== 'REJETE');
    if (!aUnPaiement) {
      throw fail('Aucun paiement déclaré. Veuillez déclarer le paiement des frais de candidature.');
    }

    await CandidatureRepository.soumettre(candidature.id_candidature);
    void NotificationService.sendMail(
      candidature.email,
      `Candidature ${candidature.code_candidature} soumise - ARAS`,
      `Votre candidature ${candidature.code_candidature} a été soumise avec succès. Conservez ce code pour suivre son traitement.`
    );
    return await CandidatureRepository.findById(candidature.id_candidature);
  }

  static async getSuivi(code: string) {
    const candidature = await CandidatureRepository.findByCode(code);
    if (!candidature) throw fail('Candidature introuvable. Vérifiez votre code de suivi.', 404);

    const pieces = await CandidatureRepository.getPieces(candidature.id_candidature);
    const paiements = await CandidatureRepository.getPaiements(candidature.id_candidature);

    return {
      code_candidature: candidature.code_candidature,
      statut: candidature.statut,
      motif_rejet: ['REJETEE', 'A_COMPLETER'].includes(candidature.statut) ? candidature.motif_rejet : null,
      date_soumission: candidature.date_soumission,
      date_decision: candidature.date_decision,
      pieces: pieces.map((p: any) => ({
        type_piece: p.type_piece,
        statut_verification: p.statut_verification,
        commentaire_verification: p.statut_verification === 'NON_CONFORME' ? p.commentaire_verification : null
      })),
      paiements: paiements.map((p: any) => ({
        mode_paiement: p.mode_paiement,
        montant: p.montant,
        devise: p.devise,
        statut: p.statut,
        commentaire_verification: p.statut === 'REJETE' ? p.commentaire_verification : null
      }))
    };
  }

  // Candidatures du compte connecte (rattachement par email)
  static async getMesCandidatures(email: string) {
    if (!email) return [];
    return await CandidatureRepository.findByEmail(email);
  }

  // ------------------------------------------------------------
  // ADMINISTRATION
  // ------------------------------------------------------------
  static async listCandidatures(params: CandidatureListParams) {
    return await CandidatureRepository.listCandidatures(params);
  }

  static async getDossier(id: number) {
    const candidature = await CandidatureRepository.findById(id);
    if (!candidature) throw fail('Candidature introuvable.', 404);

    const pieces = await CandidatureRepository.getPieces(id);
    const paiements = await CandidatureRepository.getPaiements(id);

    return { candidature, pieces, paiements };
  }

  static async changerStatut(
    id: number,
    statut: string,
    adminId: number,
    motif_rejet?: string | null,
    commentaire_interne?: string | null
  ) {
    const candidature = await CandidatureRepository.findById(id);
    if (!candidature) throw fail('Candidature introuvable.', 404);

    const autorisees = TRANSITIONS_ADMIN[candidature.statut] || [];
    if (!autorisees.includes(statut)) {
      throw fail(`Transition impossible : ${candidature.statut} → ${statut}.`);
    }
    if ((statut === 'REJETEE' || statut === 'A_COMPLETER') && !motif_rejet) {
      throw fail('Un motif est obligatoire pour rejeter ou renvoyer une candidature en complément.');
    }

    if (statut === 'ACCEPTEE') {
      return await this.accepter(candidature, adminId);
    }

    await CandidatureRepository.updateStatutAdmin(id, statut, adminId, motif_rejet, commentaire_interne);
    return await CandidatureRepository.findById(id);
  }

  private static async accepter(candidature: any, adminId: number) {
    // 1. Dossier complet : les 5 pièces requises présentes et conformes
    const pieces = await CandidatureRepository.getPieces(candidature.id_candidature);
    for (const type of STATUTS_REQUIS_PIECES) {
      const piece = pieces.find((p: any) => p.type_piece === type);
      if (!piece) throw fail(`Pièce manquante : ${type}.`);
      if (piece.statut_verification !== 'CONFORME') {
        throw fail(`La pièce ${type} n'est pas vérifiée conforme.`);
      }
    }

    // 2. Un paiement confirmé couvrant les frais
    const paiements = await CandidatureRepository.getPaiements(candidature.id_candidature);
    const paiementOk = paiements.find(
      (p: any) => p.statut === 'CONFIRME' && Number(p.montant) >= Number(candidature.montant_frais)
    );
    if (!paiementOk) {
      throw fail('Aucun paiement confirmé ne couvre les frais de candidature.');
    }

    // 3. Transaction : utilisateur + profil + membre + compte + candidature
    const motDePasseTemporaire = `Aras-${crypto.randomBytes(4).toString('hex')}`;
    const hash = await PasswordUtils.hash(motDePasseTemporaire);

    const resultat = await CandidatureRepository.accepterCandidature(candidature, adminId, hash);

    return {
      candidature: await CandidatureRepository.findById(candidature.id_candidature),
      membre: {
        id_membre: resultat.id_membre,
        matricule: resultat.matricule,
        id_utilisateur: resultat.id_utilisateur
      },
      identifiants: {
        email: candidature.email,
        mot_de_passe_temporaire: motDePasseTemporaire
      }
    };
  }

  static async verifierPiece(
    idCandidature: number,
    idPiece: number,
    statut: string,
    commentaire: string | null | undefined,
    adminId: number
  ) {
    const piece = await CandidatureRepository.findPieceById(idPiece);
    if (!piece || piece.id_candidature !== idCandidature) {
      throw fail('Pièce introuvable pour cette candidature.', 404);
    }

    await CandidatureRepository.verifyPiece(idPiece, statut, commentaire, adminId);
    return await CandidatureRepository.findPieceById(idPiece);
  }

  static async verifierPaiement(
    idCandidature: number,
    idPaiement: number,
    statut: string,
    commentaire: string | null | undefined,
    adminId: number
  ) {
    const paiement = await CandidatureRepository.findPaiementById(idPaiement);
    if (!paiement || paiement.id_candidature !== idCandidature) {
      throw fail('Paiement introuvable pour cette candidature.', 404);
    }
    if (paiement.statut !== 'EN_ATTENTE') {
      throw fail('Ce paiement a déjà été traité.');
    }

    await CandidatureRepository.verifyPaiement(idPaiement, statut, commentaire, adminId);

    if (statut === 'CONFIRME') {
      const candidature = await CandidatureRepository.findById(idCandidature);
      await this.enregistrerRecetteComptable(paiement, candidature, adminId);
    }

    return await CandidatureRepository.findPaiementById(idPaiement);
  }

  // Enregistre la recette dans operation_financiere (best-effort :
  // si la table n'existe pas sur l'hébergement, le paiement reste confirmé).
  private static async enregistrerRecetteComptable(paiement: any, candidature: any, adminId: number) {
    try {
      const typeCompte = TYPE_COMPTE_PAR_MODE[paiement.mode_paiement] || 'AUTRE';
      const [comptes] = await pool.query<RowDataPacket[]>(
        `SELECT id_compte FROM compte_financier
         WHERE type_compte = ? AND statut = 'ACTIF' ORDER BY id_compte LIMIT 1`,
        [typeCompte]
      );
      if (!comptes.length) {
        console.warn(`[CANDIDATURE] Aucun compte financier actif de type ${typeCompte} : recette non enregistrée.`);
        return;
      }

      const [cats] = await pool.query<RowDataPacket[]>(
        `SELECT id_categorie FROM categorie_financiere
         WHERE libelle = ? AND type_categorie IN ('RECETTE','LES_DEUX') LIMIT 1`,
        ['Frais de candidature']
      );
      let idCategorie: number;
      if (cats.length) {
        idCategorie = cats[0].id_categorie;
      } else {
        const [resCat] = await pool.query<any>(
          `INSERT INTO categorie_financiere (libelle, type_categorie, description)
           VALUES ('Frais de candidature', 'RECETTE', 'Frais de dossier des candidatures à l''adhésion')`
        );
        idCategorie = resCat.insertId;
      }

      const idOperation = await FinanceRepository.createOperation({
        id_compte: comptes[0].id_compte,
        id_categorie: idCategorie,
        type_operation: 'RECETTE',
        montant: paiement.montant,
        date_operation: new Date().toISOString().slice(0, 19).replace('T', ' '),
        libelle: `Frais de candidature ${candidature.code_candidature} - ${candidature.nom} ${candidature.prenom}`,
        reference_piece: `CAND-${candidature.code_candidature}-P${paiement.id_paiement}`,
        statut: 'VALIDEE',
        cree_par: adminId
      });

      await CandidatureRepository.setPaiementOperation(paiement.id_paiement, idOperation);
    } catch (err) {
      console.warn('[CANDIDATURE] Enregistrement comptable impossible (operation_financiere indisponible ?) :', err);
    }
  }

  // ------------------------------------------------------------
  // TELECHARGEMENT SECURISE DES PIECES (admin)
  // ------------------------------------------------------------
  static async getPiecePourDownload(idCandidature: number, idPiece: number) {
    const piece = await CandidatureRepository.findPieceById(idPiece);
    if (!piece || piece.id_candidature !== idCandidature) {
      throw fail('Pièce introuvable pour cette candidature.', 404);
    }
    return piece;
  }

  static async getJustificatifPaiement(idCandidature: number, idPaiement: number) {
    const paiement = await CandidatureRepository.findPaiementById(idPaiement);
    if (!paiement || paiement.id_candidature !== idCandidature) {
      throw fail('Paiement introuvable pour cette candidature.', 404);
    }
    if (!paiement.chemin_justificatif) {
      throw fail('Aucun justificatif pour ce paiement.');
    }
    return {
      chemin_fichier: paiement.chemin_justificatif,
      nom_fichier: `justificatif-paiement-${paiement.id_paiement}`
    };
  }
}
