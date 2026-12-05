import { Router } from 'express';
import { ActiviteController } from '../controllers/activite.controller';
import { ProjetController } from '../controllers/projet.controller';
import { FinanceController } from '../controllers/finance.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/role.middleware';
import { validateBody } from '../middlewares/validation.middleware';
import { budgetActiviteSchema } from '../validators/activite.validator';
import { budgetProjetSchema } from '../validators/projet.validator';

const router = Router();

router.use(authenticate);

router.get('/activites/:id', ActiviteController.getBudget);
router.put('/activites/:id', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'TRESORIER'), validateBody(budgetActiviteSchema), ActiviteController.setBudget);

router.get('/projets/:id', ProjetController.getBudget);
router.put('/projets/:id', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'TRESORIER'), validateBody(budgetProjetSchema), ProjetController.setBudget);

router.get('/suivi/activites', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'TRESORIER'), FinanceController.getSuiviActivites);
router.get('/suivi/projets', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'TRESORIER'), FinanceController.getSuiviProjets);

export default router;
