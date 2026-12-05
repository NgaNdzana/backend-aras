import { Router } from 'express';
import { ContactController } from '../controllers/contact.controller';
import { optionalAuthenticate } from '../middlewares/auth.middleware';
import { validateBody } from '../middlewares/validation.middleware';
import { contactLimiter } from '../config/security';
import { contactMessageSchema } from '../validators/contact.validator';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Contact
 *   description: Formulaire de contact de l association
 */

/**
 * @swagger
 * /contact:
 *   post:
 *     summary: Envoyer un message de contact
 *     description: Transmet le message par email aux responsables si le service SMTP est configuré. Le compte connecté est rattaché automatiquement.
 *     tags: [Contact]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [objet, categorie, message]
 *             properties:
 *               objet: { type: string, minLength: 3, maxLength: 200, example: Question sur l adhésion }
 *               categorie: { type: string, enum: [QUESTION, ACTIVITE, PROJET, ADHESION, BIBLIOTHEQUE, SUGGESTION, AUTRE] }
 *               message: { type: string, minLength: 10, maxLength: 5000, example: Bonjour, je souhaite savoir comment participer aux activités.' }
 *               email_expediteur: { type: string, format: email, description: 'Optionnel si connecté' }
 *     responses:
 *       201:
 *         description: Message transmis
 *       400:
 *         description: Données invalides
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       503:
 *         description: Service de messagerie non configuré
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.post('/', contactLimiter, optionalAuthenticate, validateBody(contactMessageSchema), ContactController.envoyer);

export default router;
