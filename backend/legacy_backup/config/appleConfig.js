// config/appleConfig.js
/**
 * Service d'authentification Apple Sign-In
 *
 * ── Comment ça fonctionne ? ────────────────────────────────────────────────
 *
 * Apple Sign-In utilise un flux basé sur des JWT signés cryptographiquement :
 *
 *   FRONTEND                          BACKEND                        APPLE
 *   ────────                          ───────                        ─────
 *   1. User clique "Sign in with Apple"
 *   2. SDK Apple renvoie un `identityToken` (JWT)
 *   3. Frontend envoie ce token ───────────▶ POST /api/auth/client/apple
 *                                            4. Backend lit le `kid` dans l'en-tête du JWT
 *                                            5. Backend récupère les clés ──▶ GET /auth/keys
 *                                                                              ◀── Clés RSA publiques (JWKS)
 *                                            6. Backend vérifie la signature JWT
 *                                            7. Backend crée/retrouve le compte
 *   ◀────── JWT Djulah + refreshToken ──────
 *
 * ── Différences importantes avec Google ──────────────────────────────────
 *
 *   - Apple peut masquer l'email de l'utilisateur (relay @privaterelay.appleid.com)
 *   - Le `name` n'est fourni QU'UNE SEULE FOIS (1ère connexion) — à stocker immédiatement
 *   - Aucune photo de profil n'est fournie par Apple
 *   - L'identifiant stable unique est `sub` (stocké comme `appleId` en DB)
 *   - Apple utilise exclusivement l'algorithme de signature RS256
 *
 * ── Sécurité ──────────────────────────────────────────────────────────────
 *
 *   - Signature vérifiée via clés RSA publiques Apple (JWKS) — jamais de confiance aveugle
 *   - Clés publiques mises en cache 1h pour éviter les appels réseau répétés
 *   - Vérification de l'émetteur : iss DOIT être "https://appleid.apple.com"
 *   - Vérification de l'audience : aud DOIT correspondre à ton App Bundle ID ou Service ID
 *   - Vérification de l'expiration : exp DOIT être dans le futur (géré par jsonwebtoken)
 *   - Algorithme forcé à RS256 : protection contre les attaques par confusion d'algorithme
 *
 * ── Variables d'environnement requises ───────────────────────────────────
 *
 *   APPLE_CLIENT_ID_CLIENT  → Bundle ID de l'app mobile (ex: com.djulah.client)
 *   APPLE_CLIENT_ID_WEB     → Service ID pour le web (ex: com.djulah.web) [optionnel]
 */

import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import config from './index.js';

// ── Constantes Apple officielles ────────────────────────────────────────────

/**
 * URL officielle de l'endpoint JWKS (JSON Web Key Set) d'Apple
 * C'est ici qu'Apple publie ses clés RSA publiques pour la vérification des JWT
 */
const APPLE_JWKS_URL = 'https://appleid.apple.com/auth/keys';

/**
 * Émetteur (issuer) attendu pour tous les identityTokens Apple
 * Valeur fixe et immuable imposée par Apple — ne jamais modifier
 */
const APPLE_ISSUER = 'https://appleid.apple.com';

// ── Cache des clés publiques Apple ───────────────────────────────────────────
// Apple peut mettre à jour ses clés ponctuellement (rotation de clés).
// On met en cache pour 1h : évite un appel réseau à chaque authentification,
// tout en garantissant que les nouvelles clés sont récupérées régulièrement.

/** Tableau des clés publiques Apple (JWK) mises en cache */
let _cachedAppleKeys = null;

/** Timestamp du dernier chargement du cache (millisecondes) */
let _cacheTimestamp = 0;

/** Durée de validité du cache : 1 heure en millisecondes */
const CACHE_TTL_MS = 60 * 60 * 1000;

// ─────────────────────────────────────────────────────────────────────────────

class AppleAuthService {
  constructor() {
    // Affichage de la configuration détectée au démarrage (sans révéler les valeurs)
    if (config.apple.clientIdClient) {
      console.log('📱 Apple Sign-In: Configuration CLIENT mobile (Bundle ID)');
    }
    if (config.apple.clientIdWeb) {
      console.log('🌐 Apple Sign-In: Configuration WEB (Service ID)');
    }
    if (!config.apple.clientIdClient && !config.apple.clientIdWeb) {
      console.warn('⚠️  Apple Sign-In: Aucun APPLE_CLIENT_ID configuré dans .env');
    }
  }

  // ── Méthodes privées (helpers internes) ─────────────────────────────────

  /**
   * Récupère les clés publiques Apple depuis l'endpoint JWKS officiel
   * Retourne le résultat mis en cache si le cache est encore valide (< 1h)
   *
   * @returns {Promise<Array<Object>>} Tableau de clés JWK Apple
   * @throws {Error} Si l'appel réseau échoue ou si la réponse est invalide
   */
  async _fetchApplePublicKeys() {
    const now = Date.now();

    // Vérifier si le cache est encore valide — évite un appel réseau inutile
    if (_cachedAppleKeys && (now - _cacheTimestamp) < CACHE_TTL_MS) {
      console.log('[AppleAuth] ✅ Clés publiques Apple servies depuis le cache');
      return _cachedAppleKeys;
    }

    console.log('[AppleAuth] 🔄 Chargement des clés publiques Apple depuis Apple JWKS...');

    try {
      // fetch() est disponible nativement depuis Node.js 18+
      // Pas besoin de dépendance externe (axios, node-fetch)
      const response = await fetch(APPLE_JWKS_URL);

      if (!response.ok) {
        throw new Error(`Réponse HTTP ${response.status} lors du chargement des clés Apple`);
      }

      const data = await response.json();

      // Valider la structure de la réponse JWKS
      if (!data.keys || !Array.isArray(data.keys) || data.keys.length === 0) {
        throw new Error('Réponse JWKS Apple invalide : champ "keys" manquant ou vide');
      }

      // Mettre à jour le cache
      _cachedAppleKeys = data.keys;
      _cacheTimestamp = now;

      console.log(`[AppleAuth] ✅ ${data.keys.length} clé(s) publique(s) Apple chargée(s) et mises en cache`);
      return _cachedAppleKeys;

    } catch (error) {
      console.error('[AppleAuth] ❌ Impossible de charger les clés publiques Apple:', error.message);
      throw new Error(`Impossible de charger les clés publiques Apple: ${error.message}`);
    }
  }

  /**
   * Convertit une clé JWK (JSON Web Key) en format PEM utilisable par jsonwebtoken
   *
   * Apple publie ses clés publiques RSA au format JWK.
   * La bibliothèque jsonwebtoken.verify() attend une clé PEM ou un KeyObject Node.js.
   * On utilise le module `crypto` natif de Node.js (16+) pour la conversion,
   * sans dépendance externe.
   *
   * @param {Object} jwk - Clé publique Apple au format JWK
   * @returns {string} Clé publique au format PEM (SubjectPublicKeyInfo)
   * @throws {Error} Si la conversion échoue (JWK invalide ou mal formé)
   */
  _jwkToPem(jwk) {
    // crypto.createPublicKey() accepte le format JWK nativement depuis Node.js 16+
    const publicKeyObject = crypto.createPublicKey({
      key: jwk,
      format: 'jwk',
    });

    // Exporter en PEM format SPKI (SubjectPublicKeyInfo) — attendu par jsonwebtoken
    return publicKeyObject.export({ type: 'spki', format: 'pem' });
  }

  /**
   * Trouve la clé publique JWK dont le `kid` correspond à celui du JWT Apple
   *
   * Apple peut maintenir plusieurs clés actives simultanément (rotation de clés).
   * Le JWT contient dans son en-tête un `kid` (Key ID) qui identifie
   * quelle clé publique a été utilisée pour le signer.
   *
   * @param {string} kid - Key ID extrait de l'en-tête du JWT Apple
   * @param {Array<Object>} keys - Tableau de JWK récupérés depuis Apple
   * @returns {Object} La clé JWK correspondante
   * @throws {Error} Si aucune clé ne correspond au kid donné
   */
  _findMatchingKey(kid, keys) {
    const matchingKey = keys.find((k) => k.kid === kid);

    if (!matchingKey) {
      throw new Error(
        `Clé publique Apple introuvable pour kid="${kid}". ` +
        `Kids disponibles: [${keys.map((k) => k.kid).join(', ')}]`
      );
    }

    return matchingKey;
  }

  // ── Méthode publique principale ──────────────────────────────────────────

  /**
   * Vérifie et décode un identityToken Apple
   *
   * C'est le point d'entrée principal de ce service.
   * Appelé par authService.authenticateWithAppleForType() à chaque connexion.
   *
   * Étapes de vérification (conformes aux recommandations de sécurité Apple) :
   *   1. Décoder l'en-tête du JWT (sans vérifier la signature) → lire le `kid`
   *   2. Récupérer les clés publiques Apple (JWKS) avec mise en cache
   *   3. Sélectionner la clé publique correspondant au `kid`
   *   4. Convertir cette clé JWK → PEM
   *   5. Vérifier la signature + l'émetteur (iss) + l'audience (aud) + l'expiration (exp)
   *   6. Extraire et retourner les informations utilisateur du payload vérifié
   *
   * @param {string} identityToken - JWT reçu depuis le frontend (SDK Apple)
   * @param {string} appType - Type d'application : 'client' (mobile) ou 'web'
   * @returns {Promise<Object>} Informations utilisateur vérifiées
   * @throws {Error} Si le token est invalide, expiré, ou si la vérification échoue
   */
  async verifyIdentityToken(identityToken, appType = 'client') {
    try {
      console.log(`[AppleAuth] 🔍 Vérification identityToken Apple pour app: ${appType}...`);

      // ── Étape 1 : Lire l'en-tête du JWT pour extraire le kid ──────────────
      // On utilise decode() sans vérification — c'est intentionnel à cette étape.
      // La vérification cryptographique réelle se fait à l'étape 5 avec jwt.verify().
      const decodedToken = jwt.decode(identityToken, { complete: true });

      if (!decodedToken || !decodedToken.header) {
        throw new Error('Impossible de décoder le JWT Apple : format invalide');
      }

      const { kid, alg } = decodedToken.header;

      if (!kid) {
        throw new Error('JWT Apple invalide : champ "kid" manquant dans l\'en-tête');
      }

      // Apple utilise EXCLUSIVEMENT RS256 — tout autre algorithme est suspect
      if (alg && alg !== 'RS256') {
        throw new Error(`Algorithme JWT Apple non supporté : "${alg}" (attendu: RS256)`);
      }

      // ── Étape 2 : Récupérer les clés publiques Apple ──────────────────────
      const appleKeys = await this._fetchApplePublicKeys();

      // ── Étape 3 : Sélectionner la clé correspondant au kid ────────────────
      const matchingJwk = this._findMatchingKey(kid, appleKeys);

      // ── Étape 4 : Convertir la clé JWK → PEM ──────────────────────────────
      const publicKeyPem = this._jwkToPem(matchingJwk);

      // ── Étape 5 : Déterminer l'audience attendue selon le type d'app ──────
      // IMPORTANT : l'audience doit correspondre EXACTEMENT au Bundle ID (mobile)
      // ou au Service ID (web) configuré dans Apple Developer Console
      let expectedAudience;
      if (appType === 'web' && config.apple.clientIdWeb) {
        expectedAudience = config.apple.clientIdWeb;
      } else if (config.apple.clientIdClient) {
        expectedAudience = config.apple.clientIdClient;
      } else {
        throw new Error(`Aucun APPLE_CLIENT_ID configuré pour le type d'app "${appType}"`);
      }

      // ── Étape 6 : Vérifier la signature et les claims du JWT ──────────────
      // jwt.verify() lève une exception si :
      //   - La signature ne correspond pas à la clé publique
      //   - L'émetteur (iss) ne correspond pas à APPLE_ISSUER
      //   - L'audience (aud) ne correspond pas à expectedAudience
      //   - Le token est expiré (exp dépassé)
      const payload = jwt.verify(identityToken, publicKeyPem, {
        algorithms: ['RS256'],       // Forcer RS256 — protection contre l'attaque "alg:none"
        issuer: APPLE_ISSUER,        // Doit être "https://appleid.apple.com"
        audience: expectedAudience,  // Doit correspondre à ton Bundle ID ou Service ID Apple
      });

      // ── Étape 7 : Construire l'objet de retour ────────────────────────────
      // Note importante sur le champ `email` :
      //   - Apple peut retourner un email masqué : xxxxx@privaterelay.appleid.com
      //   - Apple peut ne pas retourner d'email du tout (si l'utilisateur refuse le partage)
      //   - Dans ces cas, `email` sera null — le service devra gérer ce cas
      //
      // Note importante sur le champ `name` :
      //   - Le nom N'EST PAS dans le JWT — Apple ne l'envoie QUE lors de la 1ère connexion
      //   - Il est transmis séparément par le frontend via le body (firstName, lastName)
      //   - C'est CRITIQUE de le stocker lors de la 1ère connexion car il n'est plus disponible ensuite
      const userInfo = {
        appleId: payload.sub,                     // Identifiant stable unique Apple (ne change jamais)
        email: payload.email || null,             // Peut être null ou un relay email Apple
        emailVerified: (
          payload.email_verified === true ||
          payload.email_verified === 'true'
        ),
        isPrivateEmail: (                         // true = email masqué (relay Apple)
          payload.is_private_email === true ||
          payload.is_private_email === 'true'
        ),
      };

      console.log(`[AppleAuth] ✅ identityToken Apple vérifié (${appType}) - sub: ${userInfo.appleId}`);
      return { ...userInfo, appType };

    } catch (error) {
      console.error(`[AppleAuth] ❌ Échec vérification Apple (${appType}):`, error.message);
      throw new Error(`Échec vérification Apple ${appType}: ${error.message}`);
    }
  }
}

// ── Singleton exporté ────────────────────────────────────────────────────────
// Une seule instance pour toute l'application (pattern identique à googleAuthService)
export const appleAuthService = new AppleAuthService();

/**
 * Teste la configuration Apple au démarrage du serveur
 * Vérifie uniquement la présence des variables d'environnement (pas d'appel réseau)
 * Appelé dans server.js pour diagnostiquer la configuration au lancement
 *
 * @returns {Promise<Object>} Rapport de configuration { success, client, web, note }
 */
export const testAppleConnection = async () => {
  try {
    const hasClient = !!config.apple.clientIdClient;
    const hasWeb = !!config.apple.clientIdWeb;

    if (!hasClient && !hasWeb) {
      return {
        success: false,
        error: 'Aucun APPLE_CLIENT_ID_CLIENT ou APPLE_CLIENT_ID_WEB configuré dans .env',
      };
    }

    console.log('✅ Apple Sign-In: configuration détectée');
    return {
      success: true,
      client: hasClient
        ? config.apple.clientIdClient.substring(0, 25) + '...'
        : null,
      web: hasWeb
        ? config.apple.clientIdWeb.substring(0, 25) + '...'
        : null,
      note: 'Le name utilisateur n\'est disponible que lors de la 1ère connexion Apple',
    };

  } catch (error) {
    return { success: false, error: error.message };
  }
};
