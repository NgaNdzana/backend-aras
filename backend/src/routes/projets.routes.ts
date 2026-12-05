import { Router } from 'express';
import { ProjetController } from '../controllers/projet.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/role.middleware';
import { validateBody } from '../middlewares/validation.middleware';
import {
  createProjetSchema,
  updateProjetSchema,
  updateProjetStatutSchema,
  addParticipantProjetSchema,
  budgetProjetSchema
} from '../validators/projet.validator';
import { uploadProjetPhoto } from '../middlewares/upload.middleware';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Projets
 *   description: Consultation des projets de l association
 */

/**
 * @swagger
 * /projets:
 *   get:
 *     summary: Liste des projets
 *     tags: [Projets]
 *     parameters:
 *       - in: query
 *         name: statut
 *         schema: { type: string, enum: [BROUILLON, PLANIFIE, EN_COURS, SUSPENDU, TERMINE, ANNULE] }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: Projets récupérés
 */
router.get('/', ProjetController.list);

/**
 * @swagger
 * /projets/{id}:
 *   get:
 *     summary: Détail d un projet
 *     tags: [Projets]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Projet récupéré
 *       404:
 *         description: Projet introuvable
 */
router.get('/:id', ProjetController.getById);

router.use(authenticate);

router.post('/', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE'), validateBody(createProjetSchema), ProjetController.create);
router.put('/:id', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE'), validateBody(updateProjetSchema), ProjetController.update);
router.patch('/:id/statut', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT'), validateBody(updateProjetStatutSchema), ProjetController.updateStatut);
router.delete('/:id', requireRoles('SUPER_ADMIN', 'ADMIN'), ProjetController.delete);

// Images
router.post('/:id/images', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE'), uploadProjetPhoto.single('image'), ProjetController.addImage);

// Participants
router.get('/:id/participants', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE'), ProjetController.getParticipants);
router.post('/:id/participants', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE'), validateBody(addParticipantProjetSchema), ProjetController.addParticipant);
router.patch('/:id/participants/:userId', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE'), ProjetController.updateParticipant);
router.delete('/:id/participants/:userId', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE'), ProjetController.removeParticipant);

// Budget & Finances
router.get('/:id/budget', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE', 'TRESORIER'), ProjetController.getBudget);
router.put('/:id/budget', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'TRESORIER'), validateBody(budgetProjetSchema), ProjetController.setBudget);
router.get('/:id/finances', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'TRESORIER'), ProjetController.getFinances);
router.get('/:id/rapport', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE', 'TRESORIER'), ProjetController.getRapport);

export default router;
