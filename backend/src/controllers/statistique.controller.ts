import { Request, Response, NextFunction } from 'express';
import { StatistiqueService } from '../services/statistique.service';
import { ResponseUtils } from '../utils/response';

export class StatistiqueController {
  static async getDashboard(req: Request, res: Response, next: NextFunction) {
    try {
      const dashboard = await StatistiqueService.getDashboard();
      return ResponseUtils.success(res, dashboard, 'Tableau de bord récupéré avec succès.');
    } catch (err) {
      next(err);
    }
  }

  static async getMembres(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await StatistiqueService.getStatsMembres();
      return ResponseUtils.success(res, stats, 'Statistiques des membres récupérées.');
    } catch (err) {
      next(err);
    }
  }

  static async getActivites(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await StatistiqueService.getStatsActivites();
      return ResponseUtils.success(res, stats, 'Statistiques des activités récupérées.');
    } catch (err) {
      next(err);
    }
  }

  static async getProjets(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await StatistiqueService.getStatsProjets();
      return ResponseUtils.success(res, stats, 'Statistiques des projets récupérées.');
    } catch (err) {
      next(err);
    }
  }

  static async getFinances(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await StatistiqueService.getStatsFinances();
      return ResponseUtils.success(res, stats, 'Statistiques financières récupérées.');
    } catch (err) {
      next(err);
    }
  }

  static async getBibliotheque(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await StatistiqueService.getStatsBibliotheque();
      return ResponseUtils.success(res, stats, 'Statistiques de la bibliothèque récupérées.');
    } catch (err) {
      next(err);
    }
  }

  static async getPatrimoine(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await StatistiqueService.getStatsPatrimoine();
      return ResponseUtils.success(res, stats, 'Statistiques du patrimoine récupérées.');
    } catch (err) {
      next(err);
    }
  }

  static async getEvolution(req: Request, res: Response, next: NextFunction) {
    try {
      const annee = req.query.annee ? Number(req.query.annee) : undefined;
      const stats = await StatistiqueService.getEvolution(annee);
      return ResponseUtils.success(res, stats, 'Évolution récupérée.');
    } catch (err) {
      next(err);
    }
  }
}
