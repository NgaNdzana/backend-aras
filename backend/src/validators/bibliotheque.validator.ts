import { z } from 'zod';

export const createBibliothequeSchema = z.object({
  code_bibliotheque: z.string().min(2, 'Le code bibliothèque est requis'),
  nom: z.string().min(2, 'Le nom de la bibliothèque est requis'),
  quartier: z.string().optional().nullable(),
  ville: z.string().min(2, 'La ville est requise'),
  pays: z.string().min(2, 'Le pays est requis'),
  adresse: z.string().optional().nullable(),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  telephone: z.string().optional().nullable(),
  email: z.string().email().optional().nullable(),
  statut: z.enum(['ACTIVE', 'INACTIVE', 'FERMEE']).default('ACTIVE')
});

export const updateBibliothequeSchema = z.object({
  nom: z.string().min(2).optional(),
  quartier: z.string().optional().nullable(),
  ville: z.string().min(2).optional(),
  pays: z.string().min(2).optional(),
  adresse: z.string().optional().nullable(),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  telephone: z.string().optional().nullable(),
  email: z.string().email().optional().nullable(),
  statut: z.enum(['ACTIVE', 'INACTIVE', 'FERMEE']).optional()
});

export const setHoraireSchema = z.object({
  jour_semaine: z.number().min(1).max(7),
  heure_ouverture: z.string().optional().nullable(),
  heure_fermeture: z.string().optional().nullable(),
  ferme: z.boolean().default(false)
});

export const createDocumentSchema = z.object({
  titre: z.string().min(2, 'Le titre du document est requis'),
  type_document: z.enum(['LIVRE', 'RAPPORT', 'MEMOIRE', 'ARTICLE', 'MANUEL', 'THESE', 'AUTRE']),
  date_redaction: z.string().optional().nullable(),
  date_publication: z.string().optional().nullable(),
  resume: z.string().optional().nullable(),
  langue: z.string().optional().nullable(),
  fichier_url: z.string().optional().nullable(),
  id_bibliotheque: z.number().positive().optional().nullable(),
  auteurs: z.array(z.object({
    nom: z.string().min(1),
    prenom: z.string().optional().nullable(),
    organisme: z.string().optional().nullable(),
    ordre: z.number().optional()
  })).optional(),
  livre_details: z.object({
    isbn: z.string().optional().nullable(),
    editeur: z.string().optional().nullable(),
    edition: z.string().optional().nullable(),
    nombre_pages: z.number().positive().optional().nullable(),
    categorie: z.string().optional().nullable()
  }).optional()
});

export const createEmpruntSchema = z.object({
  id_exemplaire: z.number().positive('Exemplaire requis'),
  id_utilisateur: z.number().positive('Utilisateur requis'),
  date_retour_prevue: z.string().min(10, 'Date de retour prévue requise (YYYY-MM-DD HH:mm:ss)'),
  notes: z.string().optional().nullable()
});

export const retourEmpruntSchema = z.object({
  date_retour_effective: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
  etat_exemplaire: z.enum(['NEUF', 'BON', 'USE', 'ENDOMMAGE', 'PERDU']).optional()
});
