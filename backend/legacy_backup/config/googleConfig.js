import { OAuth2Client } from 'google-auth-library';
import config from './index.js';

class GoogleAuthService {
  constructor() {
    if (config.google.webClientId) {
      this.webClient = new OAuth2Client(config.google.webClientId);
      console.log('🌐 Google OAuth: Configuration WEB (recommandée)');
    }
    
    if (config.google.clientIdClient) {
      this.clientApp = new OAuth2Client(config.google.clientIdClient);
      console.log('📱 Google OAuth: Configuration ANDROID CLIENT');
    }
    if (config.google.clientIdPro) {
      this.proApp = new OAuth2Client(config.google.clientIdPro);
      console.log('🏢 Google OAuth: Configuration ANDROID PRO');
    }
  }

  /**
   * Vérifier le token Google ID avec le client approprié
   * @param {string} idToken - Token ID reçu depuis le frontend
   * @param {string} appType - Type d'app: 'client' ou 'pro' 
   * @returns {Promise<Object>} - Informations de l'utilisateur Google
   */
  async verifyIdToken(idToken, appType = 'client') {
    try {
      console.log(`🔍 Vérification token Google pour app: ${appType}...`);
      
      let clientId, oauth2Client;
      
      if (config.google.webClientId && this.webClient) {
        clientId = config.google.webClientId;
        oauth2Client = this.webClient;
        console.log('✅ Utilisation Client ID Web (universel)');
      }
      else if (appType === 'pro' && config.google.clientIdPro) {
        clientId = config.google.clientIdPro;
        oauth2Client = this.proApp;
        console.log('✅ Utilisation Client ID Android Pro');
      }
      else if (config.google.clientIdClient) {
        clientId = config.google.clientIdClient;
        oauth2Client = this.clientApp;
        console.log('✅ Utilisation Client ID Android Client');
      }
      else {
        throw new Error('Aucun Google Client ID configuré');
      }

      const ticket = await oauth2Client.verifyIdToken({
        idToken: idToken,
        audience: clientId,
      });

      const payload = ticket.getPayload();
      
      if (!payload) {
        throw new Error('Token Google invalide - payload vide');
      }

      const now = Math.floor(Date.now() / 1000);
      if (payload.exp && payload.exp < now) {
        throw new Error('Token Google expiré');
      }

      const userInfo = {
        googleId: payload.sub,
        email: payload.email,
        emailVerified: payload.email_verified || false,
        name: payload.name,
        picture: payload.picture,
        givenName: payload.given_name,
        familyName: payload.family_name,
        locale: payload.locale,
      };

      console.log(`✅ Token Google vérifié pour ${appType}:`, userInfo.email);
      return { ...userInfo, appType };
      
    } catch (error) {
      console.error(`❌ Erreur vérification Google ${appType}:`, error.message);
      throw new Error(`Échec vérification Google ${appType}: ${error.message}`);
    }
  }
}

export const googleAuthService = new GoogleAuthService();

export const testGoogleConnection = async () => {
  try {
    const hasWeb = !!config.google.webClientId;
    const hasClient = !!config.google.clientIdClient;
    const hasPro = !!config.google.clientIdPro;
    
    if (!hasWeb && !hasClient && !hasPro) {
      return { 
        success: false, 
        error: 'Aucun GOOGLE_CLIENT_ID configuré (.env)' 
      };
    }

    console.log('✅ Google Auth configuration détectée');
    return { 
      success: true, 
      web: hasWeb ? config.google.webClientId?.substring(0, 20) + '...' : null,
      client: hasClient ? config.google.clientIdClient?.substring(0, 20) + '...' : null,
      pro: hasPro ? config.google.clientIdPro?.substring(0, 20) + '...' : null,
      recommended: hasWeb ? 'WEB (universel)' : 'Android spécifique'
    };
    
  } catch (error) {
    return { 
      success: false, 
      error: error.message 
    };
  }
};