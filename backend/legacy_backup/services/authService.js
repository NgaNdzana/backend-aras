// services/authService.js
/**
 * Service d'authentification Djulah
 *
 * Contient toute la logique métier d'authentification :
 *   - Inscription (Sign Up) avec email, username, phone (CDC §4.1)
 *   - Connexion (Sign In) par username OU email + mot de passe (CDC §4.2)
 *   - Vérification OTP 10 min (CDC §21.4)
 *   - Google OAuth 2.0 (CDC §4.2)
 *   - Refresh tokens multi-device
 *   - Reset / changement de mot de passe
 *
 * Architecture : les controllers HTTP ne font QUE dispatcher et formater.
 * Toute la logique métier vit ici.
 */
import ClientAccount from '../models/ClientAccount.js';
import HostAccount from '../models/HostAccount.js';
import { sendVerificationEmail, sendPasswordResetEmail } from '../config/emailConfig.js';
import { generateToken } from '../middlewares/authMiddleware.js';
import { googleAuthService } from '../config/googleConfig.js';
import { USER_TYPES, ACCOUNT_STATUS } from '../utils/enums.js';
import { UnauthorizedError, ForbiddenError } from '../utils/AppError.js';
import { getModel, buildUserPayload, issueTokensForUser, refreshAccessToken } from './auth/tokenService.js';
import { registerUser, verifyEmailCode, resendVerificationCode, completeClientRegistration } from './auth/registrationService.js';
import { loginUser as _loginUser } from './auth/loginService.js';
import {
  requestPasswordReset, verifyPasswordResetOtp,
  resetPasswordWithToken, resetPasswordWithCode, changePassword,
} from './auth/passwordService.js';
import { getUserProfile, updateUserProfile, getPublicHostProfileByUsername } from './auth/profileService.js';
import { googleCompleteProfile } from './auth/googleService.js';

const authService = {
  //  Utilitaires 
  normalizeIdentifier(value) {
    if (!value || typeof value !== 'string') return undefined;
    const t = value.trim();
    return t.length ? t : undefined;
  },
  normalizeUsername(value) {
    const n = this.normalizeIdentifier(value);
    return n ? n.toLowerCase() : undefined;
  },
  getAccountModel: getModel,
  buildUserPayload,
  async checkClientUsernameAvailability({ username }) {
    const normalizedUsername = this.normalizeUsername(username);
    const existingUser = await ClientAccount.findOne({ username: normalizedUsername }).select('username');
    return {
      isTaken: existingUser,
      username: normalizedUsername,
    };
  },

  /**
   * Construit le payload utilisateur renvoyé dans les réponses API
   * Inclut les nouveaux champs CDC : username, firstName, lastName, phone
   * @param {Object} user - Document Mongoose
   * @param {'client'|'host'} userType
   */
  buildUserPayload(user, userType) {
    return {
      id: user._id,
      // ── Identité (CDC §4.1) ──────────────────────────────────────────
      firstName: user.firstName || null,
      lastName: user.lastName || null,
      name: user.name || null,
      username: user.username || null,
      email: user.email,
      phone: user.phone || null,
      // ── Profil ────────────────────────────────────────────────────────
      profileImage: user.profileImage || null,
      userType,
      // ── Statut ────────────────────────────────────────────────────────
      kycStatus: userType === USER_TYPES.HOST ? user.kycStatus : undefined,
      isVerified: user.isVerified,
      isTerminated: userType === USER_TYPES.CLIENT ? !!user.isTerminated : undefined,
      accountStatus: user.accountStatus,
      createdAt: user.createdAt,
    };
  },

  // ── Gestion des Refresh Tokens ──────────────────────────────────────────

  /**
   * Émet un access token (JWT 24h) + refresh token (30j) pour un utilisateur
   * Les anciens tokens en surnombre sont révoqués (max 4 appareils actifs)
   */
  async issueTokensForUserForType(user, userType) {
    console.log(`[AuthService] Émission des tokens pour l'utilisateur ${user.email} (${userType})`);

    const token = generateToken({ _id: user._id, userType });
    const refreshToken = this._createRefreshTokenValue();
    const tokenHash = this._hashToken(refreshToken);

    const refreshTokenRecord = {
      tokenHash,
      expiresAt: this._getRefreshTokenExpiryDate(),
      createdAt: new Date(),
      revokedAt: null,
      replacedByTokenHash: null,
    };

    user.refreshTokens = Array.isArray(user.refreshTokens) ? user.refreshTokens : [];
    user.refreshTokens.push(refreshTokenRecord);

    // Limiter à MAX_REFRESH_TOKENS_PER_USER tokens actifs (multi-device)
    const now = Date.now();
    const tokensWithIndex = user.refreshTokens.map((t, i) => ({ t, i }));
    const active = tokensWithIndex.filter(({ t }) => {
      if (!t) return false;
      if (t.revokedAt) return false;
      if (t.expiresAt && t.expiresAt.getTime() <= now) return false;
      return true;
    });

    if (active.length > this.MAX_REFRESH_TOKENS_PER_USER) {
      console.log(`[AuthService] Révocation des tokens surnuméraires (actifs: ${active.length}, max: ${this.MAX_REFRESH_TOKENS_PER_USER})`);
      const sortedOldestFirst = active.sort((a, b) => {
        const aTime = a.t.createdAt ? a.t.createdAt.getTime() : 0;
        const bTime = b.t.createdAt ? b.t.createdAt.getTime() : 0;
        return aTime - bTime;
      });
      const toRevoke = sortedOldestFirst.slice(0, active.length - this.MAX_REFRESH_TOKENS_PER_USER);
      for (const { i } of toRevoke) {
        if (user.refreshTokens[i] && !user.refreshTokens[i].revokedAt) {
          user.refreshTokens[i].revokedAt = new Date();
        }
      }
    }

    // Purge des tokens expirés pour garder le tableau compact
    user.refreshTokens = user.refreshTokens.filter((t) => !t?.expiresAt || t.expiresAt.getTime() > now);

    await user.save({ validateBeforeSave: false });
    console.log(`[AuthService] Tokens émis avec succès pour ${user.email}`);
    return { token, refreshToken };
  },

  _findRefreshTokenRecord(user, tokenHash) {
    const list = Array.isArray(user.refreshTokens) ? user.refreshTokens : [];
    return list.find((t) => t && t.tokenHash === tokenHash);
  },

  _isRefreshTokenRecordValid(record) {
    if (!record) return false;
    if (record.revokedAt) return false;
    if (record.expiresAt && record.expiresAt.getTime() <= Date.now()) return false;
    return true;
  },

  /**
   * Rafraîchit l'access token via le refresh token (rotation de token)
   * Détecte et bloque la réutilisation de tokens révoqués
   */
  async refreshAccessTokenForType({ refreshToken, userType }) {
    console.log(`[AuthService] Tentative de refresh token (${userType})`);
    const decodedUserType = userType === USER_TYPES.HOST ? USER_TYPES.HOST : USER_TYPES.CLIENT;
    const UserModel = this.getAccountModel(decodedUserType);

    const tokenHash = this._hashToken(refreshToken);
    const user = await UserModel.findOne({ 'refreshTokens.tokenHash': tokenHash }).select('+refreshTokens');
    if (!user) {
      console.warn('[AuthService] Refresh token introuvable en BD');
      throw { code: ERROR_CODES.USER_NOT_FOUND, message: 'user_not_found' };
    }

    const existing = this._findRefreshTokenRecord(user, tokenHash);
    if (!this._isRefreshTokenRecordValid(existing)) {
      // Détection de réutilisation : révoque toute la chaîne
      if (existing && existing.revokedAt && existing.replacedByTokenHash) {
        console.warn(`[AuthService] ⚠️ Réutilisation de refresh token détectée pour ${user.email}. Révocation de tous les tokens.`);
        user.refreshTokens = (user.refreshTokens || []).map((t) => {
          if (!t.revokedAt) return { ...t.toObject?.() || t, revokedAt: new Date() };
          return t;
        });
        await user.save({ validateBeforeSave: false });
      }
      throw { code: ERROR_CODES.INVALID_TOKEN, message: 'invalid_token' };
    }

    // Rotation : révoquer l'ancien token et émettre un nouveau
    const newRefreshToken = this._createRefreshTokenValue();
    const newHash = this._hashToken(newRefreshToken);
    existing.revokedAt = new Date();
    existing.replacedByTokenHash = newHash;

    user.refreshTokens.push({
      tokenHash: newHash,
      expiresAt: this._getRefreshTokenExpiryDate(),
      createdAt: new Date(),
      revokedAt: null,
      replacedByTokenHash: null,
    });

    await user.save({ validateBeforeSave: false });
    console.log(`[AuthService] Token rafraîchi avec succès pour ${user.email}`);

    return {
      token: generateToken({ _id: user._id, userType: decodedUserType }),
      refreshToken: newRefreshToken,
      user: this.buildUserPayload(user, decodedUserType),
    };
  },

  // ── Sign Up (CDC §4.1) ──────────────────────────────────────────────────

  /**
   * Inscription d'un utilisateur (client ou host)
   *
   * Processus CDC §4.1 :
   *   1. Validation et création du compte (inactif)
   *   2. Envoi OTP par email
   *   3. Le compte est activé seulement après vérification OTP
   *
   * @param {Object} params
   * @param {string} params.email        - Adresse email unique
   * @param {string} params.password     - Mot de passe >= 8 chars
   * @param {string} params.firstName    - Prénom
   * @param {string} params.lastName     - Nom de famille
   * @param {string} params.username     - Identifiant unique alphanumérique
   * @param {string} [params.phone]      - Numéro de téléphone unique
   * @param {string} [params.userType]   - 'client' ou 'host'
   * @param {string} [params.hostRole]   - Rôle host (si userType = 'host')
   * @param {string} [params.locale]     - Langue pour l'email
   */
  async registerUser({
    email,
    password,
    firstName,
    lastName,
    username,
    phone,
    userType = USER_TYPES.CLIENT,
    hostRole,
    locale = 'fr',
  }) {
    console.log(`[AuthService] 📝 Tentative d'inscription : ${email} (${userType})`);
    const UserModel = this.getAccountModel(userType);

    // ── Vérifier si l'email est déjà utilisé ────────────────────────────
    const existingByEmail = await UserModel.findOne({ email });
    if (existingByEmail) {
      if (existingByEmail.isVerified) {
        console.warn(`[AuthService] Email déjà enregistré et vérifié : ${email}`);
        throw { code: ERROR_CODES.USER_EXISTS, message: 'already_registered_login' };
      } else {
        // Compte existant mais pas encore vérifié : on met à jour et on renvoie l'OTP
        console.log(`[AuthService] Compte non vérifié existant pour ${email}. Mise à jour et renvoi OTP.`);
        if (typeof firstName === 'string' && firstName.trim().length) existingByEmail.firstName = firstName.trim();
        if (typeof lastName === 'string' && lastName.trim().length) existingByEmail.lastName = lastName.trim();
        if (typeof password === 'string' && password.length >= 8) existingByEmail.password = password;
        if (typeof username === 'string' && username.trim().length) existingByEmail.username = username.trim().toLowerCase();
        await existingByEmail.save({ validateBeforeSave: false });
        await this.resendVerificationCodeForType({ email, userType, locale });
        return {
          otpExpiresInSeconds: this.OTP_EXPIRES_IN_SECONDS,
          user: this.buildUserPayload(existingByEmail, userType),
        };
      }
    }

    // ── Vérifier unicité du username (CDC §4.1 : "Identifiant unique") ────
    if (username) {
      const normalizedUsername = username.trim().toLowerCase();
      const existingByUsername = await UserModel.findOne({ username: normalizedUsername });
      if (existingByUsername) {
        console.warn(`[AuthService] Username déjà pris : ${username}`);
        throw { code: ERROR_CODES.USERNAME_EXISTS, message: 'username_already_taken' };
      }
    }

    // ── Vérifier unicité du téléphone (CDC §4.1 : "Téléphone unique") ────
    if (phone) {
      const existingByPhone = await UserModel.findOne({ phone: phone.trim() });
      if (existingByPhone) {
        console.warn(`[AuthService] Téléphone déjà utilisé : ${phone}`);
        throw { code: ERROR_CODES.PHONE_EXISTS, message: 'phone_already_taken' };
      }
    }

    // ── Créer le nouvel utilisateur ───────────────────────────────────────
    const userData = {  
      firstName: firstName ? firstName.trim() : undefined,
      lastName: lastName ? lastName.trim() : undefined,
      username: username ? username.trim().toLowerCase() : undefined,
      email,
      phone: phone ? phone.trim() : undefined,
      password,
      isVerified: false,
      isTerminated: userType === USER_TYPES.CLIENT
        ? !!(
          typeof firstName === 'string' && firstName.trim().length > 0
          && typeof lastName === 'string' && lastName.trim().length > 0
          && typeof username === 'string' && username.trim().length > 0
        )
        : undefined,
      accountStatus: ACCOUNT_STATUS.INACTIVE,
      ...(userType === USER_TYPES.HOST && hostRole ? { hostRole } : {}),
    };

    console.log(`[AuthService] Création du compte ${userType} pour ${email}...`);
    const user = new UserModel(userData);
    user.generateVerificationCode(); // Génère l'OTP (10 min)
    await user.save({ validateBeforeSave: false });
    console.log(`[AuthService] ✅ Compte créé (ID: ${user._id})`);

    // ── Envoyer l'email OTP ───────────────────────────────────────────────
    const displayName = [firstName, lastName].filter(Boolean).join(' ') || username || 'Utilisateur';
    console.log(`[AuthService] Envoi de l'OTP par email à ${email}...`);
    const emailResult = await sendVerificationEmail(
      email,
      user.verificationCode,
      displayName,
      locale,
      this.OTP_EXPIRES_IN_SECONDS,
      userType,
    );

    if (!emailResult.success) {
      console.error(`[AuthService] ❌ Échec envoi email OTP à ${email}`);
      throw { code: ERROR_CODES.EMAIL_FAILED, message: 'email_failed' };
    }

    console.log(`[AuthService] ✅ Email OTP envoyé à ${email} (expire dans ${this.OTP_EXPIRES_IN_SECONDS}s)`);
    return {
      otpExpiresInSeconds: this.OTP_EXPIRES_IN_SECONDS,
      user: this.buildUserPayload(user, userType),
    };
  },

  async registerClientStepOne({ email, password, locale = 'fr' }) {
    return this.registerUser({
      email,
      password,
      userType: USER_TYPES.CLIENT,
      locale,
    });
  },

  // ── Vérification OTP ───────────────────────────────────────────────────

  /** Alias pour la vérification client */
  async verifyEmailCode({ email, code }) {
    return this.verifyEmailCodeForType({ email, code, userType: USER_TYPES.CLIENT });
  },

  /**
   * Vérifie l'OTP soumis par l'utilisateur
   * En cas de succès : active le compte et émet les tokens JWT
   */
  async verifyEmailCodeForType({ email, code, userType }) {
    console.log(`[AuthService] 🔍 Vérification OTP pour ${email} (${userType})`);
    const UserModel = this.getAccountModel(userType);
    const user = await UserModel.findOne({ email }).select('+verificationCode +verificationCodeExpires');

    if (!user) {
      console.warn(`[AuthService] Utilisateur introuvable pour vérification OTP : ${email}`);
      throw { code: ERROR_CODES.USER_NOT_FOUND, message: 'user_not_found' };
    }

    if (!user.verificationCode || !user.verificationCodeExpires) {
      console.warn(`[AuthService] Pas de code OTP actif pour ${email}`);
      throw { code: ERROR_CODES.INVALID_CODE, message: 'no_active_code' };
    }

    const now = Date.now();
    if (user.verificationCodeExpires.getTime() <= now) {
      console.warn(`[AuthService] OTP expiré pour ${email}`);
      throw { code: ERROR_CODES.INVALID_CODE, message: 'expired' };
    }

    if (user.verificationCode !== code) {
      if (!user.isVerified) {
        user.incrementFailedAttempts();
        await user.save({ validateBeforeSave: false });
      }
      console.warn(`[AuthService] OTP incorrect pour ${email} (tentative ${user.failedVerificationAttempts})`);
      throw { code: ERROR_CODES.INVALID_CODE, message: 'incorrect' };
    }

    // ── Activation du compte ─────────────────────────────────────────────
    user.isVerified = true;
    user.verificationCode = undefined;
    user.verificationCodeExpires = undefined;
    user.failedVerificationAttempts = 0;

    if (userType === USER_TYPES.HOST) {
      // Host : en attente de validation KYC avant d'être pleinement actif
      user.accountStatus = ACCOUNT_STATUS.PENDING;
      console.log(`[AuthService] ✅ Compte HOST activé (PENDING KYC) : ${email}`);
    } else {
      const hasCompletedProfile = !!(
        typeof user.firstName === 'string' && user.firstName.trim().length > 0
        && typeof user.lastName === 'string' && user.lastName.trim().length > 0
        && typeof user.username === 'string' && user.username.trim().length > 0
        && typeof user.phone === 'string' && user.phone.trim().length > 0
      );

      user.isTerminated = hasCompletedProfile;
      user.accountStatus = ACCOUNT_STATUS.ACTIVE;
      console.log(`[AuthService] ✅ Compte CLIENT email vérifié : ${email} (profil complété: ${hasCompletedProfile})`);
    }
    await user.save();

    const tokens = await this.issueTokensForUserForType(user, userType);
    return {
      token: tokens.token,
      refreshToken: tokens.refreshToken,
      nextStep: userType === USER_TYPES.CLIENT && !user.isTerminated ? 'complete-profile' : undefined,
      registrationCompleted: userType === USER_TYPES.CLIENT ? !!user.isTerminated : true,
      user: this.buildUserPayload(user, userType),
    };
  },

  // ── Renvoi de l'OTP ────────────────────────────────────────────────────

  async resendVerificationCode({ email, locale = 'fr' }) {
    return this.resendVerificationCodeForType({ email, userType: USER_TYPES.CLIENT, locale });
  },

  /**
   * Renvoie un code OTP avec protection contre le spam (rate limiting)
   * Blocage temporaire après OTP_MAX_SENDS_BEFORE_BLOCK envois
   */
  async resendVerificationCodeForType({ email, userType, locale = 'fr' }) {
    console.log(`[AuthService] Renvoi OTP demandé pour ${email} (${userType})`);
    const UserModel = this.getAccountModel(userType);
    const user = await UserModel.findOne({ email }).select('+verificationCodeSendCount +verificationCodeBlockedUntil');

    if (!user) {
      throw { code: ERROR_CODES.USER_NOT_FOUND, message: 'user_not_found' };
    }
    if (user.isVerified) {
      throw { code: ERROR_CODES.ALREADY_VERIFIED, message: 'already_verified' };
    }

    const now = Date.now();

    // Vérifier blocage temporaire
    if (user.verificationCodeBlockedUntil && user.verificationCodeBlockedUntil.getTime() > now) {
      console.warn(`[AuthService] Compte bloqué temporairement pour ${email}`);
      throw { code: ERROR_CODES.TOO_MANY_REQUESTS, message: 'temporarily_blocked' };
    }

    // Rate limiting : 1 minute entre les renvois
    if (user.verificationCodeResentAt && now - user.verificationCodeResentAt < this.OTP_RESEND_COOLDOWN_MS) {
      console.warn(`[AuthService] Renvoi OTP trop fréquent pour ${email}`);
      throw { code: ERROR_CODES.TOO_MANY_REQUESTS, message: 'too_many_requests' };
    }

    const code = user.generateVerificationCode();
    user.verificationCodeSendCount = (user.verificationCodeSendCount || 0) + 1;

    if (user.verificationCodeSendCount >= this.OTP_MAX_SENDS_BEFORE_BLOCK) {
      user.verificationCodeBlockedUntil = new Date(now + this.OTP_BLOCK_MS);
      user.verificationCodeSendCount = 0;
      console.warn(`[AuthService] Trop d'envois OTP pour ${email}. Blocage 1 min.`);
    }

    await user.save({ validateBeforeSave: false });

    const displayName = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.name || user.username || 'Utilisateur';
    await sendVerificationEmail(email, code, displayName, locale, this.OTP_EXPIRES_IN_SECONDS, userType);
    console.log(`[AuthService] OTP renvoyé à ${email}`);
    return true;
  },

  // ── Sign In (CDC §4.2) ──────────────────────────────────────────────────

  async loginUser({ email, password }) {
    return this.loginUserForType({ identifier: email, password, userType: USER_TYPES.CLIENT });
  },

  /**
   * Connexion d'un utilisateur par username OU email + mot de passe
   *
   * CDC §4.2 : "Connexion classique : Username + Mot de passe"
   * Par UX mobile on accepte aussi l'email comme identifiant.
   *
   * @param {Object} params
   * @param {string} params.identifier - Username ou adresse email
   * @param {string} params.password   - Mot de passe en clair
   * @param {string} params.userType   - 'client' ou 'host'
   */
  async loginUserForType({ identifier, password, userType }) {
    console.log(`[AuthService] 🔐 Tentative de connexion : "${identifier}" (${userType})`);
    const UserModel = this.getAccountModel(userType);

    const isEmail = identifier.includes('@');
    const query = isEmail
      ? { email: identifier.toLowerCase().trim() }
      : { username: identifier.toLowerCase().trim() };

    console.log(`[AuthService] Recherche utilisateur par ${isEmail ? 'email' : 'username'} : "${identifier}"`);
    const user = await UserModel.findOne(query).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      console.warn(`[AuthService] ❌ Identifiants invalides pour "${identifier}"`);
      throw { code: ERROR_CODES.INVALID_CREDENTIALS, message: 'invalid_credentials' };
    }

    if (!user.isVerified) {
      console.warn(`[AuthService] Compte non vérifié pour "${identifier}"`);
      throw { code: ERROR_CODES.EMAIL_NOT_VERIFIED, message: 'email_not_verified' };
    }

    console.log(`[AuthService] ✅ Connexion réussie pour ${user.email}`);
    const tokens = await this.issueTokensForUserForType(user, userType);

    return {
      token: tokens.token,
      refreshToken: tokens.refreshToken,
      user: this.buildUserPayload(user, userType),
    };
  },

  // ── Reset de mot de passe ──────────────────────────────────────────────

  async requestPasswordReset({ email, locale = 'fr' }) {
    return this.requestPasswordResetForType({ email, userType: USER_TYPES.CLIENT, locale });
  },

  /** Envoie un OTP de reset de mot de passe par email */
  async requestPasswordResetForType({ email, userType, locale = 'fr' }) {
    console.log(`[AuthService] Reset mot de passe demandé pour ${email} (${userType})`);
    const UserModel = this.getAccountModel(userType);
    const user = await UserModel.findOne({ email });

    if (!user) throw { code: ERROR_CODES.USER_NOT_FOUND, message: 'account_not_found' };
    if (!user.isVerified) throw { code: ERROR_CODES.EMAIL_NOT_VERIFIED, message: 'email_not_verified' };

    const code = user.generatePasswordResetCode();
    await user.save({ validateBeforeSave: false });

    const displayName = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.name || 'Utilisateur';
    await sendPasswordResetEmail(user.email, code, displayName, locale, this.OTP_EXPIRES_IN_SECONDS);
    console.log(`[AuthService] OTP reset envoyé à ${email}`);
    return true;
  },

  async resetPassword({ email, code, password }) {
    return this.resetPasswordForType({ email, code, password, userType: USER_TYPES.CLIENT });
  },

  /** Réinitialise le mot de passe avec un code OTP valide */
  async resetPasswordForType({ email, code, password, userType }) {
    console.log(`[AuthService] Réinitialisation mot de passe pour ${email} (${userType})`);
    const UserModel = this.getAccountModel(userType);

    const user = await UserModel.findOne({
      email,
      passwordResetCode: code,
      passwordResetExpires: { $gt: Date.now() },
    });

    if (!user) throw { code: ERROR_CODES.INVALID_CODE, message: 'invalid_or_expired' };

    user.password = password;
    user.passwordResetCode = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    console.log(`[AuthService] ✅ Mot de passe réinitialisé pour ${email}`);
    const tokens = await this.issueTokensForUserForType(user, userType);
    return {
      token: tokens.token,
      refreshToken: tokens.refreshToken,
      user: this.buildUserPayload(user, userType),
    };
  },

  // ── Reset mot de passe en 3 étapes (OTP → resetToken → nouveau MDP) ────

  generatePasswordResetToken({ userId, userType, email }) {
    const normalizedUserType = userType === USER_TYPES.HOST ? USER_TYPES.HOST : USER_TYPES.CLIENT;
    return jwt.sign(
      { sub: String(userId), userType: normalizedUserType, email, purpose: 'password_reset' },
      config.jwt.secret,
      { expiresIn: this.PASSWORD_RESET_TOKEN_EXPIRES_IN }
    );
  },

  verifyPasswordResetToken(token) {
    const decoded = jwt.verify(token, config.jwt.secret);
    if (!decoded || decoded.purpose !== 'password_reset') {
      throw { code: ERROR_CODES.INVALID_TOKEN, message: 'invalid_token' };
    }
    return decoded;
  },

  /**
   * Étape 2/3 : Vérifier l'OTP de reset et retourner un resetToken temporaire
   */
  async verifyPasswordResetOtpForType({ email, code, userType }) {
    console.log(`[AuthService] Vérification OTP reset pour ${email} (${userType})`);
    const UserModel = this.getAccountModel(userType);

    const user = await UserModel.findOne({
      email,
      passwordResetCode: code,
      passwordResetExpires: { $gt: Date.now() },
    });

    if (!user) throw { code: ERROR_CODES.INVALID_CODE, message: 'invalid_or_expired' };

    const resetToken = this.generatePasswordResetToken({ userId: user._id, userType, email: user.email });
    console.log(`[AuthService] ✅ OTP reset valide, resetToken émis pour ${email}`);
    return { resetToken, user: this.buildUserPayload(user, userType) };
  },

  /**
   * Étape 3/3 : Réinitialiser le mot de passe avec le resetToken JWT
   */
  async resetPasswordWithTokenForType({ resetToken, password, userType }) {
    console.log(`[AuthService] Réinitialisation MDP avec resetToken (${userType})`);
    const decoded = this.verifyPasswordResetToken(resetToken);
    const decodedUserType = decoded.userType === USER_TYPES.HOST ? USER_TYPES.HOST : USER_TYPES.CLIENT;

    if (decodedUserType !== (userType === USER_TYPES.HOST ? USER_TYPES.HOST : USER_TYPES.CLIENT)) {
      throw { code: ERROR_CODES.INVALID_TOKEN, message: 'invalid_token' };
    }

    const UserModel = this.getAccountModel(decodedUserType);
    const user = await UserModel.findOne({
      _id: decoded.sub,
      email: decoded.email,
      passwordResetExpires: { $gt: Date.now() },
    }).select('+passwordResetCode +passwordResetExpires');

    if (!user) throw { code: ERROR_CODES.INVALID_TOKEN, message: 'invalid_or_expired' };

    user.password = password;
    user.passwordResetCode = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    console.log(`[AuthService] ✅ MDP réinitialisé via token pour ${user.email}`);
    const tokens = await this.issueTokensForUserForType(user, decodedUserType);
    return {
      token: tokens.token,
      refreshToken: tokens.refreshToken,
      user: this.buildUserPayload(user, decodedUserType),
    };
  },

  // ── Changement de mot de passe (utilisateur authentifié) ──────────────

  async changePassword({ userId, currentPassword, newPassword }) {
    return this.changePasswordForType({ userId, currentPassword, newPassword, userType: USER_TYPES.CLIENT });
  },

  /** Change le mot de passe d'un utilisateur connecté */
  async changePasswordForType({ userId, currentPassword, newPassword, userType }) {
    console.log(`[AuthService] Changement de MDP pour userId: ${userId} (${userType})`);
    const UserModel = this.getAccountModel(userType);
    const user = await UserModel.findById(userId).select('+password');

    if (!user) throw { code: ERROR_CODES.USER_NOT_FOUND, message: 'user_not_found' };

    const isCurrentPasswordCorrect = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordCorrect) {
      console.warn(`[AuthService] MDP actuel incorrect pour userId: ${userId}`);
      throw { code: ERROR_CODES.INVALID_PASSWORD, message: 'current_incorrect' };
    }

    const isSameAsOld = await user.comparePassword(newPassword);
    if (isSameAsOld) throw { code: ERROR_CODES.SAME_PASSWORD, message: 'same_as_old' };

    user.password = newPassword;
    await user.save();

    console.log(`[AuthService] ✅ MDP changé avec succès pour ${user.email}`);
    const safeUser = await UserModel.findById(userId).select('-password');
    if (!safeUser) throw { code: ERROR_CODES.USER_NOT_FOUND, message: 'user_not_found' };
    return this.buildUserPayload(safeUser, userType);
  },

  // ── Profil utilisateur ─────────────────────────────────────────────────

  async getUserProfile(userId) {
    return this.getUserProfileForType({ userId, userType: USER_TYPES.CLIENT });
  },

  async getPublicHostProfileByUsername({ username }) {
    return getPublicHostProfileByUsername({ username });
  },

  /** Retourne le profil complet de l'utilisateur */
  async getUserProfileForType({ userId, userType }) {
    console.log(`[AuthService] Récupération du profil pour userId: ${userId} (${userType})`);
    const UserModel = this.getAccountModel(userType);
    const user = await UserModel.findById(userId).select('-password');

    if (!user) throw { code: ERROR_CODES.USER_NOT_FOUND, message: 'user_not_found' };
    return this.buildUserPayload(user, userType);
  },

  /** Met à jour le profil utilisateur (name + profileImage) */
  async updateUserProfileForType({ userId, userType, name, profileImage }) {
    console.log(`[AuthService] Mise à jour du profil pour userId: ${userId} (${userType})`);
    const UserModel = this.getAccountModel(userType);
    const user = await UserModel.findById(userId).select('-password');

    if (!user) throw { code: ERROR_CODES.USER_NOT_FOUND, message: 'user_not_found' };

    let changed = false;

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length === 0) {
        throw { code: 'VALIDATION_ERROR', message: 'name_required' };
      }
      user.name = name.trim();
      changed = true;
      console.log(`[AuthService] name mis à jour : "${user.name}"`);
    }

    if (profileImage !== undefined) {
      if (profileImage !== null && (typeof profileImage !== 'string' || profileImage.trim().length === 0)) {
        throw { code: 'VALIDATION_ERROR', message: 'profile_image_invalid' };
      }
      user.profileImage = profileImage ? profileImage.trim() : null;
      changed = true;
      console.log(`[AuthService] profileImage mis à jour`);
    }

    if (changed) await user.save({ validateBeforeSave: false });

    return this.buildUserPayload(user, userType);
  },

  async completeClientRegistration({ userId, firstName, lastName, username, phone }) {
    console.log(`[AuthService] Finalisation inscription client pour userId=${userId}`);
    const UserModel = this.getAccountModel(USER_TYPES.CLIENT);
    const user = await UserModel.findById(userId);

    if (!user) throw { code: ERROR_CODES.USER_NOT_FOUND, message: 'user_not_found' };
    if (!user.isVerified) throw { code: ERROR_CODES.EMAIL_NOT_VERIFIED, message: 'email_not_verified' };

    const normalizedUsername = username.trim().toLowerCase();
    const normalizedPhone = phone.trim();
    const existingByUsername = await UserModel.findOne({ username: normalizedUsername, _id: { $ne: user._id } });
    if (existingByUsername) {
      throw { code: ERROR_CODES.USERNAME_EXISTS, message: 'username_already_taken' };
    }

    const existingByPhone = await UserModel.findOne({ phone: normalizedPhone, _id: { $ne: user._id } });
    if (existingByPhone) {
      throw { code: ERROR_CODES.PHONE_EXISTS, message: 'phone_already_taken' };
    }

    user.firstName = firstName.trim();
    user.lastName = lastName.trim();
    user.username = normalizedUsername;
    user.phone = normalizedPhone;
    user.accountStatus = ACCOUNT_STATUS.ACTIVE;
    user.isTerminated = true;
    await user.save();

    return {
      registrationCompleted: true,
      user: this.buildUserPayload(user, USER_TYPES.CLIENT),
    };
  },

  // ── Google OAuth 2.0 (CDC §4.2) ─────────────────────────────────────────

  async authenticateWithGoogle({ idToken, appType = 'client', locale = 'fr' }) {
    const validAppType = appType === 'pro' ? 'pro' : 'client';
    const userType = validAppType === 'pro' ? USER_TYPES.HOST : USER_TYPES.CLIENT;
    return this.authenticateWithGoogleForType({ idToken, userType, locale, appType: validAppType });
  },

  /**
   * Authentification via Google OAuth 2.0 (CDC §4.2)
   * Crée le compte si inexistant, ou met à jour si existant.
   * Le username est auto-généré depuis l'email pour les comptes Google.
   */
  async authenticateWithGoogleForType({ idToken, userType, locale = 'fr', appType }) {
    const normalizedUserType = userType === USER_TYPES.HOST ? USER_TYPES.HOST : USER_TYPES.CLIENT;
    const validAppType = appType === 'pro' ? 'pro' : 'client';
    const UserModel = getModel(normalizedUserType);

    let googleUserInfo;
    try {
      googleUserInfo = await googleAuthService.verifyIdToken(idToken.trim(), validAppType);
    } catch {
      throw new UnauthorizedError('auth.google.invalid_token');
    }
    if (!googleUserInfo.emailVerified) throw new ForbiddenError('auth.login.email_not_verified');

    let user = await UserModel.findOne({ email: googleUserInfo.email });
    let isNewUser = false;

    if (user) {
      console.log(`[AuthService] 👤 Utilisateur ${normalizedUserType} existant: ${user.email}`);
      let updateNeeded = false;

      if (!user.isVerified) { user.isVerified = true; updateNeeded = true; }
      if (!user.googleId && googleUserInfo.googleId) { user.googleId = googleUserInfo.googleId; updateNeeded = true; }
      if (!user.name && googleUserInfo.name) { user.name = googleUserInfo.name; updateNeeded = true; }
      if (!user.profileImage && googleUserInfo.picture) { user.profileImage = googleUserInfo.picture; updateNeeded = true; }
      if (!user.accountStatus || user.accountStatus === ACCOUNT_STATUS.INACTIVE) {
        user.accountStatus = normalizedUserType === USER_TYPES.HOST ? ACCOUNT_STATUS.PENDING : ACCOUNT_STATUS.ACTIVE;
        dirty = true;
      }
      if (updateNeeded) {
        await user.save();
        console.log(`[AuthService] 🔄 Profil ${normalizedUserType} mis à jour`);
      }
    } else {
      console.log(`[AuthService] 🆕 Création compte Google ${normalizedUserType}: ${googleUserInfo.email}`);

      // Auto-générer un username depuis la partie locale de l'email (ex: jean.dupont@→ jeandupont)
      const baseUsername = googleUserInfo.email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '').toLowerCase();
      let finalUsername = baseUsername;
      let usernameCounter = 0;
      // S'assurer de l'unicité du username généré
      while (await UserModel.findOne({ username: finalUsername })) {
        usernameCounter++;
        finalUsername = `${baseUsername}${usernameCounter}`;
      }
      console.log(`[AuthService] Username auto-généré pour Google : "${finalUsername}"`);

      const userData = {
        email: googleUserInfo.email,
        name: googleUserInfo.name || 'Utilisateur',
        username: finalUsername,
        googleId: googleUserInfo.googleId,
        profileImage: googleUserInfo.picture || null,
        locale: googleUserInfo.locale || locale,
        isVerified: true,
        accountStatus: normalizedUserType === USER_TYPES.HOST ? ACCOUNT_STATUS.PENDING : ACCOUNT_STATUS.ACTIVE,
      };

      user = new UserModel(userData);
      await user.save();
      isNewUser = true;
      console.log(`[AuthService] ✅ Compte Google ${normalizedUserType} créé (username: ${finalUsername})`);
    }

    const tokens = await this.issueTokensForUserForType(user, normalizedUserType);
    return {
      token: tokens.token,
      refreshToken: tokens.refreshToken,
      user: this.buildUserPayload(user, normalizedUserType),
      isNewUser,
    };
  }
}

export default authService;
