import { Router } from 'express';
import { CandidatureController } from '../controllers/candidature.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { requireRoles } from '../middlewares/role.middleware';
import { validateBody, validateQuery } from '../middlewares/validation.middleware';
import {
  listCandidaturesQuerySchema,
  updateCandidatureStatutSchema,
  verifyPieceSchema,
  verifyPaiementSchema,
  updateParametresAdhesionSchema
} from '../validators/candidature.validator';

const router = Router();

router.use(authenticate);

const LECTURE = ['SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE', 'TRESORIER'] as const;
const GESTION_DOSSIER = ['SUPER_ADMIN', 'ADMIN', 'PRESIDENT', 'SECRETAIRE'] as const;
const DECISION = ['SUPER_ADMIN', 'ADMIN', 'PRESIDENT'] as const;
const GESTION_PAIEMENT = ['SUPER_ADMIN', 'ADMIN', 'TRESORIER'] as const;

// ------------------------------------------------------------
// GESTION DES CANDIDATURES (/api/v1/admin/candidatures)
// ------------------------------------------------------------
router.get(
  '/candidatures',
  requireRoles(...LECTURE),
  validateQuery(listCandidaturesQuerySchema),
  CandidatureController.list
);
router.get('/candidatures/:id', requireRoles(...LECTURE), CandidatureController.getDossier);
router.patch(
  '/candidatures/:id/statut',
  requireRoles(...DECISION),
  validateBody(updateCandidatureStatutSchema),
  CandidatureController.changerStatut
);
router.patch(
  '/candidatures/:id/pieces/:pieceId',
  requireRoles(...GESTION_DOSSIER),
  validateBody(verifyPieceSchema),
  CandidatureController.verifierPiece
);
router.patch(
  '/candidatures/:id/paiements/:paiementId',
  requireRoles(...GESTION_PAIEMENT),
  validateBody(verifyPaiementSchema),
  CandidatureController.verifierPaiement
);

// Consultation sécurisée des documents
router.get(
  '/candidatures/:id/pieces/:pieceId/download',
  requireRoles(...LECTURE),
  CandidatureController.downloadPiece
);
router.get(
  '/candidatures/:id/paiements/:paiementId/justificatif',
  requireRoles(...GESTION_PAIEMENT),
  CandidatureController.downloadJustificatif
);

// ------------------------------------------------------------
// PARAMETRES D'ADHESION (/api/v1/admin/adhesion/parametres)
// ------------------------------------------------------------
router.get('/adhesion/parametres', requireRoles(...LECTURE), CandidatureController.getParametres);
router.put(
  '/adhesion/parametres',
  requireRoles('SUPER_ADMIN', 'ADMIN', 'TRESORIER'),
  validateBody(updateParametresAdhesionSchema),
  CandidatureController.updateParametres
);

export default router;
