import { z } from 'zod';

export const createMembreSchema = z.object({
  nom: z.string().min(2, 'Le nom doit comporter au moins 2 caractères'),
  prenom: z.string().min(2, 'Le prénom doit comporter au moins 2 caractères'),
  date_naissance: z.string().optional().nullable(),
  sexe: z.enum(['FEMININ', 'MASCULIN', 'AUTRE', 'NON_RENSEIGNE']).optional().nullable(),
  email: z.string().email('Email invalide').optional().nullable(),
  telephone: z.string().optional().nullable(),
  adresse: z.string().optional().nullable(),
  profession: z.string().optional().nullable(),
  matricule: z.string().min(2, 'Le matricule est obligatoire'),
  date_adhesion: z.string().min(8, 'La date d adhésion est requise (YYYY-MM-DD)'),
  statut: z.enum(['ACTIF', 'SUSPENDU', 'DEMISSIONNAIRE', 'EXCLU', 'INACTIF']).default('ACTIF'),
  date_fin_adhesion: z.string().optional().nullable()
});

export const updateMembreSchema = z.object({
  nom: z.string().min(2).optional(),
  prenom: z.string().min(2).optional(),
  date_naissance: z.string().optional().nullable(),
  sexe: z.enum(['FEMININ', 'MASCULIN', 'AUTRE', 'NON_RENSEIGNE']).optional().nullable(),
  email: z.string().email().optional().nullable(),
  telephone: z.string().optional().nullable(),
  adresse: z.string().optional().nullable(),
  profession: z.string().optional().nullable(),
  statut: z.enum(['ACTIF', 'SUSPENDU', 'DEMISSIONNAIRE', 'EXCLU', 'INACTIF']).optional(),
  date_fin_adhesion: z.string().optional().nullable()
});

export const updateMembreStatutSchema = z.object({
  statut: z.enum(['ACTIF', 'SUSPENDU', 'DEMISSIONNAIRE', 'EXCLU', 'INACTIF'])
});

export const createSympathisantSchema = z.object({
  nom: z.string().min(2),
  prenom: z.string().min(2),
  date_naissance: z.string().optional().nullable(),
  sexe: z.enum(['FEMININ', 'MASCULIN', 'AUTRE', 'NON_RENSEIGNE']).optional().nullable(),
  email: z.string().email().optional().nullable(),
  telephone: z.string().optional().nullable(),
  adresse: z.string().optional().nullable(),
  profession: z.string().optional().nullable(),
  date_inscription: z.string().min(8, 'La date d inscription est requise (YYYY-MM-DD)')
});

export const convertSympathisantSchema = z.object({
  matricule: z.string().min(2, 'Le matricule est obligatoire'),
  date_adhesion: z.string().min(8, 'La date d adhésion est requise (YYYY-MM-DD)')
});
