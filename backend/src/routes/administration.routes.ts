import { Router, Request, Response, NextFunction } from 'express';
import { AdministrationController } from '../controllers/administration.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/role.middleware';
import { validateBody } from '../middlewares/validation.middleware';
import { pool } from '../config/database';
import { RowDataPacket } from 'mysql2';
import {
  createCompteSchema,
  createRoleSchema,
  updateRoleSchema,
  affecterPermissionsSchema
} from '../validators/administration.validator';

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Administration
 *   description: Gestion des comptes applicatifs, rôles, permissions et journaux d audit (réservé SUPER_ADMIN et ADMIN)
 */

// Amorçage : tant qu'aucun compte SUPER_ADMIN/ADMIN n'existe, la création du
// premier administrateur est autorisée sans jeton — le rôle est alors forcé à
// SUPER_ADMIN. Dès qu'un administrateur existe, l'authentification redevient obligatoire.
async function bootstrapOrAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS total
       FROM compte_role cr
       INNER JOIN role_systeme r ON r.id_role = cr.id_role
       WHERE r.code IN ('SUPER_ADMIN', 'ADMIN')`
    );
    if (rows[0].total === 0) {
      req.body.roles = ['SUPER_ADMIN'];
      return next();
    }
  } catch (err) {
    return next(err);
  }
  authenticate(req, res, () =>
    requireRoles('SUPER_ADMIN', 'ADMIN')(req, res, next)
  );
}

/**
 * @swagger
 * /administration/utilisateurs:
 *   get:
 *     summary: Lister les comptes applicatifs
 *     description: Retourne la liste paginée des comptes de connexion avec leurs rôles.
 *     tags: [Administration]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20, maximum: 100 }
 *     responses:
 *       200:
 *         description: Liste paginée des comptes
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: 'boolean', example: true }
 *                 message: { type: 'string' }
 *                 data:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/CompteAdmin' }
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     page: { type: 'integer' }
 *                     limit: { type: 'integer' }
 *                     total: { type: 'integer' }
 *                     totalPages: { type: 'integer' }
 *       401: { description: Non authentifié, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       403: { description: Rôle insuffisant, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *   post:
 *     summary: Créer un compte applicatif
 *     description: >
 *       Crée un utilisateur, son profil, son compte de connexion et lui affecte des rôles.
 *       Si le rôle MEMBRE est choisi, une fiche membre avec matricule auto-généré (ARAS-AAAA-XXXX)
 *       est créée ; si SYMPATHISANT est choisi, une fiche sympathisant est créée.
 *       MEMBRE et SYMPATHISANT sont mutuellement exclusifs. Les codes de rôles inconnus
 *       sont rejetés avec une erreur 400.
 *
 *       Amorçage : si aucun compte SUPER_ADMIN ou ADMIN n existe encore dans le
 *       système, cet appel est autorisé SANS jeton et le compte créé reçoit
 *       automatiquement le rôle SUPER_ADMIN (le champ roles du body est ignoré).
 *     tags: [Administration]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [nom, prenom, email, mot_de_passe]
 *             properties:
 *               nom: { type: string, example: Mbarga }
 *               prenom: { type: string, example: Alain }
 *               email: { type: string, format: email, example: alain.mbarga@aras.org }
 *               mot_de_passe: { type: string, format: password, minLength: 8, example: MotDePasse123 }
 *               roles:
 *                 type: array
 *                 description: Codes des rôles à affecter (doivent exister dans role_systeme)
 *                 items:
 *                   type: 'string'
 *                   enum: [SUPER_ADMIN, ADMIN, PRESIDENT, SECRETAIRE, TRESORIER, RESPONSABLE_CELLULE, RESPONSABLE_BIBLIOTHEQUE, MEMBRE, SYMPATHISANT]
 *                 example: ['MEMBRE', 'SECRETAIRE']
 *     responses:
 *       201:
 *         description: Compte créé
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: 'boolean', example: true }
 *                 message: { type: 'string', example: 'Compte créé avec succès.' }
 *                 data:
 *                   type: object
 *                   properties:
 *                     id_compte_auth: { type: 'integer' }
 *                     id_utilisateur: { type: 'integer' }
 *                     email: { type: 'string' }
 *                     roles: { type: 'array', items: { type: 'string' } }
 *                     matricule: { type: 'string', nullable: true, example: 'ARAS-2026-0001', description: 'Présent uniquement si le rôle MEMBRE a été affecté' }
 *       400: { description: Données invalides, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       401: { description: Non authentifié, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       403: { description: Rôle insuffisant, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       409: { description: Email déjà utilisé, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 */
// Création de compte : bootstrap (sans jeton si base vide) ou admin authentifié
router.post('/utilisateurs', bootstrapOrAdmin, validateBody(createCompteSchema), AdministrationController.createCompte);

// Toutes les autres routes d'administration exigent SUPER_ADMIN ou ADMIN
router.use(authenticate);
router.use(requireRoles('SUPER_ADMIN', 'ADMIN'));

router.get('/utilisateurs', AdministrationController.listUtilisateurs);

/**
 * @swagger
 * /administration/utilisateurs/{id}/activer:
 *   patch:
 *     summary: Activer un compte
 *     tags: [Administration]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *         description: ID du compte d authentification (id_compte_auth)
 *     responses:
 *       200: { description: Compte activé }
 *       401: { description: Non authentifié, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       403: { description: Rôle insuffisant, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 */
router.patch('/utilisateurs/:id/activer', AdministrationController.activerCompte);

/**
 * @swagger
 * /administration/utilisateurs/{id}/desactiver:
 *   patch:
 *     summary: Désactiver un compte
 *     tags: [Administration]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *         description: ID du compte d authentification (id_compte_auth)
 *     responses:
 *       200: { description: Compte désactivé }
 *       401: { description: Non authentifié, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       403: { description: Rôle insuffisant, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 */
router.patch('/utilisateurs/:id/desactiver', AdministrationController.desactiverCompte);

/**
 * @swagger
 * /administration/roles:
 *   get:
 *     summary: Lister les rôles système
 *     tags: [Administration]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des rôles
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: 'boolean', example: true }
 *                 data:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/RoleSysteme' }
 *       401: { description: Non authentifié, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       403: { description: Rôle insuffisant, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *   post:
 *     summary: Créer un rôle
 *     tags: [Administration]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [code, libelle]
 *             properties:
 *               code: { type: 'string', pattern: '^[A-Z0-9_]+$', example: MODERATEUR }
 *               libelle: { type: 'string', example: Modérateur }
 *               description: { type: 'string' }
 *     responses:
 *       201:
 *         description: Rôle créé
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: 'boolean', example: true }
 *                 data: { $ref: '#/components/schemas/RoleSysteme' }
 *       400: { description: Données invalides, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       401: { description: Non authentifié, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       403: { description: Rôle insuffisant, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       409: { description: Code de rôle déjà utilisé, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 */
router.get('/roles', AdministrationController.listRoles);
router.post('/roles', validateBody(createRoleSchema), AdministrationController.createRole);

/**
 * @swagger
 * /administration/roles/{id}:
 *   put:
 *     summary: Modifier un rôle
 *     description: Met à jour le libellé et/ou la description (le code n est pas modifiable).
 *     tags: [Administration]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *         description: ID du rôle (id_role)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               libelle: { type: 'string' }
 *               description: { type: 'string', nullable: true }
 *     responses:
 *       200: { description: Rôle mis à jour }
 *       400: { description: Données invalides, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       401: { description: Non authentifié, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       403: { description: Rôle insuffisant, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 */
router.put('/roles/:id', validateBody(updateRoleSchema), AdministrationController.updateRole);

/**
 * @swagger
 * /administration/permissions:
 *   get:
 *     summary: Lister toutes les permissions
 *     description: Permissions triées par module puis par code.
 *     tags: [Administration]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Liste des permissions
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: 'boolean', example: true }
 *                 data:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Permission' }
 *       401: { description: Non authentifié, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       403: { description: Rôle insuffisant, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 */
router.get('/permissions', AdministrationController.listPermissions);

/**
 * @swagger
 * /administration/roles/{id}/permissions:
 *   get:
 *     summary: Permissions d un rôle
 *     description: Retourne la liste des id_permission affectés au rôle.
 *     tags: [Administration]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *         description: ID du rôle (id_role)
 *     responses:
 *       200:
 *         description: IDs des permissions du rôle
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: 'boolean', example: true }
 *                 data:
 *                   type: array
 *                   items: { type: 'integer' }
 *                   example: [1, 4, 7]
 *       401: { description: Non authentifié, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       403: { description: Rôle insuffisant, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *   put:
 *     summary: Affecter les permissions d un rôle
 *     description: Remplace l ensemble des permissions du rôle par la liste fournie.
 *     tags: [Administration]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *         description: ID du rôle (id_role)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [permissions]
 *             properties:
 *               permissions:
 *                 type: array
 *                 items: { type: 'integer' }
 *                 description: Liste des id_permission
 *                 example: [1, 4, 7]
 *     responses:
 *       200: { description: Permissions affectées }
 *       400: { description: Données invalides, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       401: { description: Non authentifié, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       403: { description: Rôle insuffisant, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 */
router.get('/roles/:id/permissions', AdministrationController.getRolePermissions);
router.put('/roles/:id/permissions', validateBody(affecterPermissionsSchema), AdministrationController.affecterPermissions);

/**
 * @swagger
 * /administration/journaux:
 *   get:
 *     summary: Consulter les journaux d audit
 *     description: Liste paginée des actions sensibles (connexions, créations de comptes, modifications de rôles...).
 *     tags: [Administration]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20, maximum: 100 }
 *     responses:
 *       200:
 *         description: Liste paginée des entrées d audit
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: 'boolean', example: true }
 *                 data:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/JournalAudit' }
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     page: { type: 'integer' }
 *                     limit: { type: 'integer' }
 *                     total: { type: 'integer' }
 *                     totalPages: { type: 'integer' }
 *       401: { description: Non authentifié, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 *       403: { description: Rôle insuffisant, content: { application/json: { schema: { $ref: '#/components/schemas/Error' } } } }
 */
router.get('/journaux', AdministrationController.listJournaux);

export default router;
