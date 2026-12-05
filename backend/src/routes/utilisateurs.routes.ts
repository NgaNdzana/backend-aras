import { Router, Request, Response, NextFunction } from 'express';
import { UtilisateurController } from '../controllers/utilisateur.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { AppResponse } from '../utils/response';

const router = Router();

// Le titulaire du compte ou un administrateur peut consulter/modifier le profil
function selfOrAdmin(req: Request, res: Response, next: NextFunction): void {
  const id = Number(req.params.id);
  const roles = req.user?.roles || [];
  if (req.user && (req.user.id_utilisateur === id || roles.includes('SUPER_ADMIN') || roles.includes('ADMIN'))) {
    return next();
  }
  AppResponse.forbidden(res, 'Accès réservé au titulaire du compte ou à un administrateur.');
}

router.use(authenticate);

router.get('/:id', selfOrAdmin, UtilisateurController.getById);
router.put('/:id/profil', selfOrAdmin, UtilisateurController.updateProfil);
router.patch('/:id/coordonnees', selfOrAdmin, UtilisateurController.updateCoordonnees);
router.patch('/:id/mot-de-passe', selfOrAdmin, UtilisateurController.updatePassword);

export default router;
