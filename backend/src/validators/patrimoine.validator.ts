import { z } from 'zod';

export const createEquipementSchema = z.object({
  code_inventaire: z.string().min(2, 'Le code d inventaire est requis'),
  titre: z.string().min(2, 'Le titre est requis'),
  description: z.string().optional().nullable(),
  date_achat: z.string().optional().nullable(),
  prix_achat: z.number().min(0).default(0),
  etat: z.enum(['NEUF', 'BON', 'USE', 'ENDOMMAGE', 'HORS_SERVICE']).default('BON'),
  statut: z.enum(['EN_SERVICE', 'EN_REPARATION', 'REFORME', 'PERDU', 'VENDU']).default('EN_SERVICE'),
  id_responsable: z.number().positive().optional().nullable(),
  id_compte_achat: z.number().positive().optional().nullable(),
  reference_facture: z.string().optional().nullable(),
  garantie_jusqua: z.string().optional().nullable()
});

export const updateEquipementSchema = z.object({
  titre: z.string().min(2).optional(),
  description: z.string().optional().nullable(),
  date_achat: z.string().optional().nullable(),
  prix_achat: z.number().min(0).optional(),
  etat: z.enum(['NEUF', 'BON', 'USE', 'ENDOMMAGE', 'HORS_SERVICE']).optional(),
  statut: z.enum(['EN_SERVICE', 'EN_REPARATION', 'REFORME', 'PERDU', 'VENDU']).optional(),
  id_responsable: z.number().positive().optional().nullable(),
  id_compte_achat: z.number().positive().optional().nullable(),
  reference_facture: z.string().optional().nullable(),
  garantie_jusqua: z.string().optional().nullable()
});

export const createMobilierSchema = z.object({
  code_inventaire: z.string().min(2, 'Le code d inventaire est requis'),
  titre: z.string().min(2, 'Le titre est requis'),
  description: z.string().optional().nullable(),
  date_achat: z.string().optional().nullable(),
  prix_achat: z.number().min(0).default(0),
  etat: z.enum(['NEUF', 'BON', 'USE', 'ENDOMMAGE', 'HORS_SERVICE']).default('BON'),
  statut: z.enum(['EN_SERVICE', 'EN_REPARATION', 'REFORME', 'PERDU', 'VENDU']).default('EN_SERVICE'),
  id_responsable: z.number().positive().optional().nullable(),
  id_compte_achat: z.number().positive().optional().nullable(),
  reference_facture: z.string().optional().nullable()
});

export const updateMobilierSchema = z.object({
  titre: z.string().min(2).optional(),
  description: z.string().optional().nullable(),
  date_achat: z.string().optional().nullable(),
  prix_achat: z.number().min(0).optional(),
  etat: z.enum(['NEUF', 'BON', 'USE', 'ENDOMMAGE', 'HORS_SERVICE']).optional(),
  statut: z.enum(['EN_SERVICE', 'EN_REPARATION', 'REFORME', 'PERDU', 'VENDU']).optional(),
  id_responsable: z.number().positive().optional().nullable(),
  id_compte_achat: z.number().positive().optional().nullable(),
  reference_facture: z.string().optional().nullable()
});

export const createAffectationBienSchema = z.object({
  id_equipement: z.number().positive().optional().nullable(),
  id_mobilier: z.number().positive().optional().nullable(),
  lieu_affectation: z.string().min(2, 'Le lieu d affectation est requis'),
  date_debut: z.string().min(8, 'Date de début requise (YYYY-MM-DD)'),
  date_fin: z.string().optional().nullable()
}).refine(data => {
  return (data.id_equipement && !data.id_mobilier) || (!data.id_equipement && data.id_mobilier);
}, {
  message: 'Une affectation doit concerner exactement un équipement OU un mobilier.'
});
