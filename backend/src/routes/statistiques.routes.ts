import { Router } from 'express';
import { StatistiqueController } from '../controllers/statistique.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/role.middleware';

const router = Router();

router.use(authenticate);

router.get('/dashboard', StatistiqueController.getDashboard);
router.get('/membres', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE'), StatistiqueController.getMembres);
router.get('/activites', StatistiqueController.getActivites);
router.get('/projets', StatistiqueController.getProjets);
router.get('/finances', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'TRESORIER'), StatistiqueController.getFinances);
router.get('/bibliotheque', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE', 'RESPONSABLE_BIBLIOTHEQUE'), StatistiqueController.getBibliotheque);
router.get('/patrimoine', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'TRESORIER'), StatistiqueController.getPatrimoine);
router.get('/evolution', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE', 'TRESORIER'), StatistiqueController.getEvolution);

export default router;
