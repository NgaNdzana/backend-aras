import express, { Request, Response } from 'express';
import cookieParser from 'cookie-parser';
import path from 'path';
import swaggerUi from 'swagger-ui-express';
import swaggerJsdoc from 'swagger-jsdoc';

import { corsMiddleware } from './config/cors';
import { helmetMiddleware, apiLimiter } from './config/security';
import { errorHandler } from './middlewares/error.middleware';
import routes from './routes';
import { env } from './config/environment';

const app = express();

// Middlewares de sécurité et de base
app.use(helmetMiddleware);
app.use(corsMiddleware);
app.use(cookieParser());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Limitation de débit générale
app.use('/api', apiLimiter);

// Dossier public pour les uploads
app.use('/uploads', express.static(path.resolve(process.cwd(), env.UPLOAD_DIR)));

// Documentation Swagger
const swaggerOptions: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'ARAS API REST',
      version: '1.0.0',
      description: 'API REST pour l Association Retour Aux Sources (ARAS)'
    },
    servers: [
      {
        url: `http://localhost:${env.PORT}/api/v1`,
        description: 'Serveur local de développement'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Jeton d accès obtenu via POST /auth/login (champ data.tokens.accessToken)'
        }
      },
      schemas: {
        Error: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string' },
            error: {
              type: 'object',
              properties: {
                code: { type: 'string' }
              }
            }
          }
        },
        Utilisateur: {
          type: 'object',
          properties: {
            id_utilisateur: { type: 'integer' },
            id_compte_auth: { type: 'integer' },
            email: { type: 'string', format: 'email' },
            nom: { type: 'string' },
            prenom: { type: 'string' },
            photo: { type: 'string', nullable: true },
            telephone: { type: 'string', nullable: true },
            roles: { type: 'array', items: { type: 'string' } },
            permissions: { type: 'array', items: { type: 'string' } }
          }
        },
        LoginResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string', example: 'Connexion réussie.' },
            data: {
              type: 'object',
              properties: {
                user: { $ref: '#/components/schemas/Utilisateur' },
                tokens: {
                  type: 'object',
                  properties: {
                    accessToken: { type: 'string', description: 'Jeton JWT à utiliser dans le bouton Authorize' },
                    refreshToken: { type: 'string' },
                    expiresIn: { type: 'string' }
                  }
                }
              }
            }
          }
        },
        CompteAdmin: {
          type: 'object',
          properties: {
            id_compte_auth: { type: 'integer' },
            id_utilisateur: { type: 'integer' },
            email: { type: 'string', format: 'email' },
            statut: { type: 'string', enum: ['ACTIF', 'INACTIF', 'SUSPENDU'] },
            derniere_connexion: { type: 'string', format: 'date-time', nullable: true },
            date_creation: { type: 'string', format: 'date-time' },
            nom: { type: 'string' },
            prenom: { type: 'string' },
            telephone: { type: 'string', nullable: true },
            photo: { type: 'string', nullable: true },
            roles: { type: 'array', items: { type: 'string' }, example: ['ADMIN'] }
          }
        },
        RoleSysteme: {
          type: 'object',
          properties: {
            id_role: { type: 'integer' },
            code: { type: 'string', example: 'SECRETAIRE' },
            libelle: { type: 'string', example: 'Secrétaire' },
            description: { type: 'string', nullable: true }
          }
        },
        Permission: {
          type: 'object',
          properties: {
            id_permission: { type: 'integer' },
            code: { type: 'string', example: 'MEMBRES_READ' },
            libelle: { type: 'string', nullable: true },
            module: { type: 'string', nullable: true, example: 'MEMBRES' }
          }
        },
        JournalAudit: {
          type: 'object',
          properties: {
            id_journal: { type: 'integer' },
            id_utilisateur: { type: 'integer', nullable: true },
            utilisateur_nom: { type: 'string', nullable: true },
            action: { type: 'string', example: 'LOGIN_SUCCESS' },
            entite: { type: 'string', nullable: true, example: 'compte_authentification' },
            entite_id: { type: 'integer', nullable: true },
            details: { type: 'string', nullable: true, description: 'JSON sérialisé' },
            ip_adresse: { type: 'string', nullable: true },
            date_action: { type: 'string', format: 'date-time' }
          }
        }
      }
    }
  },
  apis: ['./src/routes/*.ts', './dist/routes/*.js']
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  swaggerOptions: {
    persistAuthorization: true
  }
}));

// Montage de l'API REST v1
app.use('/api/v1', routes);

// Route de vérification de santé (health check)
app.get('/health', (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    status: 'UP',
    database: env.DB_NAME,
    timestamp: new Date().toISOString()
  });
});

// Gestion des routes introuvables (404)
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    message: 'Route introuvable sur le serveur ARAS.',
    error: {
      code: 'ROUTE_NOT_FOUND'
    }
  });
});

// Middleware centralisé des erreurs
app.use(errorHandler);

export default app;
