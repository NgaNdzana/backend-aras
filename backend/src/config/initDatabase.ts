import { pool } from './database';

export async function initializeAuthTables(): Promise<void> {
  const connection = await pool.getConnection();
  try {
    // 1. Table role_systeme
    await connection.query(`
      CREATE TABLE IF NOT EXISTS role_systeme (
        id_role INT UNSIGNED NOT NULL AUTO_INCREMENT,
        code VARCHAR(50) NOT NULL,
        libelle VARCHAR(100) NOT NULL,
        description TEXT NULL,
        PRIMARY KEY (id_role),
        UNIQUE KEY uq_role_code (code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 2. Table permission
    await connection.query(`
      CREATE TABLE IF NOT EXISTS permission (
        id_permission INT UNSIGNED NOT NULL AUTO_INCREMENT,
        code VARCHAR(100) NOT NULL,
        module VARCHAR(50) NOT NULL,
        description TEXT NULL,
        PRIMARY KEY (id_permission),
        UNIQUE KEY uq_permission_code (code)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 3. Table role_permission
    await connection.query(`
      CREATE TABLE IF NOT EXISTS role_permission (
        id_role INT UNSIGNED NOT NULL,
        id_permission INT UNSIGNED NOT NULL,
        PRIMARY KEY (id_role, id_permission),
        CONSTRAINT fk_rp_role FOREIGN KEY (id_role) REFERENCES role_systeme(id_role) ON DELETE CASCADE,
        CONSTRAINT fk_rp_permission FOREIGN KEY (id_permission) REFERENCES permission(id_permission) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 4. Table compte_authentification
    await connection.query(`
      CREATE TABLE IF NOT EXISTS compte_authentification (
        id_compte_auth BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        id_utilisateur BIGINT UNSIGNED NOT NULL,
        email VARCHAR(254) NOT NULL,
        mot_de_passe VARCHAR(255) NOT NULL,
        statut VARCHAR(30) NOT NULL DEFAULT 'ACTIF',
        derniere_connexion DATETIME NULL,
        token_reinitialisation VARCHAR(255) NULL,
        expiration_reinitialisation DATETIME NULL,
        refresh_token_hash VARCHAR(255) NULL,
        date_creation DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        date_modification DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        PRIMARY KEY (id_compte_auth),
        UNIQUE KEY uq_auth_email (email),
        UNIQUE KEY uq_auth_utilisateur (id_utilisateur),
        CONSTRAINT fk_auth_utilisateur FOREIGN KEY (id_utilisateur) REFERENCES utilisateur(id_utilisateur) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 5. Table compte_role
    await connection.query(`
      CREATE TABLE IF NOT EXISTS compte_role (
        id_compte_auth BIGINT UNSIGNED NOT NULL,
        id_role INT UNSIGNED NOT NULL,
        date_attribution DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id_compte_auth, id_role),
        CONSTRAINT fk_cr_compte FOREIGN KEY (id_compte_auth) REFERENCES compte_authentification(id_compte_auth) ON DELETE CASCADE,
        CONSTRAINT fk_cr_role FOREIGN KEY (id_role) REFERENCES role_systeme(id_role) ON DELETE CASCADE
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // 6. Table journal_audit
    await connection.query(`
      CREATE TABLE IF NOT EXISTS journal_audit (
        id_journal BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        id_utilisateur BIGINT UNSIGNED NULL,
        action VARCHAR(100) NOT NULL,
        entite VARCHAR(50) NOT NULL,
        entite_id BIGINT UNSIGNED NULL,
        details JSON NULL,
        ip_adresse VARCHAR(45) NULL,
        date_action DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id_journal),
        KEY ix_audit_utilisateur (id_utilisateur),
        KEY ix_audit_entite (entite, entite_id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Rôles par défaut
    const defaultRoles = [
      ['SUPER_ADMIN', 'Super Administrateur', 'Accès complet au système'],
      ['ADMIN', 'Administrateur', 'Gestion générale de l association'],
      ['PRESIDENT', 'Président', 'Supervision et validation'],
      ['SECRETAIRE', 'Secrétaire', 'Membres, activités, projets et documents'],
      ['TRESORIER', 'Trésorier', 'Comptabilité et budgets'],
      ['RESPONSABLE_CELLULE', 'Responsable Cellule', 'Gestion de sa cellule'],
      ['RESPONSABLE_BIBLIOTHEQUE', 'Responsable Bibliothèque', 'Gestion des livres et emprunts'],
      ['MEMBRE', 'Membre', 'Accès aux informations et inscriptions'],
      ['SYMPATHISANT', 'Sympathisant', 'Accès public et fonctionnalités autorisées']
    ];

    for (const [code, libelle, desc] of defaultRoles) {
      await connection.query(
        `INSERT IGNORE INTO role_systeme (code, libelle, description) VALUES (?, ?, ?)`,
        [code, libelle, desc]
      );
    }

    console.log('[DB] Tables de sécurité et rôles ARAS initialisés avec succès.');
  } catch (err) {
    console.warn('[DB] Avertissement lors de l initialisation des tables de sécurité :', err);
  } finally {
    connection.release();
  }
}
