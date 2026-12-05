import { Router } from 'express';
import { ActiviteController } from '../controllers/activite.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/role.middleware';
import { validateBody } from '../middlewares/validation.middleware';
import {
  createActiviteSchema,
  updateActiviteSchema,
  updateActiviteStatutSchema,
  budgetActiviteSchema
} from '../validators/activite.validator';
import { uploadActivitePhoto } from '../middlewares/upload.middleware';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Activites
 *   description: Consultation des activités et gestion des inscriptions
 */

/**
 * @swagger
 * /activites/public:
 *   get:
 *     summary: Liste des activités visibles publiquement
 *     tags: [Activites]
 *     responses:
 *       200:
 *         description: Activités publiques récupérées
 */
router.get('/public', ActiviteController.listPublic);

/**
 * @swagger
 * /activites/a-venir:
 *   get:
 *     summary: Prochaines activités de l association
 *     tags: [Activites]
 *     responses:
 *       200:
 *         description: Activités à venir récupérées
 */
router.get('/a-venir', ActiviteController.listAVenir);
router.get('/terminees', ActiviteController.listTerminees);

/**
 * @swagger
 * /activites/mes-inscriptions:
 *   get:
 *     summary: Mes inscriptions aux activités
 *     description: Retourne les activités auxquelles le compte connecté est inscrit, avec le statut de participation.
 *     tags: [Activites]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Inscriptions du compte connecté
 *       401:
 *         description: Non authentifié
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.get('/mes-inscriptions', authenticate, ActiviteController.mesInscriptions);
/**
 * @swagger
 * /activites:
 *   get:
 *     summary: Liste des activités (avec filtres)
 *     tags: [Activites]
 *     parameters:
 *       - in: query
 *         name: statut
 *         schema: { type: string, enum: [BROUILLON, PLANIFIEE, EN_COURS, TERMINEE, ANNULEE] }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: Activités récupérées
 */
router.get('/', ActiviteController.list);

/**
 * @swagger
 * /activites/{id}:
 *   get:
 *     summary: Détail d une activité
 *     tags: [Activites]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Activité récupérée
 *       404:
 *         description: Activité introuvable
 */
router.get('/:id', ActiviteController.getById);

/**
 * @swagger
 * /activites/{id}/images:
 *   get:
 *     summary: Photos d une activité (galerie)
 *     tags: [Activites]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Images récupérées
 */
router.get('/:id/images', ActiviteController.getImages);

// Routes protégées
router.use(authenticate);

router.post('/', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE'), validateBody(createActiviteSchema), ActiviteController.create);
router.put('/:id', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE'), validateBody(updateActiviteSchema), ActiviteController.update);
router.patch('/:id/statut', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT'), validateBody(updateActiviteStatutSchema), ActiviteController.updateStatut);
router.delete('/:id', requireRoles('SUPER_ADMIN', 'ADMIN'), ActiviteController.delete);

// Images
router.post('/:id/images', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE'), uploadActivitePhoto.single('image'), ActiviteController.addImage);
router.delete('/:id/images/:imageId', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE'), ActiviteController.deleteImage);

// Participants
// La liste nominative des participants est reservee au staff et aux responsables de cellule
router.get('/:id/participants', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE', 'RESPONSABLE_CELLULE'), ActiviteController.getParticipants);
// L'inscription et la desinscription sont controlees dans le controller (soi-meme ou staff)
/**
 * @swagger
 * /activites/{id}/inscriptions:
 *   post:
 *     summary: S inscrire à une activité
 *     description: Inscrit le compte connecté (ou un utilisateur pour le staff). Activités fermées si statut TERMINEE/ANNULEE.
 *     tags: [Activites]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               statut_participation: { type: string, example: INSCRIT }
 *     responses:
 *       201:
 *         description: Inscription enregistrée
 *       400:
 *         description: Activité fermée aux inscriptions ou déjà inscrit
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       401:
 *         description: Non authentifié
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.post('/:id/inscriptions', ActiviteController.addParticipant);

/**
 * @swagger
 * /activites/{id}/inscriptions/{userId}:
 *   delete:
 *     summary: Annuler une inscription à une activité
 *     description: Réservé au titulaire de l inscription ou au staff. Refusé si l activité est terminée, annulée ou déjà commencée (sauf staff).
 *     tags: [Activites]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *       - in: path
 *         name: userId
 *         required: true
 *         schema: { type: integer }
 *         description: ID de l utilisateur (doit être le compte connecté, sauf staff)
 *     responses:
 *       200:
 *         description: Inscription annulée
 *       403:
 *         description: Non autorisé à annuler cette inscription
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.delete('/:id/inscriptions/:userId', ActiviteController.removeParticipant);
router.patch('/:id/participants/:userId/presence', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE'), ActiviteController.updatePresence);

// Budget & Finances
router.get('/:id/budget', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE', 'TRESORIER'), ActiviteController.getBudget);
router.put('/:id/budget', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'TRESORIER'), validateBody(budgetActiviteSchema), ActiviteController.setBudget);
router.get('/:id/finances', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'TRESORIER'), ActiviteController.getFinances);
router.get('/:id/rapport', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE', 'TRESORIER'), ActiviteController.getRapport);

export default router;
