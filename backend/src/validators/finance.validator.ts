import { z } from 'zod';

export const createCompteSchema = z.object({
  libelle: z.string().min(2, 'Le libellé est requis'),
  type_compte: z.enum(['BANQUE', 'CAISSE', 'MOBILE_MONEY', 'AUTRE']),
  reference_compte: z.string().optional().nullable(),
  devise: z.string().length(3).default('XAF'),
  solde_initial: z.number().min(0).default(0),
  date_ouverture: z.string().optional().nullable(),
  statut: z.enum(['ACTIF', 'INACTIF', 'CLOTURE']).default('ACTIF')
});

export const updateCompteSchema = z.object({
  libelle: z.string().min(2).optional(),
  type_compte: z.enum(['BANQUE', 'CAISSE', 'MOBILE_MONEY', 'AUTRE']).optional(),
  reference_compte: z.string().optional().nullable(),
  statut: z.enum(['ACTIF', 'INACTIF', 'CLOTURE']).optional()
});

export const createCategorieSchema = z.object({
  libelle: z.string().min(2, 'Le libellé est requis'),
  type_categorie: z.enum(['RECETTE', 'DEPENSE', 'LES_DEUX']),
  description: z.string().optional().nullable()
});

export const createOperationSchema = z.object({
  id_compte: z.number().positive('Le compte financier est requis'),
  id_categorie: z.number().positive('La catégorie financière est requise'),
  id_activite: z.number().positive().optional().nullable(),
  id_projet: z.number().positive().optional().nullable(),
  id_equipement: z.number().positive().optional().nullable(),
  id_mobilier: z.number().positive().optional().nullable(),
  type_operation: z.enum(['RECETTE', 'DEPENSE']),
  montant: z.number().positive('Le montant doit être supérieur à zéro'),
  date_operation: z.string().min(10, 'La date de l opération est requise (YYYY-MM-DD HH:mm:ss)'),
  libelle: z.string().min(2, 'Le libellé est requis'),
  justificatif: z.string().optional().nullable(),
  reference_piece: z.string().optional().nullable(),
  statut: z.enum(['BROUILLON', 'VALIDEE']).default('BROUILLON')
});
