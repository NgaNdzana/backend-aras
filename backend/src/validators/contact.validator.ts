import { z } from 'zod';

export const contactMessageSchema = z.object({
  objet: z.string().min(3, 'L objet est trop court.').max(200),
  categorie: z.enum(['QUESTION', 'ACTIVITE', 'PROJET', 'ADHESION', 'BIBLIOTHEQUE', 'SUGGESTION', 'AUTRE']),
  message: z.string().min(10, 'Le message est trop court.').max(5000),
  email_expediteur: z.string().email('Adresse email invalide.').optional()
});

export type ContactMessageInput = z.infer<typeof contactMessageSchema>;
