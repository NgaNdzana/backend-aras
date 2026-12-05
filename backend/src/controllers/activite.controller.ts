import { Request, Response, NextFunction } from 'express';
import { ActiviteService } from '../services/activite.service';
import { ResponseUtils } from '../utils/response';

export class ActiviteController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await ActiviteService.list(req.query as any);
      return ResponseUtils.paginated(res, result.items, result.total, result.page, result.limit, 'Liste des activités récupérée.');
    } catch (err) {
      next(err);
    }
  }

  static async listPublic(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await ActiviteService.listPublic(req.query as any);
      return ResponseUtils.paginated(res, result.items, result.total, result.page, result.limit, 'Activités publiques récupérées.');
    } catch (err) {
      next(err);
    }
  }

  static async listAVenir(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await ActiviteService.listAVenir(req.query as any);
      return ResponseUtils.paginated(res, result.items, result.total, result.page, result.limit, 'Activités à venir récupérées.');
    } catch (err) {
      next(err);
    }
  }

  static async listTerminees(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await ActiviteService.listTerminees(req.query as any);
      return ResponseUtils.paginated(res, result.items, result.total, result.page, result.limit, 'Activités terminées récupérées.');
    } catch (err) {
      next(err);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const activite = await ActiviteService.getById(id);
      return ResponseUtils.success(res, activite, 'Détails de l activité récupérés.');
    } catch (err) {
      next(err);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const activite = await ActiviteService.create(req.body);
      return ResponseUtils.created(res, activite, 'Activité créée avec succès.');
    } catch (err) {
      next(err);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const activite = await ActiviteService.update(id, req.body);
      return ResponseUtils.success(res, activite, 'Activité mise à jour.');
    } catch (err) {
      next(err);
    }
  }

  static async updateStatut(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const { statut } = req.body;
      const activite = await ActiviteService.updateStatut(id, statut);
      return ResponseUtils.success(res, activite, 'Statut de l activité mis à jour.');
    } catch (err) {
      next(err);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      await ActiviteService.delete(id);
      return ResponseUtils.noContent(res);
    } catch (err) {
      next(err);
    }
  }

  static async addImage(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      if (!req.file) {
        return ResponseUtils.error(res, 'Aucune image téléversée.', 400);
      }
      const chemin_image = `/uploads/activites/${req.file.filename}`;
      const legende = req.body.legende;
      const img = await ActiviteService.addImage(id, chemin_image, legende);
      return ResponseUtils.created(res, img, 'Image ajoutée avec succès.');
    } catch (err) {
      next(err);
    }
  }

  static async getImages(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const images = await ActiviteService.getImages(id);
      return ResponseUtils.success(res, images, 'Images de l activité récupérées.');
    } catch (err) {
      next(err);
    }
  }

  static async deleteImage(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const imageId = Number(req.params.imageId);
      await ActiviteService.deleteImage(id, imageId);
      return ResponseUtils.success(res, null, 'Image supprimée avec succès.');
    } catch (err) {
      next(err);
    }
  }

  static async getParticipants(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const participants = await ActiviteService.getParticipants(id);
      return ResponseUtils.success(res, participants, 'Liste des participants récupérée.');
    } catch (err) {
      next(err);
    }
  }

  static async addParticipant(req: Request, res: Response, next: NextFunction) {
    try {
      const id_activite = Number(req.params.id);
      const requestedUser = req.body.id_utilisateur;
      const isStaff = req.user?.roles.some(role => ['SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE'].includes(role));
      if (requestedUser && Number(requestedUser) !== req.user?.id_utilisateur && !isStaff) {
        return ResponseUtils.forbidden(res, 'Vous ne pouvez inscrire que votre propre compte.');
      }
      const id_utilisateur = requestedUser ? Number(requestedUser) : req.user?.id_utilisateur;
      if (!Number.isSafeInteger(id_activite) || id_activite <= 0 || !Number.isSafeInteger(id_utilisateur) || Number(id_utilisateur) <= 0) {
        return ResponseUtils.error(res, 'Identifiant invalide.', 422);
      }
      if (!id_utilisateur) {
        return ResponseUtils.error(res, 'Utilisateur requis.', 400);
      }
      const result = await ActiviteService.addParticipant(id_activite, id_utilisateur);
      return ResponseUtils.created(res, result, 'Inscription enregistrée.');
    } catch (err) {
      next(err);
    }
  }

  static async removeParticipant(req: Request, res: Response, next: NextFunction) {
    try {
      const id_activite = Number(req.params.id);
      const id_utilisateur = Number(req.params.userId);
      const isStaff = req.user?.roles.some(role => ['SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE'].includes(role));
      if (id_utilisateur !== req.user?.id_utilisateur && !isStaff) {
        return ResponseUtils.forbidden(res, 'Vous ne pouvez annuler que votre propre inscription.');
      }
      const result = await ActiviteService.removeParticipant(id_activite, id_utilisateur, !!isStaff);
      return ResponseUtils.success(res, result, 'Désinscription effectuée.');
    } catch (err) {
      next(err);
    }
  }

  static async mesInscriptions(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return ResponseUtils.unauthorized(res);
      }
      const inscriptions = await ActiviteService.listInscriptionsUtilisateur(req.user.id_utilisateur);
      return ResponseUtils.success(res, inscriptions, 'Vos inscriptions récupérées.');
    } catch (err) {
      next(err);
    }
  }

  static async updatePresence(req: Request, res: Response, next: NextFunction) {
    try {
      const id_activite = Number(req.params.id);
      const id_utilisateur = Number(req.params.userId);
      const { statut_participation } = req.body;
      const result = await ActiviteService.updatePresence(id_activite, id_utilisateur, statut_participation);
      return ResponseUtils.success(res, result, 'Présence mise à jour.');
    } catch (err) {
      next(err);
    }
  }

  static async getBudget(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const budget = await ActiviteService.getBudget(id);
      return ResponseUtils.success(res, budget, 'Budget de l activité récupéré.');
    } catch (err) {
      next(err);
    }
  }

  static async setBudget(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const budget = await ActiviteService.setBudget(id, req.body);
      return ResponseUtils.success(res, budget, 'Budget mis à jour.');
    } catch (err) {
      next(err);
    }
  }

  static async getFinances(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const finances = await ActiviteService.getFinances(id);
      return ResponseUtils.success(res, finances, 'Opérations financières de l activité récupérées.');
    } catch (err) {
      next(err);
    }
  }

  static async getRapport(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const rapport = await ActiviteService.getRapport(id);
      return ResponseUtils.success(res, rapport, 'Rapport de l activité généré.');
    } catch (err) {
      next(err);
    }
  }
}
