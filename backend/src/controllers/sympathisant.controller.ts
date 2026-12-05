import { Request, Response, NextFunction } from 'express';
import { MembreService } from '../services/membre.service';
import { ResponseUtils } from '../utils/response';

export class SympathisantController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await MembreService.listSympathisants(req.query as any);
      return ResponseUtils.paginated(res, result.items, result.total, result.page, result.limit, 'Liste des sympathisants récupérée.');
    } catch (err) {
      next(err);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const sympathisant = await MembreService.getSympathisantById(id);
      return ResponseUtils.success(res, sympathisant, 'Détails du sympathisant récupérés.');
    } catch (err) {
      next(err);
    }
  }

  static async getMe(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return ResponseUtils.unauthorized(res);
      }
      const sympathisant = await MembreService.getSympathisantByUserId(req.user.id_utilisateur);
      return ResponseUtils.success(res, sympathisant, 'Fiche sympathisant de l utilisateur connecté.');
    } catch (err) {
      next(err);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const symp = await MembreService.createSympathisant(req.body);
      return ResponseUtils.created(res, symp, 'Sympathisant enregistré avec succès.');
    } catch (err) {
      next(err);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const symp = await MembreService.updateSympathisant(id, req.body);
      return ResponseUtils.success(res, symp, 'Sympathisant mis à jour.');
    } catch (err) {
      next(err);
    }
  }

  static async updateStatut(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const { statut } = req.body;
      const symp = await MembreService.updateStatutSympathisant(id, statut);
      return ResponseUtils.success(res, symp, 'Statut mis à jour.');
    } catch (err) {
      next(err);
    }
  }

  static async convertir(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const { matricule, date_adhesion } = req.body;
      const membre = await MembreService.convertSympathisantToMembre(id, matricule, date_adhesion);
      return ResponseUtils.success(res, membre, 'Sympathisant converti en membre avec succès.');
    } catch (err) {
      next(err);
    }
  }
}
