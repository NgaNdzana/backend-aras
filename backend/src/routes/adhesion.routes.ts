import { Router } from 'express';
import { CandidatureController } from '../controllers/candidature.controller';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Adhesion
 *   description: Conditions d adhésion de l association
 */

/**
 * @swagger
 * /adhesion/parametres:
 *   get:
 *     summary: Conditions et moyens de paiement de l adhésion
 *     description: Retourne les frais, la devise, les comptes de paiement (UBA, Orange Money, MTN MoMo), l adresse du siège et si les candidatures sont ouvertes.
 *     tags: [Adhesion]
 *     responses:
 *       200:
 *         description: Paramètres d adhésion récupérés
 */
router.get('/parametres', CandidatureController.getParametres);

export default router;
