import { MembreRepository } from '../repositories/membre.repository';
import { UtilisateurRepository } from '../repositories/utilisateur.repository';
import { PaginationParams } from '../types/api.types';
import { pool } from '../config/database';
import { RowDataPacket } from 'mysql2';

export class MembreService {
  // ------------------------------------------------------------
  // MEMBRES
  // ------------------------------------------------------------
  static async listMembres(params: PaginationParams & { statut?: string }) {
    return await MembreRepository.findAllMembres(params);
  }

  static async getMembreById(id: number) {
    const membre = await MembreRepository.findMembreById(id);
    if (!membre) throw new Error('Membre introuvable.');
    return membre;
  }

  static async getMembreByUserId(id_utilisateur: number) {
    return await MembreRepository.findMembreByUserId(id_utilisateur);
  }

  static async createMembre(data: any) {
    // Vérifier si un sympathisant existe avec le même email ou même personne
    if (data.email) {
      const existingUser = await UtilisateurRepository.findByEmail(data.email);
      if (existingUser) {
        const [symp] = await pool.query<RowDataPacket[]>(
          `SELECT * FROM sympathisant WHERE id_utilisateur = ?`,
          [existingUser.id_utilisateur]
        );
        if (symp.length) {
          throw new Error('Une personne enregistrée comme sympathisant ne peut pas être membre simultanément. Utilisez la conversion.');
        }
      }
    }

    const userId = await UtilisateurRepository.create({
      nom: data.nom,
      prenom: data.prenom,
      date_naissance: data.date_naissance,
      sexe: data.sexe,
      email: data.email,
      telephone: data.telephone,
      adresse: data.adresse,
      profession: data.profession,
      photo: data.photo
    });

    const membreId = await MembreRepository.createMembre({
      id_utilisateur: userId,
      matricule: data.matricule,
      date_adhesion: data.date_adhesion,
      statut: data.statut || 'ACTIF',
      date_fin_adhesion: data.date_fin_adhesion
    });

    return await MembreRepository.findMembreById(membreId);
  }

  static async updateMembre(id: number, data: any) {
    const membre = await MembreRepository.findMembreById(id);
    if (!membre) throw new Error('Membre introuvable.');

    await UtilisateurRepository.updateProfil(membre.id_utilisateur, data);
    await MembreRepository.updateMembre(id, data);
    return await MembreRepository.findMembreById(id);
  }

  static async updateStatut(id: number, statut: string) {
    await MembreRepository.updateStatut(id, statut);
    return await MembreRepository.findMembreById(id);
  }

  static async getActivites(id_membre: number) {
    return await MembreRepository.getActivitesMembre(id_membre);
  }

  static async getProjets(id_membre: number) {
    return await MembreRepository.getProjetsMembre(id_membre);
  }

  static async getCellules(id_membre: number) {
    return await MembreRepository.getCellulesMembre(id_membre);
  }

  static async updatePhoto(id_membre: number, photoUrl: string) {
    const membre = await MembreRepository.findMembreById(id_membre);
    if (!membre) throw new Error('Membre introuvable.');

    await pool.query(`UPDATE profil SET photo = ? WHERE id_utilisateur = ?`, [photoUrl, membre.id_utilisateur]);
    return await MembreRepository.findMembreById(id_membre);
  }

  // ------------------------------------------------------------
  // SYMPATHISANTS
  // ------------------------------------------------------------
  static async listSympathisants(params: PaginationParams & { statut?: string }) {
    return await MembreRepository.findAllSympathisants(params);
  }

  static async getSympathisantById(id: number) {
    const sympathisant = await MembreRepository.findSympathisantById(id);
    if (!sympathisant) throw new Error('Sympathisant introuvable.');
    return sympathisant;
  }

  static async getSympathisantByUserId(id_utilisateur: number) {
    return await MembreRepository.findSympathisantByUserId(id_utilisateur);
  }

  static async createSympathisant(data: any) {
    if (data.email) {
      const existingUser = await UtilisateurRepository.findByEmail(data.email);
      if (existingUser) {
        const [mem] = await pool.query<RowDataPacket[]>(
          `SELECT * FROM membre WHERE id_utilisateur = ?`,
          [existingUser.id_utilisateur]
        );
        if (mem.length) {
          throw new Error('Une personne enregistrée comme membre ne peut pas être sympathisant simultanément.');
        }
      }
    }

    const userId = await UtilisateurRepository.create({
      nom: data.nom,
      prenom: data.prenom,
      date_naissance: data.date_naissance,
      sexe: data.sexe,
      email: data.email,
      telephone: data.telephone,
      adresse: data.adresse,
      profession: data.profession
    });

    const sympId = await MembreRepository.createSympathisant(userId, data.date_inscription);
    return await MembreRepository.findSympathisantById(sympId);
  }

  static async updateSympathisant(id: number, data: any) {
    const sympathisant = await MembreRepository.findSympathisantById(id);
    if (!sympathisant) throw new Error('Sympathisant introuvable.');

    await UtilisateurRepository.updateProfil(sympathisant.id_utilisateur, data);
    return await MembreRepository.findSympathisantById(id);
  }

  static async updateStatutSympathisant(id: number, statut: string) {
    await pool.query(`UPDATE sympathisant SET statut = ? WHERE id_sympathisant = ?`, [statut, id]);
    return await MembreRepository.findSympathisantById(id);
  }

  static async convertSympathisantToMembre(id_sympathisant: number, matricule: string, date_adhesion: string) {
    const membreId = await MembreRepository.convertSympathisantToMembre(id_sympathisant, matricule, date_adhesion);
    return await MembreRepository.findMembreById(membreId);
  }
}
