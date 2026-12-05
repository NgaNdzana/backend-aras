import { z } from 'zod';

export const createProjetSchema = z.object({
  code_projet: z.string().min(2, 'Le code projet est requis'),
  titre: z.string().min(3, 'Le titre est requis'),
  date_debut: z.string().min(8, 'Date de début requise (YYYY-MM-DD)'),
  date_fin_prevue: z.string().optional().nullable(),
  date_fin_reelle: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  objectifs: z.string().optional().nullable(),
  statut: z.enum(['BROUILLON', 'PLANIFIE', 'EN_COURS', 'SUSPENDU', 'TERMINE', 'ANNULE']).default('BROUILLON'),
  lieu: z.string().optional().nullable(),
  montant_previsionnel: z.number().min(0).optional()
});

export const updateProjetSchema = z.object({
  code_projet: z.string().min(2).optional(),
  titre: z.string().min(3).optional(),
  date_debut: z.string().optional(),
  date_fin_prevue: z.string().optional().nullable(),
  date_fin_reelle: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  objectifs: z.string().optional().nullable(),
  statut: z.enum(['BROUILLON', 'PLANIFIE', 'EN_COURS', 'SUSPENDU', 'TERMINE', 'ANNULE']).optional(),
  lieu: z.string().optional().nullable()
});

export const updateProjetStatutSchema = z.object({
  statut: z.enum(['BROUILLON', 'PLANIFIE', 'EN_COURS', 'SUSPENDU', 'TERMINE', 'ANNULE'])
});

export const projetParticipantSchema = z.object({
  id_utilisateur: z.number().positive(),
  role_participant: z.string().optional().nullable()
});

export const addParticipantProjetSchema = projetParticipantSchema;

export const updateParticipantSchema = z.object({
  role_participant: z.string().optional().nullable(),
  statut_participation: z.enum(['ACTIF', 'TERMINE', 'RETIRE']).optional()
});

export const budgetProjetSchema = z.object({
  montant_previsionnel: z.number().min(0),
  montant_revise: z.number().min(0).optional().nullable(),
  devise: z.string().length(3).default('XAF'),
  date_validation: z.string().optional().nullable()
});
