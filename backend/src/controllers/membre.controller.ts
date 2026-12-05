import { Request, Response, NextFunction } from 'express';
import { MembreService } from '../services/membre.service';
import { ResponseUtils } from '../utils/response';

export class MembreController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await MembreService.listMembres(req.query as any);
      return ResponseUtils.paginated(res, result.items, result.total, result.page, result.limit, 'Liste des membres récupérée.');
    } catch (err) {
      next(err);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const membre = await MembreService.getMembreById(id);
      return ResponseUtils.success(res, membre, 'Détails du membre récupérés.');
    } catch (err) {
      next(err);
    }
  }

  static async getMe(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return ResponseUtils.unauthorized(res);
      }
      const membre = await MembreService.getMembreByUserId(req.user.id_utilisateur);
      return ResponseUtils.success(res, membre, 'Fiche membre de l utilisateur connecté.');
    } catch (err) {
      next(err);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const membre = await MembreService.createMembre(req.body);
      return ResponseUtils.created(res, membre, 'Membre créé avec succès.');
    } catch (err) {
      next(err);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const membre = await MembreService.updateMembre(id, req.body);
      return ResponseUtils.success(res, membre, 'Membre mis à jour avec succès.');
    } catch (err) {
      next(err);
    }
  }

  static async updateStatut(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const { statut } = req.body;
      const membre = await MembreService.updateStatut(id, statut);
      return ResponseUtils.success(res, membre, 'Statut du membre mis à jour.');
    } catch (err) {
      next(err);
    }
  }

  static async getActivites(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const activites = await MembreService.getActivites(id);
      return ResponseUtils.success(res, activites, 'Activités du membre récupérées.');
    } catch (err) {
      next(err);
    }
  }

  static async getProjets(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const projets = await MembreService.getProjets(id);
      return ResponseUtils.success(res, projets, 'Projets du membre récupérés.');
    } catch (err) {
      next(err);
    }
  }

  static async getCellules(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const cellules = await MembreService.getCellules(id);
      return ResponseUtils.success(res, cellules, 'Cellules du membre récupérées.');
    } catch (err) {
      next(err);
    }
  }

  static async uploadPhoto(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      if (!req.file) {
        return ResponseUtils.error(res, 'Aucun fichier fourni.', 400);
      }
      const photoUrl = `/uploads/membres/${req.file.filename}`;
      const membre = await MembreService.updatePhoto(id, photoUrl);
      return ResponseUtils.success(res, membre, 'Photo mise à jour.');
    } catch (err) {
      next(err);
    }
  }
}
