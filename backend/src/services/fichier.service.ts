import fs from 'fs';
import path from 'path';
import { env } from '../config/environment';

export class FichierService {
  static getFileInfo(filename: string, subfolder: string = '') {
    const fullPath = path.resolve(process.cwd(), env.UPLOAD_DIR, subfolder, filename);
    if (!fs.existsSync(fullPath)) {
      throw new Error('Fichier introuvable sur le serveur.');
    }
    const stats = fs.statSync(fullPath);
    return {
      filename,
      subfolder,
      path: fullPath,
      size: stats.size,
      mtime: stats.mtime
    };
  }

  static getFilePath(filename: string, subfolder: string = ''): string {
    const fullPath = path.resolve(process.cwd(), env.UPLOAD_DIR, subfolder, filename);
    if (!fs.existsSync(fullPath)) {
      throw new Error('Fichier introuvable sur le serveur.');
    }
    return fullPath;
  }

  static deleteFile(filename: string, subfolder: string = ''): void {
    const fullPath = path.resolve(process.cwd(), env.UPLOAD_DIR, subfolder, filename);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  }
}
