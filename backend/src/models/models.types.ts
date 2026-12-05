// ============================================================
// Modèles et Types TypeScript du Backend ARAS
// En adéquation stricte avec backend/database.sql et project.txt
// ============================================================

// ------------------------------------------------------------
// 1. PERSONNES ET ROLES
// ------------------------------------------------------------

export type SexeType = 'FEMININ' | 'MASCULIN' | 'AUTRE' | 'NON_RENSEIGNE';

export interface Utilisateur {
  id_utilisateur: number;
  nom: string;
  prenom: string;
  date_naissance?: string | null;
  sexe?: SexeType | null;
  date_creation?: Date;
  date_modification?: Date;
}

export interface Profil {
  id_profil: number;
  id_utilisateur: number;
  photo?: string | null;
  email?: string | null;
  profession?: string | null;
  telephone?: string | null;
  adresse?: string | null;
}

export type MembreStatut = 'ACTIF' | 'SUSPENDU' | 'DEMISSIONNAIRE' | 'EXCLU' | 'INACTIF';

export interface Membre {
  id_membre: number;
  matricule: string;
  id_utilisateur: number;
  date_adhesion: string;
  statut: MembreStatut;
  date_fin_adhesion?: string | null;
  date_creation?: Date;
}

export type SympathisantStatut = 'ACTIF' | 'INACTIF' | 'DESINSCRIT';

export interface Sympathisant {
  id_sympathisant: number;
  id_utilisateur: number;
  date_inscription: string;
  statut: SympathisantStatut;
}

export type FormateurStatut = 'ACTIF' | 'INACTIF';

export interface Formateur {
  id_formateur: number;
  id_utilisateur: number;
  specialite?: string | null;
  qualification?: string | null;
  biographie?: string | null;
  statut: FormateurStatut;
}

export type ConseillerStatut = 'ACTIF' | 'TERMINE' | 'SUSPENDU';

export interface Conseiller {
  id_conseiller: number;
  id_utilisateur: number;
  domaine_conseil?: string | null;
  date_nomination: string;
  date_fin_mandat?: string | null;
  statut: ConseillerStatut;
}

// ------------------------------------------------------------
// 2. CELLULES ET RESPONSABILITES
// ------------------------------------------------------------

export type CelluleStatut = 'ACTIVE' | 'INACTIVE' | 'DISSOUTE';

export interface Cellule {
  id_cellule: number;
  code_cellule: string;
  titre: string;
  logo?: string | null;
  description?: string | null;
  date_creation?: string | null;
  statut: CelluleStatut;
}

export interface AffectationCellule {
  id_affectation: number;
  id_cellule: number;
  id_membre: number;
  fonction?: string | null;
  date_debut: string;
  date_fin?: string | null;
}

export interface ResponsabiliteCellule {
  id_responsabilite: number;
  id_cellule: number;
  id_membre: number;
  date_debut: string;
  date_fin?: string | null;
}

// ------------------------------------------------------------
// 3. ACTIVITES, PROJETS, IMAGES ET PARTICIPATIONS
// ------------------------------------------------------------

export type ActiviteStatut = 'BROUILLON' | 'PLANIFIEE' | 'EN_COURS' | 'TERMINEE' | 'ANNULEE';

export interface Activite {
  id_activite: number;
  code_activite: string;
  titre: string;
  date_debut: string | Date;
  date_fin?: string | Date | null;
  description?: string | null;
  statut: ActiviteStatut;
  lieu?: string | null;
  date_creation?: Date;
}

export type ProjetStatut = 'BROUILLON' | 'PLANIFIE' | 'EN_COURS' | 'SUSPENDU' | 'TERMINE' | 'ANNULE';

export interface Projet {
  id_projet: number;
  code_projet: string;
  titre: string;
  date_debut: string;
  date_fin_prevue?: string | null;
  date_fin_reelle?: string | null;
  description?: string | null;
  objectifs?: string | null;
  statut: ProjetStatut;
  lieu?: string | null;
  date_creation?: Date;
}

export interface ImageActivite {
  id_image: number;
  id_activite: number;
  chemin_image: string;
  legende?: string | null;
  date_ajout?: Date;
}

export interface ImageProjet {
  id_image: number;
  id_projet: number;
  chemin_image: string;
  legende?: string | null;
  date_ajout?: Date;
}

export type ParticipationActiviteStatut = 'INSCRIT' | 'PRESENT' | 'ABSENT' | 'ANNULE';

export interface ParticipationActivite {
  id_activite: number;
  id_utilisateur: number;
  date_inscription?: Date;
  statut_participation: ParticipationActiviteStatut;
}

export type ParticipationProjetStatut = 'ACTIF' | 'TERMINE' | 'RETIRE';

export interface ParticipationProjet {
  id_projet: number;
  id_utilisateur: number;
  date_inscription?: Date;
  role_participant?: string | null;
  statut_participation: ParticipationProjetStatut;
}

// ------------------------------------------------------------
// 4. COMPTABILITE ET BUDGETS
// ------------------------------------------------------------

export interface BudgetActivite {
  id_budget: number;
  id_activite: number;
  montant_previsionnel: number;
  montant_revise?: number | null;
  devise: string;
  date_validation?: string | null;
}

export interface BudgetProjet {
  id_budget: number;
  id_projet: number;
  montant_previsionnel: number;
  montant_revise?: number | null;
  devise: string;
  date_validation?: string | null;
}

export type TypeCompteFinancier = 'BANQUE' | 'CAISSE' | 'MOBILE_MONEY' | 'AUTRE';
export type StatutCompteFinancier = 'ACTIF' | 'INACTIF' | 'CLOTURE';

export interface CompteFinancier {
  id_compte: number;
  libelle: string;
  type_compte: TypeCompteFinancier;
  reference_compte?: string | null;
  devise: string;
  solde_initial: number;
  date_ouverture?: string | null;
  statut: StatutCompteFinancier;
}

export type TypeCategorieFinanciere = 'RECETTE' | 'DEPENSE' | 'LES_DEUX';

export interface CategorieFinanciere {
  id_categorie: number;
  libelle: string;
  type_categorie: TypeCategorieFinanciere;
  description?: string | null;
}

export type TypeOperationFinanciere = 'RECETTE' | 'DEPENSE';
export type StatutOperationFinanciere = 'BROUILLON' | 'VALIDEE' | 'ANNULEE';

export interface OperationFinanciere {
  id_operation: number;
  id_compte: number;
  id_categorie: number;
  id_activite?: number | null;
  id_projet?: number | null;
  id_equipement?: number | null;
  id_mobilier?: number | null;
  type_operation: TypeOperationFinanciere;
  montant: number;
  date_operation: string | Date;
  libelle: string;
  justificatif?: string | null;
  reference_piece?: string | null;
  statut: StatutOperationFinanciere;
  id_operation_annulee?: number | null;
  cree_par?: number | null;
  date_creation?: Date;
  date_validation?: string | Date | null;
}

// ------------------------------------------------------------
// 5. BIBLIOTHEQUE, LIVRES ET EMPRUNTS
// ------------------------------------------------------------

export type BibliothequeStatut = 'ACTIVE' | 'INACTIVE' | 'FERMEE';

export interface Bibliotheque {
  id_bibliotheque: number;
  code_bibliotheque: string;
  nom: string;
  quartier?: string | null;
  ville: string;
  pays: string;
  adresse?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  telephone?: string | null;
  email?: string | null;
  statut: BibliothequeStatut;
}

export interface HoraireBibliotheque {
  id_horaire: number;
  id_bibliotheque: number;
  jour_semaine: number; // 1 = lundi, 7 = dimanche
  heure_ouverture?: string | null;
  heure_fermeture?: string | null;
  ferme: boolean;
}

export interface ResponsableBibliotheque {
  id_responsabilite: number;
  id_bibliotheque: number;
  id_membre: number;
  date_debut: string;
  date_fin?: string | null;
}

export type TypeDocument = 'LIVRE' | 'RAPPORT' | 'MEMOIRE' | 'ARTICLE' | 'MANUEL' | 'THESE' | 'AUTRE';

export interface Documentation {
  id_document: number;
  titre: string;
  type_document: TypeDocument;
  date_redaction?: string | null;
  date_publication?: string | null;
  resume?: string | null;
  langue?: string | null;
  fichier_url?: string | null;
  id_bibliotheque?: number | null;
}

export interface Auteur {
  id_auteur: number;
  nom: string;
  prenom?: string | null;
  organisme?: string | null;
}

export interface DocumentAuteur {
  id_document: number;
  id_auteur: number;
  ordre_auteur?: number | null;
}

export interface Livre {
  id_livre: number;
  id_document: number;
  isbn?: string | null;
  editeur?: string | null;
  edition?: string | null;
  nombre_pages?: number | null;
  categorie?: string | null;
}

export type EtatBien = 'NEUF' | 'BON' | 'USE' | 'ENDOMMAGE' | 'PERDU' | 'HORS_SERVICE';
export type StatutExemplaire = 'DISPONIBLE' | 'EMPRUNTE' | 'RESERVE' | 'RETIRE' | 'PERDU';

export interface ExemplaireLivre {
  id_exemplaire: number;
  id_livre: number;
  cote: string;
  date_acquisition?: string | null;
  etat: 'NEUF' | 'BON' | 'USE' | 'ENDOMMAGE' | 'PERDU';
  statut: StatutExemplaire;
}

export type StatutEmprunt = 'EN_COURS' | 'RETOURNE' | 'EN_RETARD' | 'PERDU' | 'ANNULE';

export interface Emprunt {
  id_emprunt: number;
  id_exemplaire: number;
  id_utilisateur: number;
  date_emprunt: string | Date;
  date_retour_prevue: string | Date;
  date_retour_effective?: string | Date | null;
  statut: StatutEmprunt;
  notes?: string | null;
  exemplaire_actif?: number | null;
}

// ------------------------------------------------------------
// 6. PATRIMOINE (EQUIPEMENT & MOBILIER)
// ------------------------------------------------------------

export type StatutPatrimoine = 'EN_SERVICE' | 'EN_REPARATION' | 'REFORME' | 'PERDU' | 'VENDU';

export interface Equipement {
  id_equipement: number;
  code_inventaire: string;
  titre: string;
  description?: string | null;
  date_achat?: string | null;
  prix_achat: number;
  etat: 'NEUF' | 'BON' | 'USE' | 'ENDOMMAGE' | 'HORS_SERVICE';
  statut: StatutPatrimoine;
  id_responsable?: number | null;
  id_compte_achat?: number | null;
  reference_facture?: string | null;
  garantie_jusqua?: string | null;
}

export interface Mobilier {
  id_mobilier: number;
  code_inventaire: string;
  titre: string;
  description?: string | null;
  date_achat?: string | null;
  prix_achat: number;
  etat: 'NEUF' | 'BON' | 'USE' | 'ENDOMMAGE' | 'HORS_SERVICE';
  statut: StatutPatrimoine;
  id_responsable?: number | null;
  id_compte_achat?: number | null;
  reference_facture?: string | null;
}

export interface AffectationBien {
  id_affectation: number;
  id_equipement?: number | null;
  id_mobilier?: number | null;
  lieu_affectation: string;
  date_debut: string;
  date_fin?: string | null;
}

// ------------------------------------------------------------
// 7. VUES SQL
// ------------------------------------------------------------

export interface VSoldeCompte {
  id_compte: number;
  libelle: string;
  devise: string;
  solde_actuel: number;
}

export interface VSuiviBudgetActivite {
  id_activite: number;
  code_activite: string;
  titre: string;
  montant_previsionnel: number;
  montant_revise?: number | null;
  devise: string;
  depenses_reelles: number;
  recettes_reelles: number;
}

export interface VSuiviBudgetProjet {
  id_projet: number;
  code_projet: string;
  titre: string;
  montant_previsionnel: number;
  montant_revise?: number | null;
  devise: string;
  depenses_reelles: number;
  recettes_reelles: number;
}

// ------------------------------------------------------------
// 8. SECURITE ET AUTHENTIFICATION
// ------------------------------------------------------------

export interface CompteAuthentification {
  id_compte_auth: number;
  id_utilisateur: number;
  email: string;
  mot_de_passe: string;
  statut: 'ACTIF' | 'SUSPENDU' | 'INACTIF';
  derniere_connexion?: Date | null;
  token_reinitialisation?: string | null;
  expiration_reinitialisation?: Date | null;
  refresh_token_hash?: string | null;
  date_creation: Date;
  date_modification: Date;
}

export interface RoleSysteme {
  id_role: number;
  code: string;
  libelle: string;
  description?: string | null;
}

export interface Permission {
  id_permission: number;
  code: string;
  module: string;
  description?: string | null;
}

export interface JournalAudit {
  id_journal: number;
  id_utilisateur?: number | null;
  action: string;
  entite: string;
  entite_id?: number | null;
  details?: any;
  ip_adresse?: string | null;
  date_action: Date;
}
