import { Router } from 'express';
import { BibliothequeController } from '../controllers/bibliotheque.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/role.middleware';
import { validateBody } from '../middlewares/validation.middleware';
import { createDocumentSchema } from '../validators/bibliotheque.validator';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Bibliotheque
 *   description: Catalogue documentaire et livres (consultation publique)
 */

/**
 * @swagger
 * /documents:
 *   get:
 *     summary: Catalogue des documents
 *     tags: [Bibliotheque]
 *     parameters:
 *       - in: query
 *         name: publicOnly
 *         schema: { type: string, enum: ['1', 'true'] }
 *         description: Ne retourner que les documents publiés (date_publication et fichier renseignés) — utilisé par l espace sympathisant
 *       - in: query
 *         name: type_document
 *         schema: { type: string }
 *       - in: query
 *         name: id_bibliotheque
 *         schema: { type: integer }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: Documents récupérés (paginés)
 */
router.get('/', BibliothequeController.listDocuments);

/**
 * @swagger
 * /documents/recherche:
 *   get:
 *     summary: Recherche plein texte dans le catalogue
 *     tags: [Bibliotheque]
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Résultats de recherche
 */
router.get('/recherche', BibliothequeController.search);

/**
 * @swagger
 * /documents/livres:
 *   get:
 *     summary: Catalogue des livres de la bibliothèque
 *     description: Inclut le nombre d exemplaires disponibles par ouvrage.
 *     tags: [Bibliotheque]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20 }
 *     responses:
 *       200:
 *         description: Livres récupérés (paginés)
 */
router.get('/livres', BibliothequeController.listLivres);

/**
 * @swagger
 * /documents/{id}:
 *   get:
 *     summary: Détail d un document
 *     tags: [Bibliotheque]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Document récupéré
 *       404:
 *         description: Document introuvable
 */
router.get('/:id', BibliothequeController.getDocumentById);

router.use(authenticate);

router.post('/', requireRoles('SUPER_ADMIN', 'ADMIN', 'SECRETAIRE', 'RESPONSABLE_BIBLIOTHEQUE'), validateBody(createDocumentSchema), BibliothequeController.createDocument);
router.put('/:id', requireRoles('SUPER_ADMIN', 'ADMIN', 'SECRETAIRE', 'RESPONSABLE_BIBLIOTHEQUE'), BibliothequeController.updateDocument);
router.delete('/:id', requireRoles('SUPER_ADMIN', 'ADMIN'), BibliothequeController.deleteDocument);

export default router;
