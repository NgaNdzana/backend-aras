import { z } from 'zod';

export const createCelluleSchema = z.object({
  code_cellule: z.string().min(2, 'Le code cellule est requis'),
  titre: z.string().min(2, 'Le titre de la cellule est requis'),
  logo: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  date_creation: z.string().optional().nullable(),
  statut: z.enum(['ACTIVE', 'INACTIVE', 'DISSOUTE']).default('ACTIVE')
});

export const updateCelluleSchema = z.object({
  code_cellule: z.string().min(2).optional(),
  titre: z.string().min(2).optional(),
  logo: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  date_creation: z.string().optional().nullable(),
  statut: z.enum(['ACTIVE', 'INACTIVE', 'DISSOUTE']).optional()
});

export const updateCelluleStatutSchema = z.object({
  statut: z.enum(['ACTIVE', 'INACTIVE', 'DISSOUTE'])
});

export const affecterMembreCelluleSchema = z.object({
  id_membre: z.number().positive('Membre valide requis'),
  fonction: z.string().optional().nullable(),
  date_debut: z.string().min(8, 'Date de début requise (YYYY-MM-DD)'),
  date_fin: z.string().optional().nullable()
});

export const nommerResponsableCelluleSchema = z.object({
  id_membre: z.number().positive('Membre valide requis'),
  date_debut: z.string().min(8, 'Date de début du mandat requise (YYYY-MM-DD)'),
  date_fin: z.string().optional().nullable()
});
