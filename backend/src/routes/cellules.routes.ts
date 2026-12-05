import { Router } from 'express';
import { CelluleController } from '../controllers/cellule.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/role.middleware';
import { validateBody } from '../middlewares/validation.middleware';
import {
  createCelluleSchema,
  updateCelluleSchema,
  updateCelluleStatutSchema,
  affecterMembreCelluleSchema,
  nommerResponsableCelluleSchema
} from '../validators/cellule.validator';

const router = Router();

// Liste et détails accessibles
router.get('/', CelluleController.list);
router.get('/:id', CelluleController.getById);

// Routes protégées
router.use(authenticate);

router.post('/', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT'), validateBody(createCelluleSchema), CelluleController.create);
router.put('/:id', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'RESPONSABLE_CELLULE'), validateBody(updateCelluleSchema), CelluleController.update);
router.patch('/:id/statut', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT'), validateBody(updateCelluleStatutSchema), CelluleController.updateStatut);

router.get('/:id/membres', CelluleController.getMembres);
router.post('/:id/membres', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'RESPONSABLE_CELLULE'), validateBody(affecterMembreCelluleSchema), CelluleController.affecterMembre);
router.patch('/:id/membres/:membreId', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'RESPONSABLE_CELLULE'), CelluleController.updateAffectation);
router.delete('/:id/membres/:membreId', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'RESPONSABLE_CELLULE'), CelluleController.terminerAffectation);

router.get('/:id/responsables', CelluleController.getResponsables);
router.post('/:id/responsables', requireRoles('SUPER_ADMIN', 'ADMIN', 'PRESIDENT'), validateBody(nommerResponsableCelluleSchema), CelluleController.nommerResponsable);

export default router;
