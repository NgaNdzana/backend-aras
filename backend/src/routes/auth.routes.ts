import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { validateBody } from '../middlewares/validation.middleware';
import { authenticate } from '../middlewares/auth.middleware';
import { authLimiter } from '../config/security';
import {
  loginSchema,
  registerSchema,
  refreshTokenSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema
} from '../validators/auth.validator';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Authentification
 *   description: Gestion des comptes et de l authentification (JWT)
 */

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Créer un compte sympathisant
 *     tags: [Authentification]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [nom, prenom, email, mot_de_passe]
 *             properties:
 *               nom: { type: string, example: Dupont }
 *               prenom: { type: string, example: Jean }
 *               email: { type: string, format: email, example: jean.dupont@example.com }
 *               mot_de_passe: { type: string, format: password, minLength: 8, example: MotDePasse123 }
 *               telephone: { type: string, example: '+237600000000' }
 *     responses:
 *       201:
 *         description: Compte créé avec succès
 *       400:
 *         description: Données invalides
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       409:
 *         description: Email déjà utilisé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.post('/register', authLimiter, validateBody(registerSchema), AuthController.register);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Connexion
 *     description: Retourne un accessToken (à copier dans Authorize) et dépose le refreshToken en cookie HttpOnly.
 *     tags: [Authentification]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, mot_de_passe]
 *             properties:
 *               email: { type: string, format: email, example: jean.dupont@example.com }
 *               mot_de_passe: { type: string, format: password, example: MotDePasse123 }
 *     responses:
 *       200:
 *         description: Connexion réussie
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/LoginResponse' }
 *       401:
 *         description: Identifiants invalides
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.post('/login', authLimiter, validateBody(loginSchema), AuthController.login);

/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     summary: Rafraîchir l access token
 *     description: Utilise le cookie HttpOnly refreshToken, ou le champ refreshToken du body.
 *     tags: [Authentification]
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               refreshToken: { type: string }
 *     responses:
 *       200:
 *         description: Nouveau jeton d accès
 *       401:
 *         description: Jeton manquant, expiré ou invalide
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.post('/refresh', validateBody(refreshTokenSchema), AuthController.refreshToken);

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: Déconnexion
 *     description: Supprime le cookie refreshToken.
 *     tags: [Authentification]
 *     responses:
 *       200:
 *         description: Déconnexion réussie
 */
router.post('/logout', AuthController.logout);

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Profil de l utilisateur connecté
 *     tags: [Authentification]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Informations utilisateur
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: 'boolean', example: true }
 *                 message: { type: 'string' }
 *                 data: { $ref: '#/components/schemas/Utilisateur' }
 *       401:
 *         description: Jeton manquant ou invalide
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.get('/me', authenticate, AuthController.me);

/**
 * @swagger
 * /auth/forgot-password:
 *   post:
 *     summary: Demander une réinitialisation de mot de passe
 *     tags: [Authentification]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email: { type: string, format: email }
 *     responses:
 *       200:
 *         description: Instructions générées si l email est valide
 */
router.post('/forgot-password', authLimiter, validateBody(forgotPasswordSchema), AuthController.forgotPassword);

/**
 * @swagger
 * /auth/reset-password:
 *   post:
 *     summary: Réinitialiser le mot de passe
 *     tags: [Authentification]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [token, nouveau_mot_de_passe]
 *             properties:
 *               token: { type: string }
 *               nouveau_mot_de_passe: { type: string, format: password, minLength: 8 }
 *     responses:
 *       200:
 *         description: Mot de passe réinitialisé
 *       400:
 *         description: Jeton invalide ou expiré
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.post('/reset-password', authLimiter, validateBody(resetPasswordSchema), AuthController.resetPassword);

/**
 * @swagger
 * /auth/change-password:
 *   patch:
 *     summary: Changer son mot de passe
 *     tags: [Authentification]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [ancien_mot_de_passe, nouveau_mot_de_passe]
 *             properties:
 *               ancien_mot_de_passe: { type: string, format: password }
 *               nouveau_mot_de_passe: { type: string, format: password, minLength: 8 }
 *     responses:
 *       200:
 *         description: Mot de passe modifié
 *       401:
 *         description: Non authentifié ou ancien mot de passe incorrect
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.patch('/change-password', authenticate, validateBody(changePasswordSchema), AuthController.changePassword);

export default router;
