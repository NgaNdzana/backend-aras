import { Request, Response, NextFunction } from 'express';
import { FichierService } from '../services/fichier.service';
import { ResponseUtils } from '../utils/response';

export class FichierController {
  static async upload(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.file) {
        return ResponseUtils.error(res, 'Aucun fichier reçu.', 400);
      }
      return ResponseUtils.created(res, {
        filename: req.file.filename,
        originalName: req.file.originalname,
        size: req.file.size,
        mimetype: req.file.mimetype,
        url: `/uploads/${req.file.filename}`
      }, 'Fichier téléversé avec succès.');
    } catch (err) {
      next(err);
    }
  }

  static async getInfo(req: Request, res: Response, next: NextFunction) {
    try {
      const filename = req.params.id;
      const subfolder = (req.query.subfolder as string) || '';
      const info = FichierService.getFileInfo(filename, subfolder);
      return ResponseUtils.success(res, info, 'Informations du fichier.');
    } catch (err) {
      next(err);
    }
  }

  static async download(req: Request, res: Response, next: NextFunction) {
    try {
      const filename = req.params.id;
      const subfolder = (req.query.subfolder as string) || '';
      const filePath = FichierService.getFilePath(filename, subfolder);
      return res.download(filePath);
    } catch (err) {
      next(err);
    }
  }

  static async delete(req: Request, res: Response, next: NextFunction) {
    try {
      const filename = req.params.id;
      const subfolder = (req.query.subfolder as string) || '';
      FichierService.deleteFile(filename, subfolder);
      return ResponseUtils.success(res, null, 'Fichier supprimé avec succès.');
    } catch (err) {
      next(err);
    }
  }
}
