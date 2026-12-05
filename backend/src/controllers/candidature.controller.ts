import { Request, Response, NextFunction } from 'express';
import { CandidatureService } from '../services/candidature.service';
import { AppResponse } from '../utils/response';

export class CandidatureController {
  // ------------------------------------------------------------
  // PUBLIC
  // ------------------------------------------------------------
  static async getParametres(_req: Request, res: Response, next: NextFunction) {
    try {
      const parametres = await CandidatureService.getParametres();
      return AppResponse.success(res, parametres, 'Paramètres d\'adhésion.');
    } catch (err) {
      next(err);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const candidature = await CandidatureService.createCandidature(req.body);
      return AppResponse.created(res, candidature, 'Candidature créée. Conservez votre code de suivi.');
    } catch (err) {
      next(err);
    }
  }

  static async uploadPiece(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.file) {
        return AppResponse.error(res, 'Aucun fichier reçu.', 400, 'FILE_REQUIRED');
      }
      const typePiece = req.body.type_piece;
      const piece = await CandidatureService.ajouterPiece(req.params.code, typePiece, req.file);
      return AppResponse.created(res, piece, 'Pièce enregistrée.');
    } catch (err) {
      next(err);
    }
  }

  static async declarerPaiement(req: Request, res: Response, next: NextFunction) {
    try {
      const paiement = await CandidatureService.declarerPaiement(
        req.params.code,
        req.body,
        req.file || undefined
      );
      return AppResponse.created(res, paiement, 'Paiement déclaré. Il sera vérifié par nos services.');
    } catch (err) {
      next(err);
    }
  }

  static async soumettre(req: Request, res: Response, next: NextFunction) {
    try {
      const candidature = await CandidatureService.soumettre(req.params.code);
      return AppResponse.success(res, candidature, 'Candidature soumise avec succès.');
    } catch (err) {
      next(err);
    }
  }

  static async suivi(req: Request, res: Response, next: NextFunction) {
    try {
      const suivi = await CandidatureService.getSuivi(req.params.code);
      return AppResponse.success(res, suivi, 'État de la candidature.');
    } catch (err) {
      next(err);
    }
  }

  static async mesCandidatures(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return AppResponse.unauthorized(res);
      }
      const candidatures = await CandidatureService.getMesCandidatures(req.user.email);
      return AppResponse.success(res, candidatures, 'Vos candidatures.');
    } catch (err) {
      next(err);
    }
  }

  // ------------------------------------------------------------
  // ADMINISTRATION
  // ------------------------------------------------------------
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const { items, total, page, limit } = await CandidatureService.listCandidatures(req.query as any);
      return AppResponse.paginated(res, items, total, page, limit, 'Liste des candidatures.');
    } catch (err) {
      next(err);
    }
  }

  static async getDossier(req: Request, res: Response, next: NextFunction) {
    try {
      const dossier = await CandidatureService.getDossier(Number(req.params.id));
      return AppResponse.success(res, dossier, 'Dossier de candidature.');
    } catch (err) {
      next(err);
    }
  }

  static async changerStatut(req: Request, res: Response, next: NextFunction) {
    try {
      const adminId = req.user!.id_utilisateur;
      const resultat = await CandidatureService.changerStatut(
        Number(req.params.id),
        req.body.statut,
        adminId,
        req.body.motif_rejet,
        req.body.commentaire_interne
      );
      return AppResponse.success(res, resultat, 'Statut de la candidature mis à jour.');
    } catch (err) {
      next(err);
    }
  }

  static async verifierPiece(req: Request, res: Response, next: NextFunction) {
    try {
      const adminId = req.user!.id_utilisateur;
      const piece = await CandidatureService.verifierPiece(
        Number(req.params.id),
        Number(req.params.pieceId),
        req.body.statut_verification,
        req.body.commentaire_verification,
        adminId
      );
      return AppResponse.success(res, piece, 'Vérification de la pièce enregistrée.');
    } catch (err) {
      next(err);
    }
  }

  static async verifierPaiement(req: Request, res: Response, next: NextFunction) {
    try {
      const adminId = req.user!.id_utilisateur;
      const paiement = await CandidatureService.verifierPaiement(
        Number(req.params.id),
        Number(req.params.paiementId),
        req.body.statut,
        req.body.commentaire_verification,
        adminId
      );
      return AppResponse.success(res, paiement, 'Vérification du paiement enregistrée.');
    } catch (err) {
      next(err);
    }
  }

  static async downloadPiece(req: Request, res: Response, next: NextFunction) {
    try {
      const piece = await CandidatureService.getPiecePourDownload(
        Number(req.params.id),
        Number(req.params.pieceId)
      );
      return res.download(piece.chemin_fichier, piece.nom_fichier);
    } catch (err) {
      next(err);
    }
  }

  static async downloadJustificatif(req: Request, res: Response, next: NextFunction) {
    try {
      const justificatif = await CandidatureService.getJustificatifPaiement(
        Number(req.params.id),
        Number(req.params.paiementId)
      );
      return res.download(justificatif.chemin_fichier, justificatif.nom_fichier);
    } catch (err) {
      next(err);
    }
  }

  static async updateParametres(req: Request, res: Response, next: NextFunction) {
    try {
      const parametres = await CandidatureService.updateParametres(req.body);
      return AppResponse.success(res, parametres, 'Paramètres d\'adhésion mis à jour.');
    } catch (err) {
      next(err);
    }
  }
}
