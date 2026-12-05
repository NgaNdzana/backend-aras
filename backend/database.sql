-- ============================================================
-- BASE DE DONNEES : u518593226_aras_db
-- Association : Retour Aux Sources (ARAS)
-- SGBD cible : MySQL 8.0.16+ (InnoDB, CHECK applique)
-- Installation initiale : base vide
-- IMPORTANT : executer avec un compte autorise a creer la base.
-- IMPORTANT : Certaines conditions check ont été retirées pour une bonne génération de la base de données. Progressivement, nous corrigerons cela.
-- ============================================================

CREATE DATABASE IF NOT EXISTS `u518593226_aras_db`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE `u518593226_aras_db`;

SET NAMES utf8mb4;
SET time_zone = '+01:00';

-- ============================================================
-- 1. PERSONNES ET ROLES
-- ============================================================

CREATE TABLE utilisateur (
  id_utilisateur BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nom VARCHAR(100) NOT NULL,
  prenom VARCHAR(100) NOT NULL,
  date_naissance DATE NULL,
  sexe VARCHAR(20) NULL,
  date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  date_modification DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_utilisateur),
  CONSTRAINT chk_utilisateur_sexe CHECK (sexe IS NULL OR sexe IN ('FEMININ','MASCULIN'))
) ENGINE=InnoDB;

CREATE TABLE profil (
  id_profil BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_utilisateur BIGINT UNSIGNED NOT NULL,
  photo VARCHAR(500) NULL,
  email VARCHAR(254) NULL,
  profession VARCHAR(150) NULL,
  telephone VARCHAR(30) NULL,
  adresse VARCHAR(255) NULL,
  PRIMARY KEY (id_profil),
  UNIQUE KEY uq_profil_utilisateur (id_utilisateur),
  UNIQUE KEY uq_profil_email (email),
  CONSTRAINT fk_profil_utilisateur FOREIGN KEY (id_utilisateur)
    REFERENCES utilisateur(id_utilisateur) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE membre (
  id_membre BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  matricule VARCHAR(30) NOT NULL,
  id_utilisateur BIGINT UNSIGNED NOT NULL,
  date_adhesion DATE NOT NULL,
  statut VARCHAR(30) NOT NULL DEFAULT 'ACTIF',
  date_fin_adhesion DATE NULL,
  date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_membre),
  UNIQUE KEY uq_membre_matricule (matricule),
  UNIQUE KEY uq_membre_utilisateur (id_utilisateur),
  CONSTRAINT fk_membre_utilisateur FOREIGN KEY (id_utilisateur)
    REFERENCES utilisateur(id_utilisateur) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_membre_statut CHECK (statut IN ('ACTIF','SUSPENDU','DEMISSIONNAIRE','EXCLU','INACTIF')),
  CONSTRAINT chk_membre_dates CHECK (date_fin_adhesion IS NULL OR date_fin_adhesion >= date_adhesion)
) ENGINE=InnoDB;

CREATE TABLE sympathisant (
  id_sympathisant BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_utilisateur BIGINT UNSIGNED NOT NULL,
  date_inscription DATE NOT NULL,
  statut VARCHAR(30) NOT NULL DEFAULT 'ACTIF',
  PRIMARY KEY (id_sympathisant),
  UNIQUE KEY uq_sympathisant_utilisateur (id_utilisateur),
  CONSTRAINT fk_sympathisant_utilisateur FOREIGN KEY (id_utilisateur)
    REFERENCES utilisateur(id_utilisateur) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_sympathisant_statut CHECK (statut IN ('ACTIF','INACTIF','DESINSCRIT'))
) ENGINE=InnoDB;

CREATE TABLE formateur (
  id_formateur BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_utilisateur BIGINT UNSIGNED NOT NULL,
  specialite VARCHAR(150) NULL,
  qualification VARCHAR(255) NULL,
  biographie TEXT NULL,
  statut VARCHAR(20) NOT NULL DEFAULT 'ACTIF',
  PRIMARY KEY (id_formateur),
  UNIQUE KEY uq_formateur_utilisateur (id_utilisateur),
  CONSTRAINT fk_formateur_utilisateur FOREIGN KEY (id_utilisateur)
    REFERENCES utilisateur(id_utilisateur) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_formateur_statut CHECK (statut IN ('ACTIF','INACTIF'))
) ENGINE=InnoDB;

CREATE TABLE conseiller (
  id_conseiller BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_utilisateur BIGINT UNSIGNED NOT NULL,
  domaine_conseil VARCHAR(150) NULL,
  date_nomination DATE NOT NULL,
  date_fin_mandat DATE NULL,
  statut VARCHAR(30) NOT NULL DEFAULT 'ACTIF',
  PRIMARY KEY (id_conseiller),
  UNIQUE KEY uq_conseiller_utilisateur (id_utilisateur),
  CONSTRAINT fk_conseiller_utilisateur FOREIGN KEY (id_utilisateur)
    REFERENCES utilisateur(id_utilisateur) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_conseiller_dates CHECK (date_fin_mandat IS NULL OR date_fin_mandat >= date_nomination),
  CONSTRAINT chk_conseiller_statut CHECK (statut IN ('ACTIF','TERMINE','SUSPENDU'))
) ENGINE=InnoDB;

-- Exclusivite Membre/Sympathisant : assuree par les triggers en fin de script.

-- ============================================================
-- 2. CELLULES ET RESPONSABILITES
-- ============================================================

CREATE TABLE cellule (
  id_cellule BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code_cellule VARCHAR(30) NOT NULL,
  titre VARCHAR(150) NOT NULL,
  logo VARCHAR(500) NULL,
  description TEXT NULL,
  date_creation DATE NULL,
  statut VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
  PRIMARY KEY (id_cellule),
  UNIQUE KEY uq_cellule_code (code_cellule),
  CONSTRAINT chk_cellule_statut CHECK (statut IN ('ACTIVE','INACTIVE','DISSOUTE'))
) ENGINE=InnoDB;

CREATE TABLE affectation_cellule (
  id_affectation BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_cellule BIGINT UNSIGNED NOT NULL,
  id_membre BIGINT UNSIGNED NOT NULL,
  fonction VARCHAR(100) NULL,
  date_debut DATE NOT NULL,
  date_fin DATE NULL,
  PRIMARY KEY (id_affectation),
  UNIQUE KEY uq_affectation_debut (id_cellule,id_membre,date_debut),
  KEY ix_affectation_membre (id_membre),
  CONSTRAINT fk_affectation_cellule FOREIGN KEY (id_cellule)
    REFERENCES cellule(id_cellule) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_affectation_membre FOREIGN KEY (id_membre)
    REFERENCES membre(id_membre) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_affectation_dates CHECK (date_fin IS NULL OR date_fin >= date_debut)
) ENGINE=InnoDB;

CREATE TABLE responsabilite_cellule (
  id_responsabilite BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_cellule BIGINT UNSIGNED NOT NULL,
  id_membre BIGINT UNSIGNED NOT NULL,
  date_debut DATE NOT NULL,
  date_fin DATE NULL,
  PRIMARY KEY (id_responsabilite),
  UNIQUE KEY uq_resp_cellule_debut (id_cellule,date_debut),
  KEY ix_resp_cellule_membre (id_membre),
  CONSTRAINT fk_resp_cellule FOREIGN KEY (id_cellule)
    REFERENCES cellule(id_cellule) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_resp_membre FOREIGN KEY (id_membre)
    REFERENCES membre(id_membre) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_resp_cellule_dates CHECK (date_fin IS NULL OR date_fin >= date_debut)
) ENGINE=InnoDB;

-- ============================================================
-- 3. ACTIVITES, PROJETS, IMAGES ET PARTICIPATIONS
-- ============================================================

CREATE TABLE activite (
  id_activite BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code_activite VARCHAR(30) NOT NULL,
  titre VARCHAR(200) NOT NULL,
  date_debut DATETIME NOT NULL,
  date_fin DATETIME NULL,
  description TEXT NULL,
  statut VARCHAR(30) NOT NULL DEFAULT 'PLANIFIEE',
  lieu VARCHAR(255) NULL,
  en_avant TINYINT(1) NOT NULL DEFAULT 0,
  date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_activite),
  UNIQUE KEY uq_activite_code (code_activite),
  CONSTRAINT chk_activite_dates CHECK (date_fin IS NULL OR date_fin >= date_debut),
  CONSTRAINT chk_activite_statut CHECK (statut IN ('BROUILLON','PLANIFIEE','EN_COURS','TERMINEE','ANNULEE'))
) ENGINE=InnoDB;

CREATE TABLE projet (
  id_projet BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code_projet VARCHAR(30) NOT NULL,
  titre VARCHAR(200) NOT NULL,
  date_debut DATE NOT NULL,
  date_fin_prevue DATE NULL,
  date_fin_reelle DATE NULL,
  description TEXT NULL,
  objectifs TEXT NULL,
  statut VARCHAR(30) NOT NULL DEFAULT 'BROUILLON',
  lieu VARCHAR(255) NULL,
  date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_projet),
  UNIQUE KEY uq_projet_code (code_projet),
  CONSTRAINT chk_projet_dates CHECK (
    (date_fin_prevue IS NULL OR date_fin_prevue >= date_debut) AND
    (date_fin_reelle IS NULL OR date_fin_reelle >= date_debut)
  ),
  CONSTRAINT chk_projet_statut CHECK (statut IN ('BROUILLON','PLANIFIE','EN_COURS','SUSPENDU','TERMINE','ANNULE'))
) ENGINE=InnoDB;

CREATE TABLE image_activite (
  id_image BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_activite BIGINT UNSIGNED NOT NULL,
  chemin_image VARCHAR(500) NOT NULL,
  legende VARCHAR(255) NULL,
  date_ajout DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_image),
  KEY ix_image_activite (id_activite),
  CONSTRAINT fk_image_activite FOREIGN KEY (id_activite)
    REFERENCES activite(id_activite) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE image_projet (
  id_image BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_projet BIGINT UNSIGNED NOT NULL,
  chemin_image VARCHAR(500) NOT NULL,
  legende VARCHAR(255) NULL,
  date_ajout DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_image),
  KEY ix_image_projet (id_projet),
  CONSTRAINT fk_image_projet FOREIGN KEY (id_projet)
    REFERENCES projet(id_projet) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE participation_activite (
  id_activite BIGINT UNSIGNED NOT NULL,
  id_utilisateur BIGINT UNSIGNED NOT NULL,
  date_inscription DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  statut_participation VARCHAR(30) NOT NULL DEFAULT 'INSCRIT',
  PRIMARY KEY (id_activite,id_utilisateur),
  CONSTRAINT fk_part_activite FOREIGN KEY (id_activite)
    REFERENCES activite(id_activite) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_part_utilisateur FOREIGN KEY (id_utilisateur)
    REFERENCES utilisateur(id_utilisateur) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_part_activite_statut CHECK (statut_participation IN ('INSCRIT','PRESENT','ABSENT','ANNULE'))
) ENGINE=InnoDB;

CREATE TABLE participation_projet (
  id_projet BIGINT UNSIGNED NOT NULL,
  id_utilisateur BIGINT UNSIGNED NOT NULL,
  date_inscription DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  role_participant VARCHAR(100) NULL,
  statut_participation VARCHAR(30) NOT NULL DEFAULT 'ACTIF',
  PRIMARY KEY (id_projet,id_utilisateur),
  CONSTRAINT fk_part_projet FOREIGN KEY (id_projet)
    REFERENCES projet(id_projet) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_part_projet_utilisateur FOREIGN KEY (id_utilisateur)
    REFERENCES utilisateur(id_utilisateur) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_part_projet_statut CHECK (statut_participation IN ('ACTIF','TERMINE','RETIRE'))
) ENGINE=InnoDB;

-- ============================================================
-- 4. COMPTABILITE ET BUDGETS
-- ============================================================

CREATE TABLE budget_activite (
  id_budget BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_activite BIGINT UNSIGNED NOT NULL,
  montant_previsionnel DECIMAL(15,2) NOT NULL,
  montant_revise DECIMAL(15,2) NULL,
  devise CHAR(3) NOT NULL DEFAULT 'XAF',
  date_validation DATE NULL,
  PRIMARY KEY (id_budget),
  UNIQUE KEY uq_budget_activite (id_activite),
  CONSTRAINT fk_budget_activite FOREIGN KEY (id_activite)
    REFERENCES activite(id_activite) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_budget_activite_montants CHECK (montant_previsionnel >= 0 AND (montant_revise IS NULL OR montant_revise >= 0))
) ENGINE=InnoDB;

CREATE TABLE budget_projet (
  id_budget BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_projet BIGINT UNSIGNED NOT NULL,
  montant_previsionnel DECIMAL(15,2) NOT NULL,
  montant_revise DECIMAL(15,2) NULL,
  devise CHAR(3) NOT NULL DEFAULT 'XAF',
  date_validation DATE NULL,
  PRIMARY KEY (id_budget),
  UNIQUE KEY uq_budget_projet (id_projet),
  CONSTRAINT fk_budget_projet FOREIGN KEY (id_projet)
    REFERENCES projet(id_projet) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_budget_projet_montants CHECK (montant_previsionnel >= 0 AND (montant_revise IS NULL OR montant_revise >= 0))
) ENGINE=InnoDB;

CREATE TABLE compte_financier (
  id_compte BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  libelle VARCHAR(150) NOT NULL,
  type_compte VARCHAR(30) NOT NULL,
  reference_compte VARCHAR(100) NULL,
  devise CHAR(3) NOT NULL DEFAULT 'XAF',
  solde_initial DECIMAL(15,2) NOT NULL DEFAULT 0,
  date_ouverture DATE NULL,
  statut VARCHAR(30) NOT NULL DEFAULT 'ACTIF',
  PRIMARY KEY (id_compte),
  UNIQUE KEY uq_compte_reference (reference_compte),
  CONSTRAINT chk_compte_type CHECK (type_compte IN ('BANQUE','CAISSE','MOBILE_MONEY','AUTRE')),
  CONSTRAINT chk_compte_solde_initial CHECK (solde_initial >= 0),
  CONSTRAINT chk_compte_statut CHECK (statut IN ('ACTIF','INACTIF','CLOTURE'))
) ENGINE=InnoDB;

CREATE TABLE categorie_financiere (
  id_categorie BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  libelle VARCHAR(100) NOT NULL,
  type_categorie VARCHAR(20) NOT NULL,
  description TEXT NULL,
  PRIMARY KEY (id_categorie),
  UNIQUE KEY uq_categorie_libelle_type (libelle,type_categorie),
  CONSTRAINT chk_categorie_type CHECK (type_categorie IN ('RECETTE','DEPENSE','LES_DEUX'))
) ENGINE=InnoDB;

CREATE TABLE operation_financiere (
  id_operation BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_compte BIGINT UNSIGNED NOT NULL,
  id_categorie BIGINT UNSIGNED NOT NULL,
  id_activite BIGINT UNSIGNED NULL,
  id_projet BIGINT UNSIGNED NULL,
  id_equipement BIGINT UNSIGNED NULL,
  id_mobilier BIGINT UNSIGNED NULL,
  type_operation VARCHAR(20) NOT NULL,
  montant DECIMAL(15,2) NOT NULL,
  date_operation DATETIME NOT NULL,
  libelle VARCHAR(255) NOT NULL,
  justificatif VARCHAR(500) NULL,
  reference_piece VARCHAR(100) NULL,
  statut VARCHAR(30) NOT NULL DEFAULT 'BROUILLON',
  id_operation_annulee BIGINT UNSIGNED NULL,
  cree_par BIGINT UNSIGNED NULL,
  date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  date_validation DATETIME NULL,
  PRIMARY KEY (id_operation),
  UNIQUE KEY uq_operation_annulation (id_operation_annulee),
  UNIQUE KEY uq_operation_reference_piece (reference_piece),
  KEY ix_operation_compte_date (id_compte,date_operation),
  KEY ix_operation_activite (id_activite),
  KEY ix_operation_projet (id_projet),
  KEY ix_operation_categorie (id_categorie),
  CONSTRAINT fk_operation_compte FOREIGN KEY (id_compte)
    REFERENCES compte_financier(id_compte) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_operation_categorie FOREIGN KEY (id_categorie)
    REFERENCES categorie_financiere(id_categorie) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_operation_activite FOREIGN KEY (id_activite)
    REFERENCES activite(id_activite) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_operation_projet FOREIGN KEY (id_projet)
    REFERENCES projet(id_projet) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_operation_annulee FOREIGN KEY (id_operation_annulee)
    REFERENCES operation_financiere(id_operation) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_operation_createur FOREIGN KEY (cree_par)
    REFERENCES utilisateur(id_utilisateur) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT chk_operation_type CHECK (type_operation IN ('RECETTE','DEPENSE')),
  CONSTRAINT chk_operation_montant CHECK (montant > 0),
  CONSTRAINT chk_operation_statut CHECK (statut IN ('BROUILLON','VALIDEE','ANNULEE')),
  CONSTRAINT chk_operation_origine CHECK (
    (IF(id_activite IS NULL,0,1) + IF(id_projet IS NULL,0,1) +
     IF(id_equipement IS NULL,0,1) + IF(id_mobilier IS NULL,0,1)) <= 1
  ),
  CONSTRAINT chk_operation_pas_auto_annulation CHECK (id_operation_annulee IS NULL OR id_operation_annulee <> id_operation)
) ENGINE=InnoDB;

-- ============================================================
-- 5. BIBLIOTHEQUES, DOCUMENTS, AUTEURS, LIVRES ET EMPRUNTS
-- ============================================================

CREATE TABLE bibliotheque (
  id_bibliotheque BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code_bibliotheque VARCHAR(30) NOT NULL,
  nom VARCHAR(150) NOT NULL,
  quartier VARCHAR(100) NULL,
  ville VARCHAR(100) NOT NULL,
  pays VARCHAR(100) NOT NULL,
  adresse VARCHAR(255) NULL,
  latitude DECIMAL(10,7) NULL,
  longitude DECIMAL(10,7) NULL,
  telephone VARCHAR(30) NULL,
  email VARCHAR(254) NULL,
  statut VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
  PRIMARY KEY (id_bibliotheque),
  UNIQUE KEY uq_bibliotheque_code (code_bibliotheque),
  CONSTRAINT chk_bibliotheque_lat CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
  CONSTRAINT chk_bibliotheque_lon CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180),
  CONSTRAINT chk_bibliotheque_statut CHECK (statut IN ('ACTIVE','INACTIVE','FERMEE'))
) ENGINE=InnoDB;

CREATE TABLE horaire_bibliotheque (
  id_horaire BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_bibliotheque BIGINT UNSIGNED NOT NULL,
  jour_semaine TINYINT UNSIGNED NOT NULL COMMENT '1=lundi ... 7=dimanche',
  heure_ouverture TIME NULL,
  heure_fermeture TIME NULL,
  ferme BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (id_horaire),
  UNIQUE KEY uq_horaire_bibliotheque_jour (id_bibliotheque,jour_semaine),
  CONSTRAINT fk_horaire_bibliotheque FOREIGN KEY (id_bibliotheque)
    REFERENCES bibliotheque(id_bibliotheque) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_horaire_jour CHECK (jour_semaine BETWEEN 1 AND 7),
  CONSTRAINT chk_horaire_heures CHECK (
    (ferme = TRUE AND heure_ouverture IS NULL AND heure_fermeture IS NULL) OR
    (ferme = FALSE AND heure_ouverture IS NOT NULL AND heure_fermeture IS NOT NULL AND heure_fermeture > heure_ouverture)
  )
) ENGINE=InnoDB;

CREATE TABLE responsable_bibliotheque (
  id_responsabilite BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_bibliotheque BIGINT UNSIGNED NOT NULL,
  id_membre BIGINT UNSIGNED NOT NULL,
  date_debut DATE NOT NULL,
  date_fin DATE NULL,
  PRIMARY KEY (id_responsabilite),
  UNIQUE KEY uq_resp_biblio_debut (id_bibliotheque,date_debut),
  CONSTRAINT fk_resp_biblio FOREIGN KEY (id_bibliotheque)
    REFERENCES bibliotheque(id_bibliotheque) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_resp_biblio_membre FOREIGN KEY (id_membre)
    REFERENCES membre(id_membre) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_resp_biblio_dates CHECK (date_fin IS NULL OR date_fin >= date_debut)
) ENGINE=InnoDB;

CREATE TABLE documentation (
  id_document BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  titre VARCHAR(255) NOT NULL,
  type_document VARCHAR(50) NOT NULL,
  date_redaction DATE NULL,
  date_publication DATE NULL,
  resume TEXT NULL,
  langue VARCHAR(50) NULL,
  fichier_url VARCHAR(500) NULL,
  id_bibliotheque BIGINT UNSIGNED NULL,
  PRIMARY KEY (id_document),
  KEY ix_document_bibliotheque (id_bibliotheque),
  CONSTRAINT fk_document_bibliotheque FOREIGN KEY (id_bibliotheque)
    REFERENCES bibliotheque(id_bibliotheque) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT chk_document_type CHECK (type_document IN ('LIVRE','RAPPORT','MEMOIRE','ARTICLE','MANUEL','THESE','AUTRE'))
) ENGINE=InnoDB;

CREATE TABLE auteur (
  id_auteur BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  nom VARCHAR(100) NOT NULL,
  prenom VARCHAR(100) NULL,
  organisme VARCHAR(200) NULL,
  PRIMARY KEY (id_auteur)
) ENGINE=InnoDB;

CREATE TABLE document_auteur (
  id_document BIGINT UNSIGNED NOT NULL,
  id_auteur BIGINT UNSIGNED NOT NULL,
  ordre_auteur SMALLINT UNSIGNED NULL,
  PRIMARY KEY (id_document,id_auteur),
  UNIQUE KEY uq_document_ordre_auteur (id_document,ordre_auteur),
  CONSTRAINT fk_document_auteur_document FOREIGN KEY (id_document)
    REFERENCES documentation(id_document) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_document_auteur_auteur FOREIGN KEY (id_auteur)
    REFERENCES auteur(id_auteur) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE livre (
  id_livre BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_document BIGINT UNSIGNED NOT NULL,
  isbn VARCHAR(20) NULL,
  editeur VARCHAR(200) NULL,
  edition VARCHAR(100) NULL,
  nombre_pages INT UNSIGNED NULL,
  categorie VARCHAR(100) NULL,
  PRIMARY KEY (id_livre),
  UNIQUE KEY uq_livre_document (id_document),
  UNIQUE KEY uq_livre_isbn (isbn),
  CONSTRAINT fk_livre_document FOREIGN KEY (id_document)
    REFERENCES documentation(id_document) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_livre_pages CHECK (nombre_pages IS NULL OR nombre_pages > 0)
) ENGINE=InnoDB;

CREATE TABLE exemplaire_livre (
  id_exemplaire BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_livre BIGINT UNSIGNED NOT NULL,
  cote VARCHAR(50) NOT NULL,
  date_acquisition DATE NULL,
  etat VARCHAR(30) NOT NULL DEFAULT 'BON',
  statut VARCHAR(30) NOT NULL DEFAULT 'DISPONIBLE',
  PRIMARY KEY (id_exemplaire),
  UNIQUE KEY uq_exemplaire_cote (cote),
  KEY ix_exemplaire_livre (id_livre),
  CONSTRAINT fk_exemplaire_livre FOREIGN KEY (id_livre)
    REFERENCES livre(id_livre) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_exemplaire_etat CHECK (etat IN ('NEUF','BON','USE','ENDOMMAGE','PERDU')),
  CONSTRAINT chk_exemplaire_statut CHECK (statut IN ('DISPONIBLE','EMPRUNTE','RESERVE','RETIRE','PERDU'))
) ENGINE=InnoDB;

CREATE TABLE emprunt (
  id_emprunt BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_exemplaire BIGINT UNSIGNED NOT NULL,
  id_utilisateur BIGINT UNSIGNED NOT NULL,
  date_emprunt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  date_retour_prevue DATETIME NOT NULL,
  date_retour_effective DATETIME NULL,
  statut VARCHAR(30) NOT NULL DEFAULT 'EN_COURS',
  notes TEXT NULL,
  -- Une seule ligne active par exemplaire : protege aussi contre les doubles emprunts.
  exemplaire_actif BIGINT UNSIGNED GENERATED ALWAYS AS
    (CASE WHEN statut = 'EN_COURS' AND date_retour_effective IS NULL THEN id_exemplaire ELSE NULL END) STORED,
  PRIMARY KEY (id_emprunt),
  UNIQUE KEY uq_emprunt_exemplaire_actif (exemplaire_actif),
  KEY ix_emprunt_utilisateur (id_utilisateur),
  CONSTRAINT fk_emprunt_exemplaire FOREIGN KEY (id_exemplaire)
    REFERENCES exemplaire_livre(id_exemplaire) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_emprunt_utilisateur FOREIGN KEY (id_utilisateur)
    REFERENCES utilisateur(id_utilisateur) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_emprunt_dates CHECK (
    date_retour_prevue >= date_emprunt AND
    (date_retour_effective IS NULL OR date_retour_effective >= date_emprunt)
  ),
  CONSTRAINT chk_emprunt_statut CHECK (statut IN ('EN_COURS','RETOURNE','EN_RETARD','PERDU','ANNULE'))
) ENGINE=InnoDB;

-- ============================================================
-- 6. PATRIMOINE : EQUIPEMENTS ET MOBILIER
-- ============================================================

CREATE TABLE equipement (
  id_equipement BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code_inventaire VARCHAR(50) NOT NULL,
  titre VARCHAR(150) NOT NULL,
  description TEXT NULL,
  date_achat DATE NULL,
  prix_achat DECIMAL(15,2) NOT NULL DEFAULT 0,
  etat VARCHAR(30) NOT NULL DEFAULT 'BON',
  statut VARCHAR(30) NOT NULL DEFAULT 'EN_SERVICE',
  id_responsable BIGINT UNSIGNED NULL,
  id_compte_achat BIGINT UNSIGNED NULL,
  reference_facture VARCHAR(100) NULL,
  garantie_jusqua DATE NULL,
  PRIMARY KEY (id_equipement),
  UNIQUE KEY uq_equipement_inventaire (code_inventaire),
  KEY ix_equipement_responsable (id_responsable),
  CONSTRAINT fk_equipement_responsable FOREIGN KEY (id_responsable)
    REFERENCES membre(id_membre) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_equipement_compte FOREIGN KEY (id_compte_achat)
    REFERENCES compte_financier(id_compte) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT chk_equipement_prix CHECK (prix_achat >= 0),
  CONSTRAINT chk_equipement_etat CHECK (etat IN ('NEUF','BON','USE','ENDOMMAGE','HORS_SERVICE')),
  CONSTRAINT chk_equipement_statut CHECK (statut IN ('EN_SERVICE','EN_REPARATION','REFORME','PERDU','VENDU'))
) ENGINE=InnoDB;

CREATE TABLE mobilier (
  id_mobilier BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code_inventaire VARCHAR(50) NOT NULL,
  titre VARCHAR(150) NOT NULL,
  description TEXT NULL,
  date_achat DATE NULL,
  prix_achat DECIMAL(15,2) NOT NULL DEFAULT 0,
  etat VARCHAR(30) NOT NULL DEFAULT 'BON',
  statut VARCHAR(30) NOT NULL DEFAULT 'EN_SERVICE',
  id_responsable BIGINT UNSIGNED NULL,
  id_compte_achat BIGINT UNSIGNED NULL,
  reference_facture VARCHAR(100) NULL,
  PRIMARY KEY (id_mobilier),
  UNIQUE KEY uq_mobilier_inventaire (code_inventaire),
  KEY ix_mobilier_responsable (id_responsable),
  CONSTRAINT fk_mobilier_responsable FOREIGN KEY (id_responsable)
    REFERENCES membre(id_membre) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT fk_mobilier_compte FOREIGN KEY (id_compte_achat)
    REFERENCES compte_financier(id_compte) ON UPDATE CASCADE ON DELETE SET NULL,
  CONSTRAINT chk_mobilier_prix CHECK (prix_achat >= 0),
  CONSTRAINT chk_mobilier_etat CHECK (etat IN ('NEUF','BON','USE','ENDOMMAGE','HORS_SERVICE')),
  CONSTRAINT chk_mobilier_statut CHECK (statut IN ('EN_SERVICE','EN_REPARATION','REFORME','PERDU','VENDU'))
) ENGINE=InnoDB;

-- Les cles etrangeres vers les biens sont ajoutees apres leur creation,
-- car operation_financiere est declaree avant les tables du patrimoine.
ALTER TABLE operation_financiere
  ADD CONSTRAINT fk_operation_equipement FOREIGN KEY (id_equipement)
    REFERENCES equipement(id_equipement) ON UPDATE CASCADE ON DELETE RESTRICT,
  ADD CONSTRAINT fk_operation_mobilier FOREIGN KEY (id_mobilier)
    REFERENCES mobilier(id_mobilier) ON UPDATE CASCADE ON DELETE RESTRICT;

CREATE TABLE affectation_bien (
  id_affectation BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  id_equipement BIGINT UNSIGNED NULL,
  id_mobilier BIGINT UNSIGNED NULL,
  lieu_affectation VARCHAR(255) NOT NULL,
  date_debut DATE NOT NULL,
  date_fin DATE NULL,
  PRIMARY KEY (id_affectation),
  KEY ix_affectation_bien_equipement (id_equipement),
  KEY ix_affectation_bien_mobilier (id_mobilier),
  CONSTRAINT fk_affectation_bien_equipement FOREIGN KEY (id_equipement)
    REFERENCES equipement(id_equipement) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_affectation_bien_mobilier FOREIGN KEY (id_mobilier)
    REFERENCES mobilier(id_mobilier) ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT chk_affectation_bien_un_seul CHECK (
    (id_equipement IS NOT NULL AND id_mobilier IS NULL) OR
    (id_equipement IS NULL AND id_mobilier IS NOT NULL)
  ),
  CONSTRAINT chk_affectation_bien_dates CHECK (date_fin IS NULL OR date_fin >= date_debut)
) ENGINE=InnoDB;

-- ============================================================
-- 7. TRIGGERS : REGLES METIER
-- ============================================================

DELIMITER $$

CREATE TRIGGER trg_membre_role_exclusif_bi
BEFORE INSERT ON membre
FOR EACH ROW
BEGIN
  IF EXISTS (SELECT 1 FROM sympathisant s WHERE s.id_utilisateur = NEW.id_utilisateur) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Une personne enregistree comme sympathisant ne peut pas etre membre simultanement.';
  END IF;
END$$

CREATE TRIGGER trg_membre_role_exclusif_bu
BEFORE UPDATE ON membre
FOR EACH ROW
BEGIN
  IF NEW.id_utilisateur <> OLD.id_utilisateur AND
     EXISTS (SELECT 1 FROM sympathisant s WHERE s.id_utilisateur = NEW.id_utilisateur) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Une personne enregistree comme sympathisant ne peut pas etre membre simultanement.';
  END IF;
END$$

CREATE TRIGGER trg_sympathisant_role_exclusif_bi
BEFORE INSERT ON sympathisant
FOR EACH ROW
BEGIN
  IF EXISTS (SELECT 1 FROM membre m WHERE m.id_utilisateur = NEW.id_utilisateur) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Une personne membre ne peut pas etre sympathisant simultanement.';
  END IF;
END$$

CREATE TRIGGER trg_sympathisant_role_exclusif_bu
BEFORE UPDATE ON sympathisant
FOR EACH ROW
BEGIN
  IF NEW.id_utilisateur <> OLD.id_utilisateur AND
     EXISTS (SELECT 1 FROM membre m WHERE m.id_utilisateur = NEW.id_utilisateur) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Une personne membre ne peut pas etre sympathisant simultanement.';
  END IF;
END$$

-- Un responsable de cellule doit etre affecte a cette cellule.
CREATE TRIGGER trg_responsabilite_cellule_bi
BEFORE INSERT ON responsabilite_cellule
FOR EACH ROW
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM affectation_cellule a
    WHERE a.id_cellule = NEW.id_cellule
      AND a.id_membre = NEW.id_membre
      AND a.date_debut <= NEW.date_debut
      AND (a.date_fin IS NULL OR a.date_fin >= NEW.date_debut)
  ) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Le responsable doit etre affecte a la cellule a la date de debut du mandat.';
  END IF;
END$$

CREATE TRIGGER trg_responsabilite_cellule_bu
BEFORE UPDATE ON responsabilite_cellule
FOR EACH ROW
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM affectation_cellule a
    WHERE a.id_cellule = NEW.id_cellule
      AND a.id_membre = NEW.id_membre
      AND a.date_debut <= NEW.date_debut
      AND (a.date_fin IS NULL OR a.date_fin >= NEW.date_debut)
  ) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Le responsable doit etre affecte a la cellule a la date de debut du mandat.';
  END IF;
END$$

-- Validation comptable : la categorie doit accepter le type de mouvement.
CREATE TRIGGER trg_operation_financiere_bi
BEFORE INSERT ON operation_financiere
FOR EACH ROW
BEGIN
  DECLARE v_type_categorie VARCHAR(20);
  SELECT type_categorie INTO v_type_categorie
    FROM categorie_financiere WHERE id_categorie = NEW.id_categorie;
  IF v_type_categorie IS NULL OR
     (v_type_categorie <> 'LES_DEUX' AND v_type_categorie <> NEW.type_operation) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Le type de la categorie financiere ne correspond pas au type de l operation.';
  END IF;
  IF NEW.statut = 'VALIDEE' AND NEW.date_validation IS NULL THEN
    SET NEW.date_validation = CURRENT_TIMESTAMP;
  END IF;
END$$

CREATE TRIGGER trg_operation_financiere_bu
BEFORE UPDATE ON operation_financiere
FOR EACH ROW
BEGIN
  DECLARE v_type_categorie VARCHAR(20);
  IF OLD.statut = 'VALIDEE' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Une operation validee est immuable. Passez une ecriture inverse pour la corriger.';
  END IF;
  SELECT type_categorie INTO v_type_categorie
    FROM categorie_financiere WHERE id_categorie = NEW.id_categorie;
  IF v_type_categorie IS NULL OR
     (v_type_categorie <> 'LES_DEUX' AND v_type_categorie <> NEW.type_operation) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Le type de la categorie financiere ne correspond pas au type de l operation.';
  END IF;
  IF NEW.statut = 'VALIDEE' AND NEW.date_validation IS NULL THEN
    SET NEW.date_validation = CURRENT_TIMESTAMP;
  END IF;
END$$

CREATE TRIGGER trg_operation_financiere_bd
BEFORE DELETE ON operation_financiere
FOR EACH ROW
BEGIN
  IF OLD.statut = 'VALIDEE' THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Une operation validee ne peut pas etre supprimee.';
  END IF;
END$$

-- Un exemplaire emprunte doit passer a EMPRUNTE ; retour = DISPONIBLE si non retire/perdu.
CREATE TRIGGER trg_emprunt_ai
AFTER INSERT ON emprunt
FOR EACH ROW
BEGIN
  IF NEW.statut = 'EN_COURS' AND NEW.date_retour_effective IS NULL THEN
    UPDATE exemplaire_livre SET statut = 'EMPRUNTE'
      WHERE id_exemplaire = NEW.id_exemplaire AND statut = 'DISPONIBLE';
    IF ROW_COUNT() = 0 THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Cet exemplaire n est pas disponible pour un nouvel emprunt.';
    END IF;
  END IF;
END$$

CREATE TRIGGER trg_emprunt_au
AFTER UPDATE ON emprunt
FOR EACH ROW
BEGIN
  IF OLD.statut = 'EN_COURS' AND
     (NEW.statut <> 'EN_COURS' OR NEW.date_retour_effective IS NOT NULL) THEN
    UPDATE exemplaire_livre SET statut = 'DISPONIBLE'
      WHERE id_exemplaire = OLD.id_exemplaire AND statut = 'EMPRUNTE';
  END IF;
  IF NEW.statut = 'EN_COURS' AND NEW.date_retour_effective IS NULL AND
     (OLD.statut <> 'EN_COURS' OR OLD.date_retour_effective IS NOT NULL OR OLD.id_exemplaire <> NEW.id_exemplaire) THEN
    UPDATE exemplaire_livre SET statut = 'EMPRUNTE'
      WHERE id_exemplaire = NEW.id_exemplaire AND statut = 'DISPONIBLE';
    IF ROW_COUNT() = 0 THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Cet exemplaire n est pas disponible pour un nouvel emprunt.';
    END IF;
  END IF;
END$$

DELIMITER ;

-- ============================================================
-- 8. VUES DE CONSULTATION (soldes et suivi budgetaire calcules)
-- ============================================================

CREATE OR REPLACE VIEW v_solde_compte AS
SELECT
  c.id_compte,
  c.libelle,
  c.devise,
  c.solde_initial +
    COALESCE(SUM(CASE
      WHEN o.statut = 'VALIDEE' AND o.type_operation = 'RECETTE' THEN o.montant
      WHEN o.statut = 'VALIDEE' AND o.type_operation = 'DEPENSE' THEN -o.montant
      ELSE 0
    END),0) AS solde_actuel
FROM compte_financier c
LEFT JOIN operation_financiere o ON o.id_compte = c.id_compte
GROUP BY c.id_compte,c.libelle,c.devise,c.solde_initial;

CREATE OR REPLACE VIEW v_suivi_budget_activite AS
SELECT
  a.id_activite, a.code_activite, a.titre,
  b.montant_previsionnel, b.montant_revise, b.devise,
  COALESCE(SUM(CASE WHEN o.statut='VALIDEE' AND o.type_operation='DEPENSE' THEN o.montant ELSE 0 END),0) AS depenses_reelles,
  COALESCE(SUM(CASE WHEN o.statut='VALIDEE' AND o.type_operation='RECETTE' THEN o.montant ELSE 0 END),0) AS recettes_reelles
FROM activite a
LEFT JOIN budget_activite b ON b.id_activite = a.id_activite
LEFT JOIN operation_financiere o ON o.id_activite = a.id_activite
GROUP BY a.id_activite,a.code_activite,a.titre,b.montant_previsionnel,b.montant_revise,b.devise;

CREATE OR REPLACE VIEW v_suivi_budget_projet AS
SELECT
  p.id_projet, p.code_projet, p.titre,
  b.montant_previsionnel, b.montant_revise, b.devise,
  COALESCE(SUM(CASE WHEN o.statut='VALIDEE' AND o.type_operation='DEPENSE' THEN o.montant ELSE 0 END),0) AS depenses_reelles,
  COALESCE(SUM(CASE WHEN o.statut='VALIDEE' AND o.type_operation='RECETTE' THEN o.montant ELSE 0 END),0) AS recettes_reelles
FROM projet p
LEFT JOIN budget_projet b ON b.id_projet = p.id_projet
LEFT JOIN operation_financiere o ON o.id_projet = p.id_projet
GROUP BY p.id_projet,p.code_projet,p.titre,b.montant_previsionnel,b.montant_revise,b.devise;

-- ============================================================
-- 9. DONNEES DE REFERENCE FINANCIERES (facultatives)
-- Decommentez et adaptez si vous souhaitez inserer ces categories.
-- ============================================================
-- INSERT INTO categorie_financiere (libelle,type_categorie) VALUES
-- ('Cotisations','RECETTE'),
-- ('Dons','RECETTE'),
-- ('Subventions','RECETTE'),
-- ('Transport','DEPENSE'),
-- ('Communication','DEPENSE'),
-- ('Fournitures','DEPENSE'),
-- ('Achat equipement','DEPENSE'),
-- ('Entretien','DEPENSE'),
-- ('Fonctionnement general','LES_DEUX');

-- ============================================================
-- FIN DU SCRIPT
-- ============================================================
