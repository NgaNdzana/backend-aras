import { PatrimoineRepository } from '../repositories/patrimoine.repository';
import { PaginationParams } from '../types/api.types';

export class PatrimoineService {
  // Equipements
  static async listEquipements(params: PaginationParams & { statut?: string; etat?: string }) {
    return await PatrimoineRepository.findAllEquipements(params);
  }

  static async getEquipementById(id: number) {
    const eq = await PatrimoineRepository.findEquipementById(id);
    if (!eq) throw new Error('Équipement introuvable.');
    return eq;
  }

  static async createEquipement(data: any) {
    const id = await PatrimoineRepository.createEquipement(data);
    return await PatrimoineRepository.findEquipementById(id);
  }

  static async updateEquipement(id: number, data: any) {
    await PatrimoineRepository.updateEquipement(id, data);
    return await PatrimoineRepository.findEquipementById(id);
  }

  static async updateEquipementStatut(id: number, statut: string) {
    await PatrimoineRepository.updateEquipementStatut(id, statut);
    return await PatrimoineRepository.findEquipementById(id);
  }

  // Mobiliers
  static async listMobiliers(params: PaginationParams & { statut?: string; etat?: string }) {
    return await PatrimoineRepository.findAllMobiliers(params);
  }

  static async getMobilierById(id: number) {
    const mob = await PatrimoineRepository.findMobilierById(id);
    if (!mob) throw new Error('Mobilier introuvable.');
    return mob;
  }

  static async createMobilier(data: any) {
    const id = await PatrimoineRepository.createMobilier(data);
    return await PatrimoineRepository.findMobilierById(id);
  }

  static async updateMobilier(id: number, data: any) {
    await PatrimoineRepository.updateMobilier(id, data);
    return await PatrimoineRepository.findMobilierById(id);
  }

  static async updateMobilierStatut(id: number, statut: string) {
    await PatrimoineRepository.updateMobilierStatut(id, statut);
    return await PatrimoineRepository.findMobilierById(id);
  }

  // Affectations
  static async listAffectations() {
    return await PatrimoineRepository.findAllAffectations();
  }

  static async createAffectation(data: any) {
    const id = await PatrimoineRepository.createAffectation(data);
    return { id_affectation: id, ...data };
  }

  static async updateAffectation(id: number, data: any) {
    await PatrimoineRepository.updateAffectation(id, data);
    return { success: true };
  }

  // Inventaire
  static async getInventaireGlobal() {
    return await PatrimoineRepository.getInventaireGlobal();
  }
}
