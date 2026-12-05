import { Request, Response, NextFunction } from 'express';
import { FinanceService } from '../services/finance.service';
import { ResponseUtils } from '../utils/response';

export class FinanceController {
  // Comptes
  static async listComptes(req: Request, res: Response, next: NextFunction) {
    try {
      const comptes = await FinanceService.listComptes();
      return ResponseUtils.success(res, comptes, 'Liste des comptes financiers récupérée.');
    } catch (err) {
      next(err);
    }
  }

  static async getCompteById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const compte = await FinanceService.getCompteById(id);
      return ResponseUtils.success(res, compte, 'Compte financier récupéré.');
    } catch (err) {
      next(err);
    }
  }

  static async createCompte(req: Request, res: Response, next: NextFunction) {
    try {
      const compte = await FinanceService.createCompte(req.body);
      return ResponseUtils.created(res, compte, 'Compte financier créé.');
    } catch (err) {
      next(err);
    }
  }

  static async updateCompte(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const compte = await FinanceService.updateCompte(id, req.body);
      return ResponseUtils.success(res, compte, 'Compte mis à jour.');
    } catch (err) {
      next(err);
    }
  }

  static async getSoldeCompte(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const solde = await FinanceService.getSoldeCompte(id);
      return ResponseUtils.success(res, solde, 'Solde du compte récupéré.');
    } catch (err) {
      next(err);
    }
  }

  // Categories
  static async listCategories(req: Request, res: Response, next: NextFunction) {
    try {
      const categories = await FinanceService.listCategories();
      return ResponseUtils.success(res, categories, 'Liste des catégories financières récupérée.');
    } catch (err) {
      next(err);
    }
  }

  static async createCategorie(req: Request, res: Response, next: NextFunction) {
    try {
      const cat = await FinanceService.createCategorie(req.body);
      return ResponseUtils.created(res, cat, 'Catégorie financière ajoutée.');
    } catch (err) {
      next(err);
    }
  }

  static async updateCategorie(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const cat = await FinanceService.updateCategorie(id, req.body);
      return ResponseUtils.success(res, cat, 'Catégorie financière modifiée.');
    } catch (err) {
      next(err);
    }
  }

  // Operations
  static async listOperations(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await FinanceService.listOperations(req.query as any);
      return ResponseUtils.paginated(res, result.items, result.total, result.page, result.limit, 'Opérations financières récupérées.');
    } catch (err) {
      next(err);
    }
  }

  static async getOperationById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const op = await FinanceService.getOperationById(id);
      return ResponseUtils.success(res, op, 'Détails de l opération récupérés.');
    } catch (err) {
      next(err);
    }
  }

  static async createOperation(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id_utilisateur || null;
      const op = await FinanceService.createOperation(req.body, userId);
      return ResponseUtils.created(res, op, 'Opération financière enregistrée avec succès.');
    } catch (err) {
      next(err);
    }
  }

  static async validerOperation(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const op = await FinanceService.validerOperation(id);
      return ResponseUtils.success(res, op, 'Opération financière validée avec succès.');
    } catch (err) {
      next(err);
    }
  }

  static async annulerOperation(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const motifs = req.body.motifs || 'Demande d annulation manuelle';
      const userId = req.user?.id_utilisateur || null;
      const result = await FinanceService.annulerOperation(id, motifs, userId);
      return ResponseUtils.success(res, result, 'Opération annulée et contre-passée.');
    } catch (err) {
      next(err);
    }
  }

  // Rapports
  static async getRapports(req: Request, res: Response, next: NextFunction) {
    try {
      const tresorerie = await FinanceService.getEtatTresorerie();
      const synthese = await FinanceService.getSyntheseRecettesDepenses(Number(req.query.annee) || undefined);
      return ResponseUtils.success(res, { tresorerie, synthese }, 'Rapports financiers générés.');
    } catch (err) {
      next(err);
    }
  }

  static async getSyntheseRecettesDepenses(req: Request, res: Response, next: NextFunction) {
    try {
      const annee = req.query.annee ? Number(req.query.annee) : undefined;
      const synthese = await FinanceService.getSyntheseRecettesDepenses(annee);
      return ResponseUtils.success(res, synthese, 'Synthèse des recettes et dépenses récupérée.');
    } catch (err) {
      next(err);
    }
  }

  static async getEtatTresorerie(req: Request, res: Response, next: NextFunction) {
    try {
      const tresorerie = await FinanceService.getEtatTresorerie();
      return ResponseUtils.success(res, tresorerie, 'État de trésorerie récupéré.');
    } catch (err) {
      next(err);
    }
  }

  // Budgets
  static async getSuiviActivites(req: Request, res: Response, next: NextFunction) {
    try {
      const suivi = await FinanceService.getSuiviBudgetsActivites();
      return ResponseUtils.success(res, suivi, 'Suivi des budgets des activités récupéré.');
    } catch (err) {
      next(err);
    }
  }

  static async getSuiviProjets(req: Request, res: Response, next: NextFunction) {
    try {
      const suivi = await FinanceService.getSuiviBudgetsProjets();
      return ResponseUtils.success(res, suivi, 'Suivi des budgets des projets récupéré.');
    } catch (err) {
      next(err);
    }
  }
}
