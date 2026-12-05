import { Router } from 'express';
import { FinanceController } from '../controllers/finance.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/role.middleware';
import { validateBody } from '../middlewares/validation.middleware';
import {
  createCompteSchema,
  updateCompteSchema,
  createCategorieSchema,
  createOperationSchema
} from '../validators/finance.validator';

const router = Router();

router.use(authenticate);

// Comptes
router.get('/comptes', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'TRESORIER'), FinanceController.listComptes);
router.post('/comptes', requireRoles('SUPER_ADMIN', 'ADMIN', 'TRESORIER'), validateBody(createCompteSchema), FinanceController.createCompte);
router.get('/comptes/:id', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'TRESORIER'), FinanceController.getCompteById);
router.put('/comptes/:id', requireRoles('SUPER_ADMIN', 'ADMIN', 'TRESORIER'), validateBody(updateCompteSchema), FinanceController.updateCompte);
router.get('/comptes/:id/solde', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'TRESORIER'), FinanceController.getSoldeCompte);

// Catégories
router.get('/categories', FinanceController.listCategories);
router.post('/categories', requireRoles('SUPER_ADMIN', 'ADMIN', 'TRESORIER'), validateBody(createCategorieSchema), FinanceController.createCategorie);
router.put('/categories/:id', requireRoles('SUPER_ADMIN', 'ADMIN', 'TRESORIER'), FinanceController.updateCategorie);

// Opérations
router.get('/operations', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'TRESORIER'), FinanceController.listOperations);
router.get('/operations/:id', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'TRESORIER'), FinanceController.getOperationById);
router.post('/operations', requireRoles('SUPER_ADMIN', 'ADMIN', 'TRESORIER'), validateBody(createOperationSchema), FinanceController.createOperation);
router.patch('/operations/:id/valider', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'TRESORIER'), FinanceController.validerOperation);
router.post('/operations/:id/annuler', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'TRESORIER'), FinanceController.annulerOperation);

// Rapports
router.get('/rapports', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'TRESORIER'), FinanceController.getRapports);
router.get('/rapports/recettes-depenses', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'TRESORIER'), FinanceController.getSyntheseRecettesDepenses);
router.get('/rapports/tresorerie', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'TRESORIER'), FinanceController.getEtatTresorerie);

export default router;
