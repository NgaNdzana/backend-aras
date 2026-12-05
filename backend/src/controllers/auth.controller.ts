import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/auth.service';
import { ResponseUtils } from '../utils/response';

export class AuthController {
  static async register(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await AuthService.register(req.body);
      return ResponseUtils.created(res, result, 'Compte sympathisant créé. Vous pouvez vous connecter.');
    } catch (err) {
      next(err);
    }
  }

  static async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, mot_de_passe } = req.body;
      const ip_adresse = req.ip || req.socket.remoteAddress;
      const result = await AuthService.login(email, mot_de_passe, ip_adresse);

      // Refresh token en cookie HttpOnly
      res.cookie('refreshToken', result.tokens.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000
      });

      return ResponseUtils.success(res, result, 'Connexion réussie.');
    } catch (err) {
      next(err);
    }
  }

  static async refreshToken(req: Request, res: Response, next: NextFunction) {
    try {
      const token = req.cookies?.refreshToken || req.body?.refreshToken;
      if (!token) {
        return ResponseUtils.unauthorized(res, 'Jeton de rafraîchissement requis.');
      }
      const result = await AuthService.refreshToken(token);
      return ResponseUtils.success(res, result, 'Jeton rafraîchi avec succès.');
    } catch (err) {
      next(err);
    }
  }

  static async logout(req: Request, res: Response, next: NextFunction) {
    try {
      res.clearCookie('refreshToken');
      return ResponseUtils.success(res, null, 'Déconnexion réussie.');
    } catch (err) {
      next(err);
    }
  }

  static async me(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) {
        return ResponseUtils.unauthorized(res);
      }
      const user = await AuthService.getMe(req.user.id_compte_auth);
      return ResponseUtils.success(res, user, 'Informations utilisateur récupérées.');
    } catch (err) {
      next(err);
    }
  }

  static async forgotPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const { email } = req.body;
      const result = await AuthService.forgotPassword(email);
      return ResponseUtils.success(res, result, 'Si l adresse email est valide, les instructions de réinitialisation ont été générées.');
    } catch (err) {
      next(err);
    }
  }

  static async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const { token, nouveau_mot_de_passe } = req.body;
      await AuthService.resetPassword(token, nouveau_mot_de_passe);
      return ResponseUtils.success(res, null, 'Mot de passe réinitialisé avec succès.');
    } catch (err) {
      next(err);
    }
  }

  static async changePassword(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.user) return ResponseUtils.unauthorized(res);
      const { ancien_mot_de_passe, nouveau_mot_de_passe } = req.body;
      await AuthService.changePassword(req.user.id_compte_auth, ancien_mot_de_passe, nouveau_mot_de_passe);
      return ResponseUtils.success(res, null, 'Mot de passe modifié avec succès.');
    } catch (err) {
      next(err);
    }
  }
}
