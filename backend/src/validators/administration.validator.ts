import { z } from 'zod';

export const createCompteSchema = z.object({
  nom: z.string().trim().min(1, 'Le nom est requis.').max(100),
  prenom: z.string().trim().min(1, 'Le prénom est requis.').max(100),
  email: z.string().trim().email('Adresse email invalide.').max(190),
  mot_de_passe: z.string().min(8, 'Le mot de passe doit contenir au moins 8 caractères.').max(128),
  roles: z.array(z.string().trim().min(1)).optional()
}).refine(
  data => !(data.roles?.includes('MEMBRE') && data.roles?.includes('SYMPATHISANT')),
  { message: 'Une personne ne peut pas être à la fois MEMBRE et SYMPATHISANT.', path: ['roles'] }
);

export const createRoleSchema = z.object({
  code: z.string().trim().min(2).max(50).regex(/^[A-Z0-9_]+$/, 'Le code doit être en MAJUSCULES (lettres, chiffres, _).'),
  libelle: z.string().trim().min(1, 'Le libellé est requis.').max(100),
  description: z.string().trim().max(500).optional()
});

export const updateRoleSchema = z.object({
  libelle: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().max(500).nullable().optional()
});

export const affecterPermissionsSchema = z.object({
  permissions: z.array(z.number().int().positive()).max(200)
});
