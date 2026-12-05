import { z } from 'zod';

export const createActiviteSchema = z.object({
  code_activite: z.string().min(2, 'Le code activité est requis'),
  titre: z.string().min(3, 'Le titre est requis'),
  date_debut: z.string().min(10, 'La date de début est requise (YYYY-MM-DD HH:mm:ss)'),
  date_fin: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  statut: z.enum(['BROUILLON', 'PLANIFIEE', 'EN_COURS', 'TERMINEE', 'ANNULEE']).default('PLANIFIEE'),
  lieu: z.string().optional().nullable(),
  en_avant: z.union([z.boolean(), z.number().int().min(0).max(1)]).optional(),
  montant_previsionnel: z.number().min(0).optional()
});

export const updateActiviteSchema = z.object({
  code_activite: z.string().min(2).optional(),
  titre: z.string().min(3).optional(),
  date_debut: z.string().optional(),
  date_fin: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  statut: z.enum(['BROUILLON', 'PLANIFIEE', 'EN_COURS', 'TERMINEE', 'ANNULEE']).optional(),
  lieu: z.string().optional().nullable(),
  en_avant: z.union([z.boolean(), z.number().int().min(0).max(1)]).optional()
});

export const updateActiviteStatutSchema = z.object({
  statut: z.enum(['BROUILLON', 'PLANIFIEE', 'EN_COURS', 'TERMINEE', 'ANNULEE'])
});

export const activiteInscriptionSchema = z.object({
  id_utilisateur: z.number().positive('L identifiant utilisateur est requis')
});

export const updatePresenceSchema = z.object({
  statut_participation: z.enum(['INSCRIT', 'PRESENT', 'ABSENT', 'ANNULE'])
});

export const budgetActiviteSchema = z.object({
  montant_previsionnel: z.number().min(0, 'Le montant prévisionnel doit être positif'),
  montant_revise: z.number().min(0).optional().nullable(),
  devise: z.string().length(3).default('XAF'),
  date_validation: z.string().optional().nullable()
});
