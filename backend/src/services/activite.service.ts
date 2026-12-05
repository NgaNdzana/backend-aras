import { ActiviteRepository } from '../repositories/activite.repository';
import { NotificationService } from './notification.service';
import { PaginationParams } from '../types/api.types';

export class ActiviteService {
  static async list(params: PaginationParams & { statut?: string }) {
    return await ActiviteRepository.findAll(params);
  }

  static async listPublic(params: PaginationParams) {
    return await ActiviteRepository.findAll({ ...params, publicOnly: true });
  }

  static async listAVenir(params: PaginationParams) {
    return await ActiviteRepository.findAll({ ...params, aVenir: true });
  }

  static async listTerminees(params: PaginationParams) {
    return await ActiviteRepository.findAll({ ...params, terminee: true });
  }

  static async getById(id: number) {
    const act = await ActiviteRepository.findById(id);
    if (!act) throw new Error('Activité introuvable.');
    return act;
  }

  static async create(data: any) {
    const id = await ActiviteRepository.create(data);
    return await ActiviteRepository.findById(id);
  }

  static async update(id: number, data: any) {
    const existing = await ActiviteRepository.findById(id);
    if (!existing) throw new Error('Activité introuvable.');

    if (existing.statut === 'TERMINEE' && data.statut !== 'TERMINEE') {
      // Vérification règle métier : modification d'activité terminée
    }

    await ActiviteRepository.update(id, data);
    return await ActiviteRepository.findById(id);
  }

  static async updateStatut(id: number, statut: string) {
    await ActiviteRepository.updateStatut(id, statut);
    return await ActiviteRepository.findById(id);
  }

  static async delete(id: number) {
    await ActiviteRepository.delete(id);
  }

  static async addImage(id_activite: number, chemin_image: string, legende?: string | null) {
    const id = await ActiviteRepository.addImage(id_activite, chemin_image, legende);
    return { id_image: id, chemin_image, legende };
  }

  static async getImages(id_activite: number) {
    return await ActiviteRepository.getImages(id_activite);
  }

  static async deleteImage(id_activite: number, id_image: number) {
    await ActiviteRepository.deleteImage(id_activite, id_image);
  }

  static async getParticipants(id_activite: number) {
    return await ActiviteRepository.getParticipants(id_activite);
  }

  static async addParticipant(id_activite: number, id_utilisateur: number) {
    const activity = await ActiviteRepository.findById(id_activite);
    if (!activity) throw Object.assign(new Error('Activité introuvable.'), { statusCode: 404 });
    if (!['PLANIFIEE', 'EN_COURS'].includes(activity.statut)) {
      throw Object.assign(new Error('Les inscriptions sont fermées pour cette activité.'), { statusCode: 409 });
    }
    await ActiviteRepository.addParticipant(id_activite, id_utilisateur);
    void NotificationService.notifyUserById(
      id_utilisateur,
      `Inscription confirmée - ${activity.titre}`,
      `Votre inscription à l'activité « ${activity.titre} » du ${new Date(activity.date_debut).toLocaleString('fr-FR')} (${activity.lieu || 'lieu à confirmer'}) a bien été enregistrée.`
    );
    return { success: true, message: 'Inscription enregistrée.' };
  }

  static async removeParticipant(id_activite: number, id_utilisateur: number, isStaff = false) {
    const activity = await ActiviteRepository.findById(id_activite);
    if (!activity) throw Object.assign(new Error('Activité introuvable.'), { statusCode: 404 });
    if (!isStaff) {
      if (['TERMINEE', 'ANNULEE'].includes(activity.statut)) {
        throw Object.assign(new Error('Cette inscription ne peut plus être annulée.'), { statusCode: 409 });
      }
      if (new Date(activity.date_debut) <= new Date()) {
        throw Object.assign(new Error('L\'activité a déjà commencé : l\'annulation n\'est plus possible.'), { statusCode: 409 });
      }
    }
    await ActiviteRepository.removeParticipant(id_activite, id_utilisateur);
    return { success: true, message: 'Inscription annulée.' };
  }

  static async listInscriptionsUtilisateur(id_utilisateur: number) {
    return await ActiviteRepository.findInscriptionsUtilisateur(id_utilisateur);
  }

  static async updatePresence(id_activite: number, id_utilisateur: number, statut: string) {
    await ActiviteRepository.updatePresence(id_activite, id_utilisateur, statut);
    return { success: true };
  }

  static async getBudget(id_activite: number) {
    return await ActiviteRepository.getBudget(id_activite);
  }

  static async setBudget(id_activite: number, data: any) {
    await ActiviteRepository.setBudget(id_activite, data);
    return await ActiviteRepository.getBudget(id_activite);
  }

  static async getFinances(id_activite: number) {
    return await ActiviteRepository.getFinances(id_activite);
  }

  static async getRapport(id_activite: number) {
    const rapport = await ActiviteRepository.getRapport(id_activite);
    if (!rapport) throw new Error('Activité introuvable.');
    return rapport;
  }
}
