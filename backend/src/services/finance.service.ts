import { FinanceRepository } from '../repositories/finance.repository';
import { PaginationParams } from '../types/api.types';
import { pool } from '../config/database';
import { RowDataPacket } from 'mysql2';

export class FinanceService {
  // Comptes
  static async listComptes() {
    return await FinanceRepository.findAllComptes();
  }

  static async getCompteById(id: number) {
    const compte = await FinanceRepository.findCompteById(id);
    if (!compte) throw new Error('Compte financier introuvable.');
    return compte;
  }

  static async createCompte(data: any) {
    const id = await FinanceRepository.createCompte(data);
    return await FinanceRepository.findCompteById(id);
  }

  static async updateCompte(id: number, data: any) {
    await FinanceRepository.updateCompte(id, data);
    return await FinanceRepository.findCompteById(id);
  }

  static async getSoldeCompte(id: number) {
    const solde = await FinanceRepository.getSoldeCompte(id);
    if (!solde) throw new Error('Compte financier introuvable.');
    return solde;
  }

  // Categories
  static async listCategories() {
    return await FinanceRepository.findAllCategories();
  }

  static async createCategorie(data: any) {
    const id = await FinanceRepository.createCategorie(data);
    return { id_categorie: id, ...data };
  }

  static async updateCategorie(id: number, data: any) {
    await FinanceRepository.updateCategorie(id, data);
    return { id_categorie: id, ...data };
  }

  // Operations
  static async listOperations(params: PaginationParams & {
    id_compte?: number;
    id_categorie?: number;
    type_operation?: string;
    statut?: string;
    date_debut?: string;
    date_fin?: string;
  }) {
    return await FinanceRepository.findAllOperations(params);
  }

  static async getOperationById(id: number) {
    const op = await FinanceRepository.findOperationById(id);
    if (!op) throw new Error('Opération financière introuvable.');
    return op;
  }

  static async createOperation(data: any, userId?: number | null) {
    // Vérification de compatibilité de catégorie
    const [catRows] = await pool.query<RowDataPacket[]>(
      `SELECT type_categorie FROM categorie_financiere WHERE id_categorie = ?`,
      [data.id_categorie]
    );
    if (!catRows.length) throw new Error('Catégorie financière introuvable.');

    const typeCat = catRows[0].type_categorie;
    if (typeCat !== 'LES_DEUX' && typeCat !== data.type_operation) {
      throw new Error(`La catégorie sélectionnée n'accepte pas ce type de mouvement (Attendu: ${typeCat}).`);
    }

    const id = await FinanceRepository.createOperation({
      ...data,
      cree_par: userId
    });
    return await FinanceRepository.findOperationById(id);
  }

  static async validerOperation(id: number) {
    const op = await FinanceRepository.findOperationById(id);
    if (!op) throw new Error('Opération financière introuvable.');
    if (op.statut === 'VALIDEE') throw new Error('Cette opération est déjà validée.');

    await FinanceRepository.validerOperation(id);
    return await FinanceRepository.findOperationById(id);
  }

  static async annulerOperation(id: number, motifs: string, userId?: number | null) {
    const idInverse = await FinanceRepository.annulerOperation(id, motifs, userId);
    return {
      message: 'Opération annulée avec succès. Une contre-passation a été enregistrée.',
      id_operation_inverse: idInverse
    };
  }

  // Rapports & Budgets
  static async getSuiviBudgetsActivites() {
    return await FinanceRepository.getSuiviBudgetsActivites();
  }

  static async getSuiviBudgetsProjets() {
    return await FinanceRepository.getSuiviBudgetsProjets();
  }

  static async getSyntheseRecettesDepenses(annee?: number) {
    return await FinanceRepository.getSyntheseRecettesDepenses(annee);
  }

  static async getEtatTresorerie() {
    return await FinanceRepository.getEtatTresorerie();
  }
}
