import { BibliothequeRepository } from '../repositories/bibliotheque.repository';
import { PaginationParams } from '../types/api.types';

export class BibliothequeService {
  // Bibliotheques
  static async listBibliotheques() {
    return await BibliothequeRepository.findAllBibliotheques();
  }

  static async getBibliothequeById(id: number) {
    const biblio = await BibliothequeRepository.findBibliothequeById(id);
    if (!biblio) throw new Error('Bibliothèque introuvable.');
    return biblio;
  }

  static async createBibliotheque(data: any) {
    const id = await BibliothequeRepository.createBibliotheque(data);
    return await BibliothequeRepository.findBibliothequeById(id);
  }

  static async updateBibliotheque(id: number, data: any) {
    await BibliothequeRepository.updateBibliotheque(id, data);
    return await BibliothequeRepository.findBibliothequeById(id);
  }

  static async getHoraires(id_bibliotheque: number) {
    return await BibliothequeRepository.getHoraires(id_bibliotheque);
  }

  static async setHoraire(id_bibliotheque: number, data: any) {
    await BibliothequeRepository.setHoraire(id_bibliotheque, data);
    return await BibliothequeRepository.getHoraires(id_bibliotheque);
  }

  static async getResponsables(id_bibliotheque: number) {
    return await BibliothequeRepository.getResponsables(id_bibliotheque);
  }

  static async nommerResponsable(data: any) {
    const id = await BibliothequeRepository.nommerResponsable(data);
    return { id_responsabilite: id, ...data };
  }

  // Documents & Livres
  static async listDocuments(params: PaginationParams & { type_document?: string; id_bibliotheque?: number }) {
    return await BibliothequeRepository.findAllDocuments(params);
  }

  static async getDocumentById(id: number) {
    const doc = await BibliothequeRepository.findDocumentById(id);
    if (!doc) throw new Error('Document introuvable.');
    return doc;
  }

  static async createDocument(data: any) {
    const id = await BibliothequeRepository.createDocument(data);
    return await BibliothequeRepository.findDocumentById(id);
  }

  static async updateDocument(id: number, data: any) {
    await BibliothequeRepository.updateDocument(id, data);
    return await BibliothequeRepository.findDocumentById(id);
  }

  static async deleteDocument(id: number) {
    await BibliothequeRepository.deleteDocument(id);
  }

  static async searchCatalog(query: string) {
    return await BibliothequeRepository.findAllDocuments({ search: query, limit: 50 });
  }

  static async listLivres(params: PaginationParams) {
    return await BibliothequeRepository.findAllDocuments({ ...params, type_document: 'LIVRE' });
  }

  // Emprunts
  static async listEmprunts(params: PaginationParams & { statut?: string }) {
    return await BibliothequeRepository.findAllEmprunts(params);
  }

  static async getEmpruntById(id: number) {
    const emp = await BibliothequeRepository.findEmpruntById(id);
    if (!emp) throw new Error('Emprunt introuvable.');
    return emp;
  }

  static async createEmprunt(data: { id_exemplaire: number; id_utilisateur: number; date_retour_prevue: string; notes?: string | null }) {
    const id = await BibliothequeRepository.createEmprunt(data);
    return await BibliothequeRepository.findEmpruntById(id);
  }

  static async enregistrerRetour(id: number, data: any) {
    await BibliothequeRepository.enregistrerRetour(id, data);
    return await BibliothequeRepository.findEmpruntById(id);
  }

  static async getEmpruntsEnRetard(params: PaginationParams) {
    return await BibliothequeRepository.findAllEmprunts({ ...params, enRetard: true });
  }

  static async getEmpruntsUtilisateur(id_utilisateur: number, params: PaginationParams) {
    return await BibliothequeRepository.findAllEmprunts({ ...params, id_utilisateur });
  }

  static async getExemplairesDisponibles() {
    return await BibliothequeRepository.getExemplairesDisponibles();
  }
}
