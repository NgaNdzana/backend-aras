import { z } from 'zod';

export const MODES_PAIEMENT = ['UBA', 'ORANGE_MONEY', 'MTN_MOMO', 'ESPECES'] as const;
export const TYPES_PIECE = ['DEMANDE_MOTIVEE', 'PHOTO_1', 'PHOTO_2', 'CNI_PASSEPORT', 'CV'] as const;
export const STATUTS_CANDIDATURE = ['BROUILLON', 'SOUMISE', 'EN_EXAMEN', 'A_COMPLETER', 'ACCEPTEE', 'REJETEE'] as const;
export const STATUTS_VERIFICATION_PIECE = ['A_VERIFIER', 'CONFORME', 'NON_CONFORME'] as const;
export const STATUTS_PAIEMENT = ['EN_ATTENTE', 'CONFIRME', 'REJETE'] as const;

export const createCandidatureSchema = z.object({
  nom: z.string().min(2, 'Le nom doit comporter au moins 2 caractères').max(100),
  prenom: z.string().min(2, 'Le prénom doit comporter au moins 2 caractères').max(150),
  date_naissance: z.string().optional().nullable(),
  sexe: z.enum(['FEMININ', 'MASCULIN', 'AUTRE', 'NON_RENSEIGNE']).optional().nullable(),
  email: z.string().email('Email invalide').max(254),
  telephone: z.string().min(8, 'Numéro de téléphone invalide').max(30),
  adresse: z.string().max(255).optional().nullable(),
  profession: z.string().max(150).optional().nullable(),
  motivation: z.string().min(20, 'La motivation doit comporter au moins 20 caractères')
});

export const uploadPieceSchema = z.object({
  type_piece: z.enum(TYPES_PIECE)
});

export const createPaiementSchema = z.object({
  mode_paiement: z.enum(MODES_PAIEMENT),
  reference_transaction: z.string().max(150).optional().nullable(),
  nom_deposant: z.string().max(150).optional().nullable()
});

export const listCandidaturesQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  search: z.string().optional(),
  statut: z.enum(STATUTS_CANDIDATURE).optional(),
  mode_paiement: z.enum(MODES_PAIEMENT).optional(),
  date_debut: z.string().optional(),
  date_fin: z.string().optional()
});

export const updateCandidatureStatutSchema = z.object({
  statut: z.enum(['EN_EXAMEN', 'A_COMPLETER', 'ACCEPTEE', 'REJETEE']),
  motif_rejet: z.string().optional().nullable(),
  commentaire_interne: z.string().optional().nullable()
});

export const verifyPieceSchema = z.object({
  statut_verification: z.enum(['CONFORME', 'NON_CONFORME']),
  commentaire_verification: z.string().max(500).optional().nullable()
});

export const verifyPaiementSchema = z.object({
  statut: z.enum(['CONFIRME', 'REJETE']),
  commentaire_verification: z.string().max(500).optional().nullable()
});

export const updateParametresAdhesionSchema = z.object({
  frais_adhesion: z.coerce.number().positive('Les frais doivent être positifs').optional(),
  devise: z.string().length(3).optional(),
  compte_uba_libelle: z.string().max(150).optional().nullable(),
  compte_uba_numero: z.string().max(100).optional().nullable(),
  orange_money_numero: z.string().max(30).optional().nullable(),
  mtn_momo_numero: z.string().max(30).optional().nullable(),
  adresse_siege: z.string().max(255).optional().nullable(),
  candidature_active: z.boolean().optional()
});
