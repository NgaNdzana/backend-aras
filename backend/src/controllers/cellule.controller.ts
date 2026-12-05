import { Request, Response, NextFunction } from 'express';
import { CelluleService } from '../services/cellule.service';
import { ResponseUtils } from '../utils/response';

export class CelluleController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await CelluleService.list(req.query as any);
      return ResponseUtils.paginated(res, result.items, result.total, result.page, result.limit, 'Liste des cellules récupérée.');
    } catch (err) {
      next(err);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const cellule = await CelluleService.getById(id);
      return ResponseUtils.success(res, cellule, 'Détails de la cellule récupérés.');
    } catch (err) {
      next(err);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const cellule = await CelluleService.create(req.body);
      return ResponseUtils.created(res, cellule, 'Cellule créée avec succès.');
    } catch (err) {
      next(err);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const cellule = await CelluleService.update(id, req.body);
      return ResponseUtils.success(res, cellule, 'Cellule mise à jour.');
    } catch (err) {
      next(err);
    }
  }

  static async updateStatut(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const { statut } = req.body;
      const cellule = await CelluleService.updateStatut(id, statut);
      return ResponseUtils.success(res, cellule, 'Statut de la cellule mis à jour.');
    } catch (err) {
      next(err);
    }
  }

  static async getMembres(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const membres = await CelluleService.getMembres(id);
      return ResponseUtils.success(res, membres, 'Membres de la cellule récupérés.');
    } catch (err) {
      next(err);
    }
  }

  static async affecterMembre(req: Request, res: Response, next: NextFunction) {
    try {
      const id_cellule = Number(req.params.id);
      const result = await CelluleService.affecterMembre({ id_cellule, ...req.body });
      return ResponseUtils.created(res, result, 'Membre affecté à la cellule avec succès.');
    } catch (err) {
      next(err);
    }
  }

  static async updateAffectation(req: Request, res: Response, next: NextFunction) {
    try {
      const id_cellule = Number(req.params.id);
      const id_membre = Number(req.params.membreId);
      const result = await CelluleService.updateAffectation(id_cellule, id_membre, req.body);
      return ResponseUtils.success(res, result, 'Affectation mise à jour.');
    } catch (err) {
      next(err);
    }
  }

  static async terminerAffectation(req: Request, res: Response, next: NextFunction) {
    try {
      const id_cellule = Number(req.params.id);
      const id_membre = Number(req.params.membreId);
      const result = await CelluleService.terminerAffectation(id_cellule, id_membre);
      return ResponseUtils.success(res, result, 'Affectation terminée.');
    } catch (err) {
      next(err);
    }
  }

  static async getResponsables(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const responsables = await CelluleService.getResponsables(id);
      return ResponseUtils.success(res, responsables, 'Historique des responsables récupéré.');
    } catch (err) {
      next(err);
    }
  }

  static async nommerResponsable(req: Request, res: Response, next: NextFunction) {
    try {
      const id_cellule = Number(req.params.id);
      const result = await CelluleService.nommerResponsable({ id_cellule, ...req.body });
      return ResponseUtils.created(res, result, 'Responsable de la cellule nommé avec succès.');
    } catch (err) {
      next(err);
    }
  }
}
