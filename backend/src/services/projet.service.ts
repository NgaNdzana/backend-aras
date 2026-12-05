import { ProjetRepository } from '../repositories/projet.repository';
import { PaginationParams } from '../types/api.types';

export class ProjetService {
  static async list(params: PaginationParams & { statut?: string }) {
    return await ProjetRepository.findAll(params);
  }

  static async getById(id: number) {
    const projet = await ProjetRepository.findById(id);
    if (!projet) throw new Error('Projet introuvable.');
    return projet;
  }

  static async create(data: any) {
    const id = await ProjetRepository.create(data);
    return await ProjetRepository.findById(id);
  }

  static async update(id: number, data: any) {
    await ProjetRepository.update(id, data);
    return await ProjetRepository.findById(id);
  }

  static async updateStatut(id: number, statut: string) {
    await ProjetRepository.updateStatut(id, statut);
    return await ProjetRepository.findById(id);
  }

  static async delete(id: number) {
    await ProjetRepository.delete(id);
  }

  static async addImage(id_projet: number, chemin_image: string, legende?: string | null) {
    const id = await ProjetRepository.addImage(id_projet, chemin_image, legende);
    return { id_image: id, chemin_image, legende };
  }

  static async getParticipants(id_projet: number) {
    return await ProjetRepository.getParticipants(id_projet);
  }

  static async addParticipant(id_projet: number, id_utilisateur: number, role_participant?: string | null) {
    await ProjetRepository.addParticipant(id_projet, id_utilisateur, role_participant);
    return { success: true, message: 'Participant ajouté au projet.' };
  }

  static async updateParticipant(id_projet: number, id_utilisateur: number, data: { role_participant?: string; statut_participation?: string }) {
    await ProjetRepository.updateParticipant(id_projet, id_utilisateur, data);
    return { success: true };
  }

  static async removeParticipant(id_projet: number, id_utilisateur: number) {
    await ProjetRepository.removeParticipant(id_projet, id_utilisateur);
    return { success: true, message: 'Participant retiré du projet.' };
  }

  static async getBudget(id_projet: number) {
    return await ProjetRepository.getBudget(id_projet);
  }

  static async setBudget(id_projet: number, data: any) {
    await ProjetRepository.setBudget(id_projet, data);
    return await ProjetRepository.getBudget(id_projet);
  }

  static async getFinances(id_projet: number) {
    return await ProjetRepository.getFinances(id_projet);
  }

  static async getRapport(id_projet: number) {
    const rapport = await ProjetRepository.getRapport(id_projet);
    if (!rapport) throw new Error('Projet introuvable.');
    return rapport;
  }
}
