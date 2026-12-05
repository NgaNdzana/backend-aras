import { Request, Response, NextFunction } from 'express';
import { BibliothequeService } from '../services/bibliotheque.service';
import { ResponseUtils } from '../utils/response';

export class BibliothequeController {
  // Bibliotheques
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const biblios = await BibliothequeService.listBibliotheques();
      return ResponseUtils.success(res, biblios, 'Liste des bibliothèques récupérée.');
    } catch (err) {
      next(err);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const biblio = await BibliothequeService.getBibliothequeById(id);
      return ResponseUtils.success(res, biblio, 'Détails de la bibliothèque récupérés.');
    } catch (err) {
      next(err);
    }
  }

  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const biblio = await BibliothequeService.createBibliotheque(req.body);
      return ResponseUtils.created(res, biblio, 'Bibliothèque créée avec succès.');
    } catch (err) {
      next(err);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const biblio = await BibliothequeService.updateBibliotheque(id, req.body);
      return ResponseUtils.success(res, biblio, 'Bibliothèque mise à jour.');
    } catch (err) {
      next(err);
    }
  }

  static async getHoraires(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const horaires = await BibliothequeService.getHoraires(id);
      return ResponseUtils.success(res, horaires, 'Horaires récupérés.');
    } catch (err) {
      next(err);
    }
  }

  static async setHoraire(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const horaires = await BibliothequeService.setHoraire(id, req.body);
      return ResponseUtils.success(res, horaires, 'Horaires mis à jour.');
    } catch (err) {
      next(err);
    }
  }

  static async getResponsables(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const resp = await BibliothequeService.getResponsables(id);
      return ResponseUtils.success(res, resp, 'Responsables récupérés.');
    } catch (err) {
      next(err);
    }
  }

  static async nommerResponsable(req: Request, res: Response, next: NextFunction) {
    try {
      const id_bibliotheque = Number(req.params.id);
      const result = await BibliothequeService.nommerResponsable({ id_bibliotheque, ...req.body });
      return ResponseUtils.created(res, result, 'Responsable nommé.');
    } catch (err) {
      next(err);
    }
  }

  // Documents
  static async listDocuments(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await BibliothequeService.listDocuments(req.query as any);
      return ResponseUtils.paginated(res, result.items, result.total, result.page, result.limit, 'Documents récupérés.');
    } catch (err) {
      next(err);
    }
  }

  static async getDocumentById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const doc = await BibliothequeService.getDocumentById(id);
      return ResponseUtils.success(res, doc, 'Document récupéré.');
    } catch (err) {
      next(err);
    }
  }

  static async createDocument(req: Request, res: Response, next: NextFunction) {
    try {
      const doc = await BibliothequeService.createDocument(req.body);
      return ResponseUtils.created(res, doc, 'Document créé avec succès.');
    } catch (err) {
      next(err);
    }
  }

  static async updateDocument(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const doc = await BibliothequeService.updateDocument(id, req.body);
      return ResponseUtils.success(res, doc, 'Document mis à jour.');
    } catch (err) {
      next(err);
    }
  }

  static async deleteDocument(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      await BibliothequeService.deleteDocument(id);
      return ResponseUtils.noContent(res);
    } catch (err) {
      next(err);
    }
  }

  static async search(req: Request, res: Response, next: NextFunction) {
    try {
      const query = String(req.query.q || '');
      const result = await BibliothequeService.searchCatalog(query);
      return ResponseUtils.paginated(res, result.items, result.total, result.page, result.limit, 'Résultats de recherche.');
    } catch (err) {
      next(err);
    }
  }

  static async listLivres(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await BibliothequeService.listLivres(req.query as any);
      return ResponseUtils.paginated(res, result.items, result.total, result.page, result.limit, 'Livres récupérés.');
    } catch (err) {
      next(err);
    }
  }

  // Emprunts
  static async listEmprunts(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await BibliothequeService.listEmprunts(req.query as any);
      return ResponseUtils.paginated(res, result.items, result.total, result.page, result.limit, 'Emprunts récupérés.');
    } catch (err) {
      next(err);
    }
  }

  static async getEmpruntById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const emp = await BibliothequeService.getEmpruntById(id);
      return ResponseUtils.success(res, emp, 'Détails de l emprunt.');
    } catch (err) {
      next(err);
    }
  }

  static async createEmprunt(req: Request, res: Response, next: NextFunction) {
    try {
      const emp = await BibliothequeService.createEmprunt(req.body);
      return ResponseUtils.created(res, emp, 'Emprunt enregistré avec succès.');
    } catch (err) {
      next(err);
    }
  }

  static async retourEmprunt(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const emp = await BibliothequeService.enregistrerRetour(id, req.body);
      return ResponseUtils.success(res, emp, 'Retour d emprunt enregistré.');
    } catch (err) {
      next(err);
    }
  }

  static async getEmpruntsEnRetard(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await BibliothequeService.getEmpruntsEnRetard(req.query as any);
      return ResponseUtils.paginated(res, result.items, result.total, result.page, result.limit, 'Emprunts en retard.');
    } catch (err) {
      next(err);
    }
  }

  static async getEmpruntsUtilisateur(req: Request, res: Response, next: NextFunction) {
    try {
      const id = Number(req.params.id);
      const result = await BibliothequeService.getEmpruntsUtilisateur(id, req.query as any);
      return ResponseUtils.paginated(res, result.items, result.total, result.page, result.limit, 'Historique des emprunts utilisateur.');
    } catch (err) {
      next(err);
    }
  }

  static async getExemplairesDisponibles(req: Request, res: Response, next: NextFunction) {
    try {
      const ex = await BibliothequeService.getExemplairesDisponibles();
      return ResponseUtils.success(res, ex, 'Exemplaires disponibles récupérés.');
    } catch (err) {
      next(err);
    }
  }
}
