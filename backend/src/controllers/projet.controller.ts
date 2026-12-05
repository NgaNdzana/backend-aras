import { Request, Response, NextFunction } from 'express';
import { ProjetService } from '../services/projet.service';
import { ResponseUtils } from '../utils/response';

export class ProjetController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await ProjetService.list(req.query as any);
      return ResponseUtils.paginated(res, result.items, result.total, result.page, result.limit, 'Liste des projets récupérée.');
    } catch (err) {
      next(err);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const projet = await ProjetService.getById(id);
      return ResponseUtils.success(res, projet, 'Détails du projet récupérés.');
    } catch (err) {
      next(err);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const projet = await ProjetService.create(req.body);
      return ResponseUtils.created(res, projet, 'Projet créé avec succès.');
    } catch (err) {
      next(err);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const projet = await ProjetService.update(id, req.body);
      return ResponseUtils.success(res, projet, 'Projet mis à jour.');
    } catch (err) {
      next(err);
    }
  }

  static async updateStatut(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const { statut } = req.body;
      const projet = await ProjetService.updateStatut(id, statut);
      return ResponseUtils.success(res, projet, 'Statut du projet mis à jour.');
    } catch (err) {
      next(err);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      await ProjetService.delete(id);
      return ResponseUtils.noContent(res);
    } catch (err) {
      next(err);
    }
  }

  static async addImage(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      if (!req.file) {
        return ResponseUtils.error(res, 'Aucune image fournie.', 400);
      }
      const chemin_image = `/uploads/projets/${req.file.filename}`;
      const legende = req.body.legende;
      const img = await ProjetService.addImage(id, chemin_image, legende);
      return ResponseUtils.created(res, img, 'Image ajoutée avec succès.');
    } catch (err) {
      next(err);
    }
  }

  static async getParticipants(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const participants = await ProjetService.getParticipants(id);
      return ResponseUtils.success(res, participants, 'Participants du projet récupérés.');
    } catch (err) {
      next(err);
    }
  }

  static async addParticipant(req: Request, res: Response, next: NextFunction) {
    try {
      const id_projet = Number(req.params.id);
      const requestedUser = req.body.id_utilisateur;
      const isStaff = req.user?.roles.some(role => ['SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE'].includes(role));
      if (requestedUser && Number(requestedUser) !== req.user?.id_utilisateur && !isStaff) {
        return ResponseUtils.forbidden(res, 'Vous ne pouvez participer qu avec votre propre compte.');
      }
      const id_utilisateur = requestedUser ? Number(requestedUser) : req.user?.id_utilisateur;
      if (!id_utilisateur) {
        return ResponseUtils.error(res, 'Utilisateur requis.', 400);
      }
      const result = await ProjetService.addParticipant(id_projet, id_utilisateur, isStaff ? req.body.role_participant : 'Bénévole');
      return ResponseUtils.created(res, result, 'Participant ajouté.');
    } catch (err) {
      next(err);
    }
  }

  static async updateParticipant(req: Request, res: Response, next: NextFunction) {
    try {
      const id_projet = Number(req.params.id);
      const id_utilisateur = Number(req.params.userId);
      const result = await ProjetService.updateParticipant(id_projet, id_utilisateur, req.body);
      return ResponseUtils.success(res, result, 'Participant mis à jour.');
    } catch (err) {
      next(err);
    }
  }

  static async removeParticipant(req: Request, res: Response, next: NextFunction) {
    try {
      const id_projet = Number(req.params.id);
      const id_utilisateur = Number(req.params.userId);
      const isStaff = req.user?.roles.some(role => ['SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE'].includes(role));
      if (id_utilisateur !== req.user?.id_utilisateur && !isStaff) {
        return ResponseUtils.forbidden(res, 'Vous ne pouvez retirer que votre propre participation.');
      }
      const result = await ProjetService.removeParticipant(id_projet, id_utilisateur);
      return ResponseUtils.success(res, result, 'Participant retiré.');
    } catch (err) {
      next(err);
    }
  }

  static async getBudget(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const budget = await ProjetService.getBudget(id);
      return ResponseUtils.success(res, budget, 'Budget du projet récupéré.');
    } catch (err) {
      next(err);
    }
  }

  static async setBudget(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const budget = await ProjetService.setBudget(id, req.body);
      return ResponseUtils.success(res, budget, 'Budget mis à jour.');
    } catch (err) {
      next(err);
    }
  }

  static async getFinances(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const finances = await ProjetService.getFinances(id);
      return ResponseUtils.success(res, finances, 'Opérations financières du projet récupérées.');
    } catch (err) {
      next(err);
    }
  }

  static async getRapport(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const rapport = await ProjetService.getRapport(id);
      return ResponseUtils.success(res, rapport, 'Rapport du projet généré.');
    } catch (err) {
      next(err);
    }
  }
}
