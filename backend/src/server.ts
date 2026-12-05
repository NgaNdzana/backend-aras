import fs from 'fs';
import path from 'path';
import app from './app';
import { env } from './config/environment';
import { testDatabaseConnection } from './config/database';
import { initializeAuthTables } from './config/initDatabase';

async function startServer() {
  try {
    // 1. Création des dossiers d'uploads nécessaires
    const uploadDirs = [
      '',
      'activites',
      'projets',
      'membres',
      'documents',
      'justificatifs'
    ];

    for (const dir of uploadDirs) {
      const fullPath = path.resolve(process.cwd(), env.UPLOAD_DIR, dir);
      if (!fs.existsSync(fullPath)) {
        fs.mkdirSync(fullPath, { recursive: true });
      }
    }

    // 2. Vérification de la connexion à MySQL
    try {
      await testDatabaseConnection();
      // 3. Initialisation des tables de sécurité et des rôles
      await initializeAuthTables();
    } catch (dbErr) {
      console.warn('⚠️ Avertissement MySQL : La connexion à la base de données a échoué.');
      console.warn('Veuillez vous assurer que le serveur MySQL est démarré et que les identifiants dans .env sont corrects.');
      console.warn(dbErr);
    }

    // 4. Démarrage du serveur HTTP Express
    app.listen(env.PORT, () => {
      console.log('====================================================');
      console.log(`🚀 Serveur Backend ARAS démarré sur le port ${env.PORT}`);
      console.log(`📡 URL API : http://localhost:${env.PORT}/api/v1`);
      console.log(`📖 Documentation Swagger : http://localhost:${env.PORT}/api/docs`);
      console.log(`🏥 Health Check : http://localhost:${env.PORT}/health`);
      console.log('====================================================');
    });
  } catch (error) {
    console.error('❌ Impossible de démarrer le backend ARAS :', error);
    process.exit(1);
  }
}

startServer();
