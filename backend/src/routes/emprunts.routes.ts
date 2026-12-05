import { Router } from 'express';
import { BibliothequeController } from '../controllers/bibliotheque.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/role.middleware';
import { validateBody } from '../middlewares/validation.middleware';
import { createEmpruntSchema, retourEmpruntSchema } from '../validators/bibliotheque.validator';

const router = Router();

router.use(authenticate);

router.get('/', requireRoles('SUPER_ADMIN', 'ADMIN', 'RESPONSABLE_BIBLIOTHEQUE'), BibliothequeController.listEmprunts);
router.get('/en-retard', requireRoles('SUPER_ADMIN', 'ADMIN', 'RESPONSABLE_BIBLIOTHEQUE'), BibliothequeController.getEmpruntsEnRetard);
/**
 * @swagger
 * /emprunts/exemplaires/disponibles:
 *   get:
 *     summary: Exemplaires de livres disponibles à l emprunt
 *     tags: [Bibliotheque]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Exemplaires disponibles récupérés
 *       401:
 *         description: Non authentifié
 */
router.get('/exemplaires/disponibles', BibliothequeController.getExemplairesDisponibles);
router.get('/utilisateur/:id', BibliothequeController.getEmpruntsUtilisateur);
router.get('/:id', BibliothequeController.getEmpruntById);

router.post('/', requireRoles('SUPER_ADMIN', 'ADMIN', 'RESPONSABLE_BIBLIOTHEQUE'), validateBody(createEmpruntSchema), BibliothequeController.createEmprunt);
router.patch('/:id/retour', requireRoles('SUPER_ADMIN', 'ADMIN', 'RESPONSABLE_BIBLIOTHEQUE'), validateBody(retourEmpruntSchema), BibliothequeController.retourEmprunt);

export default router;
