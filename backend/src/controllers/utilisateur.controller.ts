import { Request, Response, NextFunction } from 'express';
import { UtilisateurService } from '../services/utilisateur.service';
import { ResponseUtils } from '../utils/response';

export class UtilisateurController {
  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const user = await UtilisateurService.getById(id);
      return ResponseUtils.success(res, user, 'Utilisateur récupéré.');
    } catch (err) {
      next(err);
    }
  }

  static async updateProfil(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const user = await UtilisateurService.updateProfil(id, req.body);
      return ResponseUtils.success(res, user, 'Profil mis à jour.');
    } catch (err) {
      next(err);
    }
  }

  static async updateCoordonnees(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const user = await UtilisateurService.updateCoordonnees(id, req.body);
      return ResponseUtils.success(res, user, 'Coordonnées mises à jour.');
    } catch (err) {
      next(err);
    }
  }

  static async updatePassword(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const { nouveau_mot_de_passe } = req.body;
      await UtilisateurService.updatePassword(id, nouveau_mot_de_passe);
      return ResponseUtils.success(res, null, 'Mot de passe modifié avec succès.');
    } catch (err) {
      next(err);
    }
  }
}
