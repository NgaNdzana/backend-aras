import jwt from 'jsonwebtoken';
import { UserTokenPayload } from '../types/api.types';

export class JwtUtils {
  private static getSecret(): string {
    return process.env.JWT_SECRET || 'aras_default_jwt_secret_change_me_in_prod';
  }

  private static getRefreshSecret(): string {
    return process.env.JWT_REFRESH_SECRET || 'aras_default_refresh_secret_change_me_in_prod';
  }

  static generateAccessToken(payload: UserTokenPayload): string {
    const expiresIn = (process.env.JWT_EXPIRES_IN || '15m') as any;
    return jwt.sign(payload, this.getSecret(), { expiresIn });
  }

  static generateRefreshToken(payload: { id_utilisateur: number; id_compte_auth: number }): string {
    const expiresIn = (process.env.JWT_REFRESH_EXPIRES_IN || '7d') as any;
    return jwt.sign(payload, this.getRefreshSecret(), { expiresIn });
  }

  static verifyAccessToken(token: string): UserTokenPayload {
    return jwt.verify(token, this.getSecret()) as UserTokenPayload;
  }

  static verifyRefreshToken(token: string): { id_utilisateur: number; id_compte_auth: number } {
    return jwt.verify(token, this.getRefreshSecret()) as { id_utilisateur: number; id_compte_auth: number };
  }
}
