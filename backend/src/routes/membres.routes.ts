import { Router } from 'express';
import { MembreController } from '../controllers/membre.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/role.middleware';
import { validateBody } from '../middlewares/validation.middleware';
import { createMembreSchema, updateMembreSchema, updateMembreStatutSchema } from '../validators/membre.validator';
import { uploadMembrePhoto } from '../middlewares/upload.middleware';

const router = Router();

router.use(authenticate);

router.get('/', MembreController.list);
router.get('/me', MembreController.getMe);
router.get('/:id', MembreController.getById);
router.post('/', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE'), validateBody(createMembreSchema), MembreController.create);
router.put('/:id', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE'), validateBody(updateMembreSchema), MembreController.update);
router.patch('/:id/statut', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT'), validateBody(updateMembreStatutSchema), MembreController.updateStatut);

router.get('/:id/activites', MembreController.getActivites);
router.get('/:id/projets', MembreController.getProjets);
router.get('/:id/cellules', MembreController.getCellules);
router.post('/:id/photo', uploadMembrePhoto.single('photo'), MembreController.uploadPhoto);

export default router;
