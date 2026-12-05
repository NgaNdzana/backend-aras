import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Adresse email invalide'),
  mot_de_passe: z.string().min(6, 'Le mot de passe doit comporter au moins 6 caractères')
});

export const registerSchema = z.object({
  nom: z.string().trim().min(2, 'Le nom doit comporter au moins 2 caractères').max(100),
  prenom: z.string().trim().min(2, 'Le prénom doit comporter au moins 2 caractères').max(100),
  email: z.string().trim().toLowerCase().email('Adresse email invalide').max(254),
  mot_de_passe: z.string().min(8, 'Le mot de passe doit comporter au moins 8 caractères').refine(value => Buffer.byteLength(value, 'utf8') <= 72, 'Le mot de passe est trop long'),
  telephone: z.string().trim().max(30).optional()
}).strict();

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Le jeton de rafraîchissement est requis').optional()
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Adresse email invalide')
});

export const resetPasswordSchema = z.object({
  token: z.string().min(10, 'Jeton de réinitialisation requis'),
  nouveau_mot_de_passe: z.string().min(8, 'Le nouveau mot de passe doit comporter au moins 8 caractères')
});

export const changePasswordSchema = z.object({
  ancien_mot_de_passe: z.string().min(1, 'L ancien mot de passe est requis'),
  nouveau_mot_de_passe: z.string().min(8, 'Le nouveau mot de passe doit comporter au moins 8 caractères')
});
