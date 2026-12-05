import { Router } from 'express';
import { SympathisantController } from '../controllers/sympathisant.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/role.middleware';
import { validateBody } from '../middlewares/validation.middleware';
import { createSympathisantSchema, convertSympathisantSchema } from '../validators/membre.validator';

const router = Router();

router.use(authenticate);

/**
 * @swagger
 * tags:
 *   name: Sympathisants
 *   description: Compte sympathisant
 */

/**
 * @swagger
 * /sympathisants/me:
 *   get:
 *     summary: Mon profil sympathisant
 *     description: Retourne la fiche sympathisant du compte connecté (statut, date d adhésion en sympathie).
 *     tags: [Sympathisants]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Fiche sympathisant du compte
 *       401:
 *         description: Non authentifié
 *       404:
 *         description: Compte sans fiche sympathisant
 */
router.get('/me', SympathisantController.getMe);

router.get('/', SympathisantController.list);
router.get('/:id', SympathisantController.getById);
router.post('/', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE'), validateBody(createSympathisantSchema), SympathisantController.create);
router.put('/:id', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE'), SympathisantController.update);
router.patch('/:id/statut', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT'), SympathisantController.updateStatut);
router.post('/:id/convertir', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE'), validateBody(convertSympathisantSchema), SympathisantController.convertir);

export default router;
