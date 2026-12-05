import { Request, Response, NextFunction } from 'express';
import { NotificationService } from '../services/notification.service';
import { env } from '../config/environment';
import { AppResponse } from '../utils/response';

export class ContactController {
  static async envoyer(req: Request, res: Response, next: NextFunction) {
    try {
      const { objet, categorie, message, email_expediteur } = req.body;
      const expediteur = email_expediteur || req.user?.email || null;
      const destinataire = env.CONTACT_EMAIL;

      if (!NotificationService.isEnabled() || !destinataire) {
        return AppResponse.error(
          res,
          'Le service de messagerie n est pas configure. Veuillez utiliser les coordonnées directes de l association.',
          503,
          'CONTACT_SERVICE_UNAVAILABLE'
        );
      }

      const envoye = await NotificationService.sendMail(
        destinataire,
        `[ARAS - ${categorie}] ${objet}`,
        `Message recu via l espace personnel.\n\nCategorie : ${categorie}\nObjet : ${objet}\nExpediteur : ${expediteur || 'Non identifie'}\n\nMessage :\n${message}`
      );

      await NotificationService.logAudit(
        req.user?.id_utilisateur ?? null,
        'CONTACT_MESSAGE',
        'contact',
        { categorie, objet, expediteur, envoye }
      );

      if (!envoye) {
        return AppResponse.error(res, 'Le message n a pas pu etre transmis. Veuillez reessayer plus tard.', 502, 'CONTACT_SEND_FAILED');
      }

      return AppResponse.success(res, { envoye: true }, 'Votre message a bien ete transmis aux responsables de l association.');
    } catch (err) {
      next(err);
    }
  }
}
