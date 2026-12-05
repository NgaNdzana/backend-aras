import { Request, Response, NextFunction } from 'express';
import { PatrimoineService } from '../services/patrimoine.service';
import { ResponseUtils } from '../utils/response';

export class PatrimoineController {
  // Equipements
  static async listEquipements(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await PatrimoineService.listEquipements(req.query as any);
      return ResponseUtils.paginated(res, result.items, result.total, result.page, result.limit, 'Liste des équipements récupérée.');
    } catch (err) {
      next(err);
    }
  }

  static async getEquipementById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const eq = await PatrimoineService.getEquipementById(id);
      return ResponseUtils.success(res, eq, 'Détails de l équipement récupérés.');
    } catch (err) {
      next(err);
    }
  }

  static async createEquipement(req: Request, res: Response, next: NextFunction) {
    try {
      const eq = await PatrimoineService.createEquipement(req.body);
      return ResponseUtils.created(res, eq, 'Équipement ajouté avec succès.');
    } catch (err) {
      next(err);
    }
  }

  static async updateEquipement(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const eq = await PatrimoineService.updateEquipement(id, req.body);
      return ResponseUtils.success(res, eq, 'Équipement mis à jour.');
    } catch (err) {
      next(err);
    }
  }

  static async updateEquipementStatut(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const { statut } = req.body;
      const eq = await PatrimoineService.updateEquipementStatut(id, statut);
      return ResponseUtils.success(res, eq, 'Statut de l équipement mis à jour.');
    } catch (err) {
      next(err);
    }
  }

  // Mobiliers
  static async listMobiliers(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await PatrimoineService.listMobiliers(req.query as any);
      return ResponseUtils.paginated(res, result.items, result.total, result.page, result.limit, 'Liste du mobilier récupérée.');
    } catch (err) {
      next(err);
    }
  }

  static async getMobilierById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const mob = await PatrimoineService.getMobilierById(id);
      return ResponseUtils.success(res, mob, 'Détails du mobilier récupérés.');
    } catch (err) {
      next(err);
    }
  }

  static async createMobilier(req: Request, res: Response, next: NextFunction) {
    try {
      const mob = await PatrimoineService.createMobilier(req.body);
      return ResponseUtils.created(res, mob, 'Mobilier ajouté avec succès.');
    } catch (err) {
      next(err);
    }
  }

  static async updateMobilier(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const mob = await PatrimoineService.updateMobilier(id, req.body);
      return ResponseUtils.success(res, mob, 'Mobilier mis à jour.');
    } catch (err) {
      next(err);
    }
  }

  static async updateMobilierStatut(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const { statut } = req.body;
      const mob = await PatrimoineService.updateMobilierStatut(id, statut);
      return ResponseUtils.success(res, mob, 'Statut du mobilier mis à jour.');
    } catch (err) {
      next(err);
    }
  }

  // Affectations
  static async listAffectations(req: Request, res: Response, next: NextFunction) {
    try {
      const affectations = await PatrimoineService.listAffectations();
      return ResponseUtils.success(res, affectations, 'Liste des affectations de biens récupérée.');
    } catch (err) {
      next(err);
    }
  }

  static async createAffectation(req: Request, res: Response, next: NextFunction) {
    try {
      const affectation = await PatrimoineService.createAffectation(req.body);
      return ResponseUtils.created(res, affectation, 'Bien affecté avec succès.');
    } catch (err) {
      next(err);
    }
  }

  static async updateAffectation(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const result = await PatrimoineService.updateAffectation(id, req.body);
      return ResponseUtils.success(res, result, 'Affectation mise à jour.');
    } catch (err) {
      next(err);
    }
  }

  // Inventaire
  static async getInventaire(req: Request, res: Response, next: NextFunction) {
    try {
      const inventaire = await PatrimoineService.getInventaireGlobal();
      return ResponseUtils.success(res, inventaire, 'Inventaire général du patrimoine récupéré.');
    } catch (err) {
      next(err);
    }
  }
}
