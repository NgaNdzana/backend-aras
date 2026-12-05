import { Router } from 'express';
import { BibliothequeController } from '../controllers/bibliotheque.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/role.middleware';
import { validateBody } from '../middlewares/validation.middleware';
import {
  createBibliothequeSchema,
  updateBibliothequeSchema,
  setHoraireSchema
} from '../validators/bibliotheque.validator';

const router = Router();

router.get('/', BibliothequeController.list);
router.get('/:id', BibliothequeController.getById);
router.get('/:id/horaires', BibliothequeController.getHoraires);
router.get('/:id/responsables', BibliothequeController.getResponsables);

router.use(authenticate);

router.post('/', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'RESPONSABLE_BIBLIOTHEQUE'), validateBody(createBibliothequeSchema), BibliothequeController.create);
router.put('/:id', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'RESPONSABLE_BIBLIOTHEQUE'), validateBody(updateBibliothequeSchema), BibliothequeController.update);
router.put('/:id/horaires', requireRoles('SUPER_ADMIN', 'ADMIN', 'RESPONSABLE_BIBLIOTHEQUE'), validateBody(setHoraireSchema), BibliothequeController.setHoraire);
router.post('/:id/responsables', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT'), BibliothequeController.nommerResponsable);

export default router;
