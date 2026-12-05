import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { Request } from 'express';
import { env } from '../config/environment';

export function createUploader(subFolder: 'activites' | 'projets' | 'membres' | 'documents' | 'justificatifs' | 'cellules' = 'documents') {
  const targetDir = path.resolve(process.cwd(), env.UPLOAD_DIR, subFolder);

  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, targetDir);
    },
    filename: (_req, file, cb) => {
      const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
    }
  });

  const fileFilter = (_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    const allowedMime = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ];

    if (allowedMime.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Type de fichier non autorisé : ${file.mimetype}`));
    }
  };

  return multer({
    storage,
    limits: {
      fileSize: env.MAX_FILE_SIZE
    },
    fileFilter
  });
}

export const uploadActivitePhoto = createUploader('activites');
export const uploadProjetPhoto = createUploader('projets');
export const uploadMembrePhoto = createUploader('membres');
export const uploadGeneric = createUploader('documents');

// Stockage PRIVÉ (hors du dossier statique /uploads) pour les pièces
// sensibles des candidatures : CNI, CV, justificatifs de paiement.
export function createPrivateUploader(subFolder: string) {
  const targetDir = path.resolve(process.cwd(), env.PRIVATE_UPLOAD_DIR, subFolder);

  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, targetDir);
    },
    filename: (_req, file, cb) => {
      const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      const ext = path.extname(file.originalname).toLowerCase();
      cb(null, `${file.fieldname}-${uniqueSuffix}${ext}`);
    }
  });

  const fileFilter = (_req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
    const allowedMime = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ];

    if (allowedMime.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Type de fichier non autorisé : ${file.mimetype}`));
    }
  };

  return multer({
    storage,
    limits: { fileSize: env.MAX_FILE_SIZE },
    fileFilter
  });
}

export const uploadCandidaturePiece = createPrivateUploader('candidatures');
