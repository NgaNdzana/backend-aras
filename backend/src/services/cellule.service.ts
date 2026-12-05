import { CelluleRepository } from '../repositories/cellule.repository';
import { PaginationParams } from '../types/api.types';
import { pool } from '../config/database';
import { RowDataPacket } from 'mysql2';

export class CelluleService {
  static async list(params: PaginationParams & { statut?: string }) {
    return await CelluleRepository.findAll(params);
  }

  static async getById(id: number) {
    const cellule = await CelluleRepository.findById(id);
    if (!cellule) throw new Error('Cellule introuvable.');
    return cellule;
  }

  static async create(data: any) {
    const id = await CelluleRepository.create(data);
    return await CelluleRepository.findById(id);
  }

  static async update(id: number, data: any) {
    await CelluleRepository.update(id, data);
    return await CelluleRepository.findById(id);
  }

  static async updateStatut(id: number, statut: string) {
    await CelluleRepository.updateStatut(id, statut);
    return await CelluleRepository.findById(id);
  }

  static async getMembres(id_cellule: number) {
    return await CelluleRepository.getMembres(id_cellule);
  }

  static async affecterMembre(data: { id_cellule: number; id_membre: number; fonction?: string | null; date_debut: string; date_fin?: string | null }) {
    const id = await CelluleRepository.affecterMembre(data);
    return { id_affectation: id, ...data };
  }

  static async updateAffectation(id_cellule: number, id_membre: number, data: { fonction?: string; date_fin?: string | null }) {
    await CelluleRepository.updateAffectation(id_cellule, id_membre, data);
    return { success: true };
  }

  static async terminerAffectation(id_cellule: number, id_membre: number) {
    await CelluleRepository.terminerAffectation(id_cellule, id_membre);
    return { success: true };
  }

  static async getResponsables(id_cellule: number) {
    return await CelluleRepository.getResponsables(id_cellule);
  }

  static async nommerResponsable(data: { id_cellule: number; id_membre: number; date_debut: string; date_fin?: string | null }) {
    // Vérification de la règle métier : Le responsable doit être affecté à la cellule à la date de début du mandat
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT 1 FROM affectation_cellule
       WHERE id_cellule = ? AND id_membre = ? AND date_debut <= ? AND (date_fin IS NULL OR date_fin >= ?)`,
      [data.id_cellule, data.id_membre, data.date_debut, data.date_debut]
    );
    if (!rows.length) {
      throw new Error('Le responsable doit être affecté à la cellule à la date de début du mandat.');
    }

    const id = await CelluleRepository.nommerResponsable(data);
    return { id_responsabilite: id, ...data };
  }
}
