import { Router } from 'express';
import { CandidatureController } from '../controllers/candidature.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { validateBody } from '../middlewares/validation.middleware';
import { uploadCandidaturePiece } from '../middlewares/upload.middleware';
import {
  createCandidatureSchema,
  uploadPieceSchema,
  createPaiementSchema
} from '../validators/candidature.validator';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Candidatures
 *   description: Dépôt et suivi des candidatures d adhésion (le code de suivi tient lieu d autorisation)
 */

// ------------------------------------------------------------
// ROUTES PUBLIQUES (sans compte utilisateur)
// Le code de suivi aléatoire tient lieu d'autorisation.
// ------------------------------------------------------------

// Dépôt initial de la candidature (retourne le code de suivi)
/**
 * @swagger
 * /candidatures:
 *   post:
 *     summary: Déposer une candidature d adhésion
 *     description: Crée une candidature en brouillon et retourne le code de suivi à conserver.
 *     tags: [Candidatures]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [nom, prenom, email, telephone, motivation]
 *             properties:
 *               nom: { type: string, example: Dupont }
 *               prenom: { type: string, example: Jean }
 *               date_naissance: { type: string, format: date, example: '1990-05-12' }
 *               sexe: { type: string, enum: [FEMININ, MASCULIN, AUTRE, NON_RENSEIGNE] }
 *               email: { type: string, format: email, example: jean.dupont@example.com }
 *               telephone: { type: string, example: '+237600000000' }
 *               adresse: { type: string }
 *               profession: { type: string }
 *               motivation: { type: string, minLength: 20, example: 'Je souhaite rejoindre l association pour contribuer à ses projets.' }
 *     responses:
 *       201:
 *         description: Candidature créée — retourne le code de suivi
 *       400:
 *         description: Données invalides
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.post('/', validateBody(createCandidatureSchema), CandidatureController.create);

/**
 * @swagger
 * /candidatures/mes-candidatures:
 *   get:
 *     summary: Mes candidatures (compte connecté)
 *     description: Retourne les candidatures dont l email correspond à celui du compte connecté (mêmes champs publics que le suivi par code).
 *     tags: [Candidatures]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Candidatures du compte connecté
 *       401:
 *         description: Non authentifié
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.get('/mes-candidatures', authenticate, CandidatureController.mesCandidatures);

/**
 * @swagger
 * /candidatures/suivi/{code}:
 *   get:
 *     summary: Suivre une candidature par son code
 *     description: Retourne le statut, les pièces et les paiements de la candidature (données publiques uniquement).
 *     tags: [Candidatures]
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema: { type: string }
 *         description: Code de suivi reçu lors du dépôt (ex. CAND-XXXXXXXX)
 *     responses:
 *       200:
 *         description: État d avancement de la candidature
 *       404:
 *         description: Candidature introuvable
 */
router.get('/suivi/:code', CandidatureController.suivi);

/**
 * @swagger
 * /candidatures/{code}/pieces:
 *   post:
 *     summary: Déposer ou remplacer une pièce justificative
 *     tags: [Candidatures]
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [type_piece, file]
 *             properties:
 *               type_piece:
 *                 type: string
 *                 enum: [DEMANDE_MOTIVEE, PHOTO_1, PHOTO_2, CNI_PASSEPORT, CV]
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Pièce enregistrée
 *       400:
 *         description: Type de pièce ou fichier invalide
 *       404:
 *         description: Candidature introuvable
 */
router.post(
  '/:code/pieces',
  uploadCandidaturePiece.single('file'),
  validateBody(uploadPieceSchema),
  CandidatureController.uploadPiece
);

/**
 * @swagger
 * /candidatures/{code}/paiements:
 *   post:
 *     summary: Déclarer un paiement de frais d adhésion
 *     description: Enregistre une déclaration de paiement (justificatif facultatif). Non confirmé tant qu un responsable ne l a pas vérifié.
 *     tags: [Candidatures]
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [mode_paiement]
 *             properties:
 *               mode_paiement:
 *                 type: string
 *                 enum: [UBA, ORANGE_MONEY, MTN_MOMO, ESPECES]
 *               reference_transaction: { type: string }
 *               nom_deposant: { type: string }
 *               justificatif:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Paiement déclaré
 *       400:
 *         description: Données invalides
 *       404:
 *         description: Candidature introuvable
 */
router.post(
  '/:code/paiements',
  uploadCandidaturePiece.single('justificatif'),
  validateBody(createPaiementSchema),
  CandidatureController.declarerPaiement
);

/**
 * @swagger
 * /candidatures/{code}/soumettre:
 *   post:
 *     summary: Soumettre définitivement la candidature
 *     description: Passe la candidature de BROUILLON à SOUMISE si toutes les pièces requises sont présentes.
 *     tags: [Candidatures]
 *     parameters:
 *       - in: path
 *         name: code
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Candidature soumise
 *       400:
 *         description: Dossier incomplet ou déjà soumis
 *       404:
 *         description: Candidature introuvable
 */
router.post('/:code/soumettre', CandidatureController.soumettre);

export default router;
