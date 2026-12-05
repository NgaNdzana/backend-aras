import { UtilisateurRepository } from '../repositories/utilisateur.repository';
import { PasswordUtils } from '../utils/password';
import { pool } from '../config/database';
import { RowDataPacket } from 'mysql2';

export class UtilisateurService {
  static async getById(id: number) {
    const user = await UtilisateurRepository.findById(id);
    if (!user) throw new Error('Utilisateur introuvable.');
    return user;
  }

  static async updateProfil(id: number, data: any) {
    await UtilisateurRepository.updateProfil(id, data);
    return await UtilisateurRepository.findById(id);
  }

  static async updateCoordonnees(id: number, data: { telephone?: string; adresse?: string; email?: string }) {
    await UtilisateurRepository.updateProfil(id, data);
    return await UtilisateurRepository.findById(id);
  }

  static async updatePassword(id_utilisateur: number, nouveau_mot_de_passe: string) {
    const [rows] = await pool.query<RowDataPacket[]>(
      `SELECT id_compte_auth FROM compte_authentification WHERE id_utilisateur = ?`,
      [id_utilisateur]
    );
    if (!rows.length) throw new Error('Compte utilisateur introuvable.');

    const hashedPassword = await PasswordUtils.hash(nouveau_mot_de_passe);
    await UtilisateurRepository.updatePassword(rows[0].id_compte_auth, hashedPassword);
  }
}
