import { Router } from 'express';
import { ActiviteController } from '../controllers/activite.controller';
import { ProjetController } from '../controllers/projet.controller';
import { authenticate } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticate);

/**
 * @swagger
 * tags:
 *   name: Participations
 *   description: Inscription du compte connecté aux activités et projets
 */

/**
 * @swagger
 * /participations/activites/{id}:
 *   post:
 *     summary: S inscrire à une activité (alias de POST /activites/{id}/inscriptions)
 *     tags: [Participations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       201:
 *         description: Inscription enregistrée
 *       400:
 *         description: Activité fermée ou déjà inscrit
 */
router.post('/activites/:id', ActiviteController.addParticipant);

/**
 * @swagger
 * /participations/activites/{id}/{userId}:
 *   delete:
 *     summary: Se désinscrire d une activité
 *     description: userId doit correspondre au compte connecté, sauf staff.
 *     tags: [Participations]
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
 *     responses:
 *       200:
 *         description: Désinscription effectuée
 *       403:
 *         description: Non autorisé
 */
router.delete('/activites/:id/:userId', ActiviteController.removeParticipant);

/**
 * @swagger
 * /participations/projets/{id}:
 *   post:
 *     summary: Rejoindre un projet
 *     description: Inscrit le compte connecté comme participant au projet (role fixé à « Bénévole » pour les non-staff).
 *     tags: [Participations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       201:
 *         description: Participation enregistrée
 *       400:
 *         description: Projet non ouvert à la participation ou déjà participant
 */
router.post('/projets/:id', ProjetController.addParticipant);

/**
 * @swagger
 * /participations/projets/{id}/{userId}:
 *   delete:
 *     summary: Se retirer d un projet
 *     description: userId doit correspondre au compte connecté, sauf staff.
 *     tags: [Participations]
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
 *     responses:
 *       200:
 *         description: Retrait effectué
 *       403:
 *         description: Non autorisé
 */
router.delete('/projets/:id/:userId', ProjetController.removeParticipant);

export default router;
