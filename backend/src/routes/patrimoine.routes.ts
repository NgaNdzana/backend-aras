import { Router } from 'express';
import { PatrimoineController } from '../controllers/patrimoine.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/role.middleware';
import { validateBody } from '../middlewares/validation.middleware';
import {
  createEquipementSchema,
  updateEquipementSchema,
  createMobilierSchema,
  updateMobilierSchema,
  createAffectationBienSchema
} from '../validators/patrimoine.validator';

const router = Router();

router.use(authenticate);

// Equipements
router.get('/equipements', PatrimoineController.listEquipements);
router.post('/equipements', requireRoles('SUPER_ADMIN', 'ADMIN', 'TRESORIER'), validateBody(createEquipementSchema), PatrimoineController.createEquipement);
router.get('/equipements/:id', PatrimoineController.getEquipementById);
router.put('/equipements/:id', requireRoles('SUPER_ADMIN', 'ADMIN', 'TRESORIER'), validateBody(updateEquipementSchema), PatrimoineController.updateEquipement);
router.patch('/equipements/:id/statut', requireRoles('SUPER_ADMIN', 'ADMIN'), PatrimoineController.updateEquipementStatut);

// Mobiliers
router.get('/mobiliers', PatrimoineController.listMobiliers);
router.post('/mobiliers', requireRoles('SUPER_ADMIN', 'ADMIN', 'TRESORIER'), validateBody(createMobilierSchema), PatrimoineController.createMobilier);
router.get('/mobiliers/:id', PatrimoineController.getMobilierById);
router.put('/mobiliers/:id', requireRoles('SUPER_ADMIN', 'ADMIN', 'TRESORIER'), validateBody(updateMobilierSchema), PatrimoineController.updateMobilier);
router.patch('/mobiliers/:id/statut', requireRoles('SUPER_ADMIN', 'ADMIN'), PatrimoineController.updateMobilierStatut);

// Affectations
router.get('/affectations', PatrimoineController.listAffectations);
router.post('/affectations', requireRoles('SUPER_ADMIN', 'ADMIN'), validateBody(createAffectationBienSchema), PatrimoineController.createAffectation);
router.patch('/affectations/:id', requireRoles('SUPER_ADMIN', 'ADMIN'), PatrimoineController.updateAffectation);

// Inventaire
router.get('/inventaire', PatrimoineController.getInventaire);

export default router;
