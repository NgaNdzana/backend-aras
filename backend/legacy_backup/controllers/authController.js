// controllers/authController.js
/**
 * Controller d'authentification Djulah
 *
 * Gère uniquement les requêtes/réponses HTTP.
 * Toute la logique métier est déléguée à authService.js.
 *Change juste les messages envoyés au user pour la route.
 En effet, cette route a pour but de dire au user si le username
 * Sign Up (CDC §4.1) : firstName, lastName, username, email, phone, password
 * Sign In (CDC §4.2) : identifier (username OU email) + password | Google OAuth
 */
import ResponseHandler from '../utils/responseHandler.js';
import authService from '../services/authService.js';
import { HOST_ROLES, USER_TYPES } from '../utils/enums.js';
import { AppError } from '../utils/AppError.js';
import { parsePhoneNumberFromString } from 'libphonenumber-js';

// ─────────────────────────────────────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────────────────────────────────────

const EMAIL_REGEX = /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,})+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,30}$/;

function isPhoneNumberValid(phone) {
  const parsedPhone = parsePhoneNumberFromString(phone);
  return !!parsedPhone && parsedPhone.isValid();
}

/**
 * Gestion centralisée des erreurs dans les controllers.
 * Si l'erreur est une AppError (lancée par le service), on la traduit et on
 * retourne la bonne réponse HTTP. Sinon, c'est une erreur inattendue (500).
 */
function handleError(res, req, error, context = '') {
  if (error instanceof AppError) {
    const message = req.t(error.i18nKey, error.i18nParams);
    switch (error.statusCode) {
      case 400: return error.fields?.length
        ? ResponseHandler.validationErrorWithMessage(res, message, error.fields)
        : ResponseHandler.validationError(res, message);
      case 401: return ResponseHandler.unauthorized(res, message);
      case 403: return ResponseHandler.forbidden(res, message);
      case 404: return ResponseHandler.notFound(res, message);
      case 409: return ResponseHandler.conflict(res, message, error.fields);
      case 429: return ResponseHandler.tooManyRequests(res, message);
      case 502: return ResponseHandler.serverError(res, message);
      default:  return ResponseHandler.serverError(res, message);
    }
  }
  if (context) console.error(`[AuthController] ❌ Erreur inattendue (${context}):`, error);
  return ResponseHandler.serverError(res, req.t('request.validation_error'), error);
}

/**
 * Valide les champs de finalisation de l'inscription client (étape 3)
 */
function validateClientRegistrationCompletionFields(req, { firstName, lastName, username, phoneNumber }) {
  const missingFields = [];
  if (!firstName) missingFields.push('firstName');
  if (!lastName) missingFields.push('lastName');
  if (!username) missingFields.push('username');
  if (!phoneNumber) missingFields.push('phoneNumber');

  if (missingFields.length > 0) {
    const fieldErrors = missingFields.map((f) => ({ field: f, code: 'REQUIRED', message: 'required' }));
    return { type: 'missing', fieldErrors };
  }

  if (!USERNAME_REGEX.test(username)) return { type: 'invalid_username' };
  if (!isPhoneNumberValid(phoneNumber)) return { type: 'invalid_phone' };
  if (firstName.trim().length === 0) return { type: 'firstname_required' };
  if (lastName.trim().length === 0) return { type: 'lastname_required' };

  return null;
}

/**
 * Valide les champs communs Sign Up (client et host)
 * Retourne null si tout est valide, ou un objet d'erreur sinon.
 */
function validateCommonSignUpFields(req, { firstName, lastName, username, email, phone, password }) {
  const missingFields = [];
  if (!firstName) missingFields.push('firstName');
  if (!lastName) missingFields.push('lastName');
  if (!username) missingFields.push('username');
  if (!email) missingFields.push('email');
  if (!phone) missingFields.push('phone');
  if (!password) missingFields.push('password');

  console.log(`[AuthController] Vérification des champs requis SignUp. Manquants: ${missingFields.join(', ') || 'aucun'}`);

  if (missingFields.length > 0) {
    const fieldErrors = missingFields.map((f) => ({ field: f, code: 'REQUIRED', message: 'required' }));
    return { type: 'missing', fieldErrors };
  }

  if (!EMAIL_REGEX.test(email)) return { type: 'invalid_email' };
  if (!USERNAME_REGEX.test(username)) return { type: 'invalid_username' };
  if (!isPhoneNumberValid(phone)) return { type: 'invalid_phone' };

  if (typeof password !== 'string' || password.length < 8) return { type: 'password_too_short' };
  if (/\s/.test(password)) return { type: 'password_no_space' };
  if (firstName.trim().length === 0) return { type: 'firstname_required' };
  if (lastName.trim().length === 0) return { type: 'lastname_required' };

  return null; // Tout est valide
}

export const checkClientUsernameAvailability = async (req, res) => {
  console.log('\n[AuthController] ── GET /api/auth/client/check-username ──');
  try {
    const username = authService.normalizeIdentifier(req.query.username || req.body?.username);

    if (!username) {
      return ResponseHandler.validationErrorWithMessage(res, req.t('auth.username_check.missing_username'), [{ field: 'username', code: 'REQUIRED', message: 'required' }]);
    }

    if (!USERNAME_REGEX.test(username)) {
      return ResponseHandler.validationErrorWithMessage(res, req.t('auth.register.invalid_username'), [{ field: 'username', code: 'INVALID', message: 'invalid' }]);
    }

    const result = await authService.checkClientUsernameAvailability({
      username,
    });

    const message = result.isTaken ? req.t('auth.username_check.unavailable') : req.t('auth.username_check.available');
    return ResponseHandler.successWithData(res, result.isTaken, message);
  } catch (error) {
    console.error('[AuthController] ❌ Erreur vérification disponibilité username (client):', error);
    return ResponseHandler.serverError(res, req.t('auth.username_check.failed'), error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// SIGN UP CLIENT (CDC §4.1)
// POST /api/auth/client/register
// Body: { firstName, lastName, username, email, phone, password }
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Inscription d'un nouveau client
 * Processus : validation → création compte (inactif) → envoi OTP email
 */
export const registerClient = async (req, res) => {
  console.log('\n[AuthController] ── POST /api/auth/client/register ──');
  try {
    const email = authService.normalizeIdentifier(req.body.email);
    const password = req.body.password;
    const confirmPassword = req.body.confirmPassword;

    console.log(`[AuthController] Inscription client étape 1 : email=${email}`);

    const missingFields = [];
    if (!email) missingFields.push('email');
    if (!password) missingFields.push('password');
    if (!confirmPassword) missingFields.push('confirmPassword');

    if (missingFields.length > 0) {
      const fieldErrors = missingFields.map((f) => ({ field: f, code: 'REQUIRED', message: 'required' }));
      return ResponseHandler.validationErrorWithMessage(res, req.t('auth.register.missing_fields'), fieldErrors);
    }

    if (!EMAIL_REGEX.test(email)) return ResponseHandler.validationError(res, req.t('auth.register.invalid_email'));
    if (typeof password !== 'string' || password.length < 8) return ResponseHandler.validationError(res, req.t('auth.reset.password_too_short'));
    if (/\s/.test(password)) return ResponseHandler.validationError(res, req.t('auth.reset.password_no_space'));
    if (confirmPassword !== password) return ResponseHandler.validationError(res, req.t('auth.reset.passwords_not_match'));

    const result = await authService.registerClientStepOne({
      email,
      password,
      locale: req.locale,
    });

    console.log(`[AuthController] Client inscrit étape 1 avec succès : ${email}`);
    return ResponseHandler.created(res, req.t('auth.register.success_check_email'), {
      ...result,
      nextStep: 'verify-otp',
      registrationCompleted: false,
    });
  } catch (error) {
    return handleError(res, req, error, 'registerClient');
  }
};

export const completeClientRegistration = async (req, res) => {
  console.log('\n[AuthController] ── POST /api/auth/client/complete-registration ──');
  try {
    const firstName = authService.normalizeIdentifier(req.body.firstName);
    const lastName = authService.normalizeIdentifier(req.body.lastName);
    const username = authService.normalizeIdentifier(req.body.username);
    const phoneNumber = authService.normalizeIdentifier(req.body.phoneNumber);

    const validationError = validateClientRegistrationCompletionFields(req, { firstName, lastName, username, phoneNumber });
    if (validationError) {
      if (validationError.type === 'missing') {
        return ResponseHandler.validationErrorWithMessage(res, req.t('auth.register.missing_fields'), validationError.fieldErrors);
      }
      if (validationError.type === 'invalid_username') return ResponseHandler.validationErrorWithMessage(res, req.t('auth.register.invalid_username'), [{ field: 'username', code: 'INVALID', message: 'invalid' }]);
      if (validationError.type === 'invalid_phone') return ResponseHandler.validationErrorWithMessage(res, req.t('auth.register.phone_invalid'), [{ field: 'phoneNumber', code: 'INVALID', message: 'invalid' }]);
      if (validationError.type === 'firstname_required') return ResponseHandler.validationErrorWithMessage(res, req.t('auth.register.first_name_required'), [{ field: 'firstName', code: 'REQUIRED', message: 'required' }]);
      if (validationError.type === 'lastname_required') return ResponseHandler.validationErrorWithMessage(res, req.t('auth.register.last_name_required'), [{ field: 'lastName', code: 'REQUIRED', message: 'required' }]);
    }

    const result = await authService.completeClientRegistration({
      userId: req.user?._id,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      username: username.trim(),
      phone: phoneNumber.trim(),
    });

    console.log(`[AuthController] ✅ Inscription client finalisée : ${req.user?._id}`);
    return ResponseHandler.successWithData(res, result, req.t('auth.register.client_step3_success'));
  } catch (error) {
    return handleError(res, req, error, 'completeClientRegistration');
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// SIGN UP HOST (CDC §4.1) - App Pro
// POST /api/auth/host/register
// Body: { firstName, lastName, username, email, phone, password, confirmPassword, hostRole }
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Inscription d'un nouveau host (bailleur, agent immobilier ou hôtel)
 * Champs supplémentaires : confirmPassword, hostRole
 */
export const registerHost = async (req, res) => {
  console.log('\n[AuthController] ── POST /api/auth/host/register ──');
  try {
    const email = authService.normalizeIdentifier(req.body.email);
    const password = req.body.password;
    const confirmPassword = req.body.confirmPassword;
    const firstName = authService.normalizeIdentifier(req.body.firstName);
    const lastName = authService.normalizeIdentifier(req.body.lastName);
    const username = authService.normalizeIdentifier(req.body.username);
    const phone = authService.normalizeIdentifier(req.body.phone);
    const hostRole = req.body.hostRole;

    console.log(`[AuthController] Inscription host : email=${email}, username=${username}, hostRole=${hostRole}`);

    // Validation des champs communs
    const validationError = validateCommonSignUpFields(req, { firstName, lastName, username, email, phone, password });
    if (validationError) {
      if (validationError.type === 'missing') {
        return ResponseHandler.validationErrorWithMessage(res, req.t('auth.register.missing_fields'), validationError.fieldErrors);
      }
      if (validationError.type === 'invalid_email') return ResponseHandler.validationError(res, req.t('auth.register.invalid_email'));
      if (validationError.type === 'invalid_username') return ResponseHandler.validationErrorWithMessage(res, req.t('auth.register.invalid_username'), [{ field: 'username', code: 'INVALID', message: 'invalid' }]);
      if (validationError.type === 'invalid_phone') return ResponseHandler.validationErrorWithMessage(res, req.t('auth.register.phone_invalid'), [{ field: 'phone', code: 'INVALID', message: 'invalid' }]);
      if (validationError.type === 'password_too_short') return ResponseHandler.validationError(res, req.t('auth.reset.password_too_short'));
      if (validationError.type === 'password_no_space') return ResponseHandler.validationError(res, req.t('auth.reset.password_no_space'));
    }

    // Validation confirmPassword (spécifique host)
    if (!confirmPassword) {
      return ResponseHandler.validationErrorWithMessage(res, req.t('auth.register.missing_fields'), [{ field: 'confirmPassword', code: 'REQUIRED', message: 'required' }]);
    }
    if (confirmPassword !== password) {
      return ResponseHandler.validationError(res, req.t('auth.reset.passwords_not_match'));
    }

    // Validation hostRole (CDC §3.2)
    if (!hostRole) {
      return ResponseHandler.validationErrorWithMessage(res, req.t('auth.register.host_role_required'), [{ field: 'hostRole', code: 'REQUIRED', message: 'required' }]);
    }
    if (!Object.values(HOST_ROLES).includes(hostRole)) {
      console.warn(`[AuthController] hostRole invalide : ${hostRole}`);
      return ResponseHandler.validationErrorWithMessage(res, req.t('auth.register.host_role_invalid'), [{ field: 'hostRole', code: 'INVALID', message: 'invalid' }]);
    }

    const result = await authService.registerUser({
      email,
      password,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      username: username.trim(),
      phone: phone.trim(),
      userType: USER_TYPES.HOST,
      hostRole,
      locale: req.locale,
    });

    console.log(`[AuthController] ✅ Host inscrit avec succès : ${email} (${hostRole})`);
    return ResponseHandler.created(res, req.t('auth.register.success_check_email'), result);

  } catch (error) {
    return handleError(res, req, error, 'registerHost');
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// SIGN IN CLIENT (CDC §4.2)
// POST /api/auth/client/login
// Body: { identifier, password }  — identifier = username OU email
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Connexion d'un client par username OU email + mot de passe
 * CDC §4.2 : "Connexion classique : Username + Mot de passe"
 */
export const loginClient = async (req, res) => {
  console.log('\n[AuthController] ── POST /api/auth/client/login ──');
  try {
    // Accepter "identifier" (nouveau champ CDC) ou "email" (rétrocompatibilité)
    const identifier = authService.normalizeIdentifier(req.body.identifier)
      || authService.normalizeIdentifier(req.body.email)
      || authService.normalizeIdentifier(req.body.username);
    const password = req.body.password;

    console.log(`[AuthController] Login client : identifier="${identifier}"`);

    if (!identifier || !password) {
      console.warn('[AuthController] Champs manquants pour le login client');
      return ResponseHandler.validationError(res, req.t('auth.login.missing_fields'));
    }

    const result = await authService.loginUserForType({
      identifier,
      password,
      userType: USER_TYPES.CLIENT,
    });

    console.log(`[AuthController] ✅ Client connecté : ${result.user?.email}`);
    return ResponseHandler.successWithData(res, result, req.t('auth.login.success'));

  } catch (error) {
    if (error.code === ERROR_CODES.INVALID_CREDENTIALS) {
      console.warn(`[AuthController] Identifiants invalides pour login client : ${req.body.identifier || req.body.email}`);
      return ResponseHandler.unauthorized(res, req.t('auth.login.invalid_credentials'));
    }
    if (error.code === ERROR_CODES.EMAIL_NOT_VERIFIED) {
      return ResponseHandler.forbidden(res, req.t('auth.login.email_not_verified'));
    }
    console.error('[AuthController] ❌ Erreur login client:', error);
    return ResponseHandler.serverError(res, req.t('auth.login.failed'), error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// SIGN IN HOST (CDC §4.2) - App Pro
// POST /api/auth/host/login
// Body: { identifier, password }
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Connexion d'un host par username OU email + mot de passe
 * Retourne le statut KYC dans le message pour guider l'utilisateur
 */
export const loginHost = async (req, res) => {
  console.log('\n[AuthController] ── POST /api/auth/host/login ──');
  try {
    const identifier = authService.normalizeIdentifier(req.body.identifier)
      || authService.normalizeIdentifier(req.body.email)
      || authService.normalizeIdentifier(req.body.username);
    const password = req.body.password;

    console.log(`[AuthController] Login host : identifier="${identifier}"`);

    if (!identifier || !password) {
      return ResponseHandler.validationError(res, req.t('auth.login.missing_fields'));
    }

    const result = await authService.loginUserForType({
      identifier,
      password,
      userType: USER_TYPES.HOST,
    });

    // Informer le host si son KYC est en attente (CDC §5.2)
    const isPendingKyc = result?.user?.kycStatus && result.user.kycStatus !== 'approved';
    const message = isPendingKyc ? req.t('auth.login.host_pending_kyc') : req.t('auth.login.success');

    console.log(`[AuthController] ✅ Host connecté : ${result.user?.email} (KYC: ${result.user?.kycStatus})`);
    return ResponseHandler.successWithData(res, result, message);

  } catch (error) {
    return handleError(res, req, error, 'loginHost');
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// REFRESH TOKENS
// ─────────────────────────────────────────────────────────────────────────────

export const refreshTokenClient = async (req, res) => {
  console.log('\n[AuthController] ── POST /api/auth/client/token/refresh ──');
  try {
    const refreshToken = authService.normalizeIdentifier(req.query.refreshToken)
      || authService.normalizeIdentifier(req.body?.refreshToken);
    if (!refreshToken) {
      return ResponseHandler.validationError(res, req.t('auth.refresh.missing_token'));
    }
    const result = await authService.refreshAccessTokenForType({ refreshToken, userType: USER_TYPES.CLIENT });
    console.log(`[AuthController] ✅ Token rafraîchi (client)`);
    return ResponseHandler.successWithData(res, result, req.t('auth.refresh.success'));
  } catch (error) {
    return handleError(res, req, error, 'refreshTokenClient');
  }
};

export const refreshTokenHost = async (req, res) => {
  console.log('\n[AuthController] ── POST /api/auth/host/token/refresh ──');
  try {
    const refreshToken = authService.normalizeIdentifier(req.query.refreshToken)
      || authService.normalizeIdentifier(req.body?.refreshToken);
    if (!refreshToken) {
      return ResponseHandler.validationError(res, req.t('auth.refresh.missing_token'));
    }
    const result = await authService.refreshAccessTokenForType({ refreshToken, userType: USER_TYPES.HOST });
    console.log(`[AuthController] ✅ Token fraîchi (host)`);
    return ResponseHandler.successWithData(res, result, req.t('auth.refresh.success'));
  } catch (error) {
    return handleError(res, req, error, 'refreshTokenHost');
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// GOOGLE OAUTH 2.0 (CDC §4.2)
// POST /api/auth/client/google | /api/auth/host/google
// Body: { idToken }
// ─────────────────────────────────────────────────────────────────────────────

export const googleCompleteClient = async (req, res) => {
  console.log('\n[AuthController] ── POST /api/auth/client/google/complete ──');
  try {
    const { googleVerifiedToken, firstName, lastName, username, password, phoneNumber } = req.body;
    if (!googleVerifiedToken) return ResponseHandler.validationError(res, req.t('auth.google.token_required'));
    const result = await authService.googleCompleteProfileForType({
      googleVerifiedToken,
      firstName,
      lastName,
      username,
      password,
      phoneNumber,
      userType: USER_TYPES.CLIENT,
    });
    return ResponseHandler.successWithData(res, result, req.t('auth.google.success'));
  } catch (error) {
    return handleError(res, req, error, 'googleCompleteClient');
  }
};

export const googleCompleteHost = async (req, res) => {
  console.log('\n[AuthController] ── POST /api/auth/host/google/complete ──');
  try {
    const { googleVerifiedToken, firstName, lastName, username, password, phoneNumber, hostRole } = req.body;
    if (!googleVerifiedToken) return ResponseHandler.validationError(res, req.t('auth.google.token_required'));
    const result = await authService.googleCompleteProfileForType({
      googleVerifiedToken,
      firstName,
      lastName,
      username,
      password,
      phoneNumber,
      userType: USER_TYPES.HOST,
      hostRole,
    });
    return ResponseHandler.successWithData(res, result, req.t('auth.google.success'));
  } catch (error) {
    return handleError(res, req, error, 'googleCompleteHost');
  }
};

export const googleAuthClient = async (req, res) => {
  console.log('\n[AuthController] ── POST /api/auth/client/google ──');
  try {
    const { idToken } = req.body;
    if (!idToken || typeof idToken !== 'string' || idToken.trim() === '') {
      return ResponseHandler.validationError(res, req.t('auth.google.token_required'));
    }
    const result = await authService.authenticateWithGoogleForType({
      idToken,
      userType: USER_TYPES.CLIENT,
      locale: req.locale,
      appType: 'client',
    });
    console.log(`[AuthController] ✅ Google auth client : ${result.user?.email} (nouveau: ${result.isNewUser}, profilComplet: ${result.registrationCompleted})`);

    let message;
    if (result.isNewUser) {
      message = req.t('auth.google.new_user_password_sent');
    } else if (!result.registrationCompleted) {
      message = req.t('auth.google.complete_profile_required');
    } else {
      message = req.t('auth.google.success');
    }

    return ResponseHandler.successWithData(res, result, message);
  } catch (error) {
    return handleError(res, req, error, 'googleAuthClient');
  }
};

export const googleAuthHost = async (req, res) => {
  console.log('\n[AuthController] ── POST /api/auth/host/google ──');
  try {
    const { idToken } = req.body;
    if (!idToken || typeof idToken !== 'string' || idToken.trim() === '') {
      return ResponseHandler.validationError(res, req.t('auth.google.token_required'));
    }
    const result = await authService.authenticateWithGoogleForType({
      idToken,
      userType: USER_TYPES.HOST,
      locale: req.locale,
      appType: 'pro',
    });
    console.log(`[AuthController] ✅ Google auth host : ${result.user?.email} (nouveau: ${result.isNewUser})`);
    return ResponseHandler.successWithData(res, result, req.t('auth.google.success'));
  } catch (error) {
    return handleError(res, req, error, 'googleAuthHost');
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// APPLE SIGN-IN (CDC §4.2)
// POST /api/auth/client/apple | /api/auth/host/apple
//
// Body attendu depuis le frontend :
//   {
//     identityToken: string,   // JWT signé par Apple (OBLIGATOIRE)
//     firstName:     string,   // Prénom — fourni UNIQUEMENT à la 1ère connexion Apple
//     lastName:      string,   // Nom    — fourni UNIQUEMENT à la 1ère connexion Apple
//   }
//
// Pourquoi firstName/lastName dans le body ?
//   Apple envoie le nom de l'utilisateur séparément du JWT identityToken,
//   directement dans la réponse du SDK côté frontend.
//   Ce nom n'est disponible QU'UNE SEULE FOIS (1ère autorisation).
//   Le frontend DOIT donc le transmettre au backend dès la 1ère connexion.
//   Après, Apple ne le fournit plus — le backend ne peut plus le récupérer.
// ─────────────────────────────────────────────────────────────────────────────

export const appleAuthClient = async (req, res) => {
  console.log('\n[AuthController] ── POST /api/auth/client/apple ──');
  try {
    const { identityToken, firstName, lastName } = req.body;

    // Validation : le identityToken est obligatoire
    if (!identityToken || typeof identityToken !== 'string' || identityToken.trim() === '') {
      return ResponseHandler.validationError(res, req.t('auth.apple.token_required'));
    }

    const result = await authService.authenticateWithAppleForType({
      identityToken,
      userType: USER_TYPES.CLIENT,
      locale: req.locale,
      appType: 'client',
      // firstName et lastName sont optionnels — disponibles uniquement à la 1ère connexion
      firstName: firstName || null,
      lastName: lastName || null,
    });

    console.log(`[AuthController] ✅ Apple auth client : ${result.user?.email || result.user?.id} (nouveau: ${result.isNewUser}, profilComplet: ${result.registrationCompleted})`);

    // Choisir le message de réponse selon l'état du compte
    let message;
    if (result.isNewUser) {
      // Nouvel utilisateur : mot de passe temporaire envoyé par email
      message = req.t('auth.apple.new_user_password_sent');
    } else if (!result.registrationCompleted) {
      // Utilisateur existant dont le profil n'est pas encore complet (step 3)
      message = req.t('auth.apple.complete_profile_required');
    } else {
      // Connexion classique réussie
      message = req.t('auth.apple.success');
    }

    return ResponseHandler.successWithData(res, result, message);

  } catch (error) {
    if (error.code === ERROR_CODES.INVALID_TOKEN) {
      return ResponseHandler.unauthorized(res, req.t('auth.apple.invalid_token', { error: error.details }));
    }
    if (error.code === ERROR_CODES.EMAIL_NOT_VERIFIED) {
      return ResponseHandler.validationError(res, req.t('auth.apple.email_not_verified'));
    }
    console.error('[AuthController] ❌ Erreur Apple auth (client):', error);
    return ResponseHandler.serverError(res, req.t('auth.apple.failed'), error);
  }
};

export const appleAuthHost = async (req, res) => {
  console.log('\n[AuthController] ── POST /api/auth/host/apple ──');
  try {
    const { identityToken, firstName, lastName } = req.body;

    if (!identityToken || typeof identityToken !== 'string' || identityToken.trim() === '') {
      return ResponseHandler.validationError(res, req.t('auth.apple.token_required'));
    }

    const result = await authService.authenticateWithAppleForType({
      identityToken,
      userType: USER_TYPES.HOST,
      locale: req.locale,
      appType: 'client', // Les hôtes utilisent aussi le clientIdClient Apple
      firstName: firstName || null,
      lastName: lastName || null,
    });

    console.log(`[AuthController] ✅ Apple auth host : ${result.user?.email || result.user?.id} (nouveau: ${result.isNewUser})`);
    return ResponseHandler.successWithData(res, result, req.t('auth.apple.success'));

  } catch (error) {
    if (error.code === ERROR_CODES.INVALID_TOKEN) {
      return ResponseHandler.unauthorized(res, req.t('auth.apple.invalid_token', { error: error.details }));
    }
    if (error.code === ERROR_CODES.EMAIL_NOT_VERIFIED) {
      return ResponseHandler.validationError(res, req.t('auth.apple.email_not_verified'));
    }
    console.error('[AuthController] ❌ Erreur Apple auth (host):', error);
    return ResponseHandler.serverError(res, req.t('auth.apple.failed'), error);
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// VÉRIFICATION OTP
// POST /api/auth/client/verify-otp | /api/auth/host/verify-otp
// Body: { email, otp } ou { email, code }
// ─────────────────────────────────────────────────────────────────────────────

export const verifyEmailClient = async (req, res) => {
  console.log('\n[AuthController] ── POST /api/auth/client/verify-otp ──');
  try {
    const email = authService.normalizeIdentifier(req.body.email);
    const code = authService.normalizeIdentifier(req.body.code) || authService.normalizeIdentifier(req.body.otp);

    console.log(`[AuthController] Vérification OTP client : email=${email}`);

    if (!email || !code) {
      const missingFields = [];
      if (!email) missingFields.push('email');
      if (!code) missingFields.push('code');
      const fieldErrors = missingFields.map((f) => ({ field: f, code: 'REQUIRED', message: 'required' }));
      if (missingFields.length === 1) {
        const msg = missingFields[0] === 'email' ? req.t('auth.resend.email_required') : req.t('auth.verify.code_required');
        return ResponseHandler.validationErrorWithMessage(res, msg, fieldErrors);
      }
      return ResponseHandler.validationErrorWithMessage(res, req.t('auth.verify.missing_fields'), fieldErrors);
    }

    const result = await authService.verifyEmailCodeForType({ email, code, userType: USER_TYPES.CLIENT });
    console.log(`[AuthController] ✅ OTP vérifié (client) : ${email}`);
    const message = result.registrationCompleted ? req.t('auth.verify.success') : req.t('auth.verify.client_step3_required');
    return ResponseHandler.successWithData(res, result, message);
  } catch (error) {
    return handleError(res, req, error, 'verifyEmailClient');
  }
};

export const verifyEmailHost = async (req, res) => {
  console.log('\n[AuthController] ── POST /api/auth/host/verify-otp ──');
  try {
    const email = authService.normalizeIdentifier(req.body.email);
    const code = authService.normalizeIdentifier(req.body.code) || authService.normalizeIdentifier(req.body.otp);

    if (!email || !code) {
      const missingFields = [];
      if (!email) missingFields.push('email');
      if (!code) missingFields.push('code');
      const fieldErrors = missingFields.map((f) => ({ field: f, code: 'REQUIRED', message: 'required' }));
      if (missingFields.length === 1) {
        const msg = missingFields[0] === 'email' ? req.t('auth.resend.email_required') : req.t('auth.verify.code_required');
        return ResponseHandler.validationErrorWithMessage(res, msg, fieldErrors);
      }
      return ResponseHandler.validationErrorWithMessage(res, req.t('auth.verify.missing_fields'), fieldErrors);
    }

    const result = await authService.verifyEmailCodeForType({ email, code, userType: USER_TYPES.HOST });
    console.log(`[AuthController] ✅ OTP vérifié, host activé (PENDING KYC) : ${email}`);
    return ResponseHandler.successWithData(res, result, req.t('auth.verify.host_success_pending_kyc'));
  } catch (error) {
    return handleError(res, req, error, 'verifyEmailHost');
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// RENVOI DE L'OTP
// POST /api/auth/client/resend-otp | /api/auth/host/resend-otp
// ─────────────────────────────────────────────────────────────────────────────

export const resendVerificationCodeClient = async (req, res) => {
  console.log('\n[AuthController] ── POST /api/auth/client/resend-otp ──');
  try {
    const email = authService.normalizeIdentifier(req.body.email);
    if (!email) return ResponseHandler.validationError(res, req.t('auth.resend.email_required'));
    await authService.resendVerificationCodeForType({ email, userType: USER_TYPES.CLIENT, locale: req.locale });
    console.log(`[AuthController] OTP renvoyé (client) : ${email}`);
    return ResponseHandler.successWithMessage(res, req.t('auth.resend.success'));
  } catch (error) {
    return handleError(res, req, error, 'resendOtpClient');
  }
};

export const resendVerificationCodeHost = async (req, res) => {
  console.log('\n[AuthController] ── POST /api/auth/host/resend-otp ──');
  try {
    const email = authService.normalizeIdentifier(req.body.email);
    if (!email) return ResponseHandler.validationError(res, req.t('auth.resend.email_required'));
    await authService.resendVerificationCodeForType({ email, userType: USER_TYPES.HOST, locale: req.locale });
    return ResponseHandler.successWithMessage(res, req.t('auth.resend.success'));
  } catch (error) {
    return handleError(res, req, error, 'resendOtpHost');
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// MOT DE PASSE OUBLIÉ / RÉINITIALISATION
// ─────────────────────────────────────────────────────────────────────────────

export const forgotPasswordClient = async (req, res) => {
  console.log('\n[AuthController] ── POST /api/auth/client/forgot-password ──');
  try {
    const email = authService.normalizeIdentifier(req.body.email);
    if (!email) return ResponseHandler.validationError(res, req.t('auth.forgot.email_required'));
    await authService.requestPasswordResetForType({ email, userType: USER_TYPES.CLIENT, locale: req.locale });
    console.log(`[AuthController] OTP reset envoyé (client) : ${email}`);
    return ResponseHandler.successWithMessage(res, req.t('auth.forgot.success'));
  } catch (error) {
    return handleError(res, req, error, 'forgotPasswordClient');
  }
};

export const forgotPasswordHost = async (req, res) => {
  console.log('\n[AuthController] ── POST /api/auth/host/forgot-password ──');
  try {
    const email = authService.normalizeIdentifier(req.body.email);
    if (!email) return ResponseHandler.validationError(res, req.t('auth.forgot.email_required'));
    await authService.requestPasswordResetForType({ email, userType: USER_TYPES.HOST, locale: req.locale });
    return ResponseHandler.successWithMessage(res, req.t('auth.forgot.success'));
  } catch (error) {
    return handleError(res, req, error, 'forgotPasswordHost');
  }
};

export const verifyResetOtpClient = async (req, res) => {
  console.log('\n[AuthController] ── POST /api/auth/client/verify-reset-otp ──');
  try {
    const email = authService.normalizeIdentifier(req.body.email);
    const code = authService.normalizeIdentifier(req.body.code) || authService.normalizeIdentifier(req.body.otp);
    const missingFields = [];
    if (!email) missingFields.push('email');
    if (!code) missingFields.push('otp');
    if (missingFields.length) {
      const fieldErrors = missingFields.map((f) => ({ field: f, code: 'REQUIRED', message: 'required' }));
      return ResponseHandler.validationErrorWithMessage(res, req.t('auth.verify.missing_fields'), fieldErrors);
    }
    const result = await authService.verifyPasswordResetOtpForType({ email, code, userType: USER_TYPES.CLIENT });
    console.log(`[AuthController] ✅ OTP reset vérifié (client) : ${email}`);
    return ResponseHandler.successWithData(res, result, req.t('auth.verify.success'));
  } catch (error) {
    return handleError(res, req, error, 'verifyResetOtpClient');
  }
};

export const verifyResetOtpHost = async (req, res) => {
  console.log('\n[AuthController] ── POST /api/auth/host/verify-reset-otp ──');
  try {
    const email = authService.normalizeIdentifier(req.body.email);
    const code = authService.normalizeIdentifier(req.body.code) || authService.normalizeIdentifier(req.body.otp);
    const missingFields = [];
    if (!email) missingFields.push('email');
    if (!code) missingFields.push('otp');
    if (missingFields.length) {
      const fieldErrors = missingFields.map((f) => ({ field: f, code: 'REQUIRED', message: 'required' }));
      return ResponseHandler.validationErrorWithMessage(res, req.t('auth.verify.missing_fields'), fieldErrors);
    }
    const result = await authService.verifyPasswordResetOtpForType({ email, code, userType: USER_TYPES.HOST });
    return ResponseHandler.successWithData(res, result, req.t('auth.verify.success'));
  } catch (error) {
    return handleError(res, req, error, 'verifyResetOtpHost');
  }
};

export const resetPasswordClient = async (req, res) => {
  console.log('\n[AuthController] ── POST /api/auth/client/reset-password ──');
  try {
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader && authHeader.startsWith('Bearer') ? authHeader.split(' ')[1] : null;
    const email = authService.normalizeIdentifier(req.body.email);
    const code = authService.normalizeIdentifier(req.body.code) || authService.normalizeIdentifier(req.body.otp);
    const resetToken = bearerToken || authService.normalizeIdentifier(req.body.resetToken) || authService.normalizeIdentifier(req.body.token);
    const password = req.body.password || req.body.newPassword;
    const confirmPassword = req.body.confirmPassword || req.body.confirmNewPassword;

    if ((!resetToken && (!email || !code)) || !password) return ResponseHandler.validationError(res, req.t('auth.reset.missing_fields'));
    if (confirmPassword !== undefined && password !== confirmPassword) return ResponseHandler.validationError(res, req.t('auth.reset.passwords_not_match'));
    if (password.length < 8) return ResponseHandler.validationError(res, req.t('auth.reset.password_too_short'));

    const result = resetToken
      ? await authService.resetPasswordWithTokenForType({ resetToken, password, userType: USER_TYPES.CLIENT })
      : await authService.resetPasswordForType({ email, code, password, userType: USER_TYPES.CLIENT });

    console.log(`[AuthController] ✅ Mot de passe réinitialisé (client)`);
    return ResponseHandler.successWithData(res, result, req.t('auth.reset.success'));
  } catch (error) {
    return handleError(res, req, error, 'resetPasswordClient');
  }
};

export const resetPasswordHost = async (req, res) => {
  console.log('\n[AuthController] ── POST /api/auth/host/reset-password ──');
  try {
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader && authHeader.startsWith('Bearer') ? authHeader.split(' ')[1] : null;
    const email = authService.normalizeIdentifier(req.body.email);
    const code = authService.normalizeIdentifier(req.body.code) || authService.normalizeIdentifier(req.body.otp);
    const resetToken = bearerToken || authService.normalizeIdentifier(req.body.resetToken) || authService.normalizeIdentifier(req.body.token);
    const password = req.body.password || req.body.newPassword;
    const confirmPassword = req.body.confirmPassword || req.body.confirmNewPassword;

    if ((!resetToken && (!email || !code)) || !password) return ResponseHandler.validationError(res, req.t('auth.reset.missing_fields'));
    if (confirmPassword !== undefined && password !== confirmPassword) return ResponseHandler.validationError(res, req.t('auth.reset.passwords_not_match'));
    if (password.length < 8) return ResponseHandler.validationError(res, req.t('auth.reset.password_too_short'));

    const result = resetToken
      ? await authService.resetPasswordWithTokenForType({ resetToken, password, userType: USER_TYPES.HOST })
      : await authService.resetPasswordForType({ email, code, password, userType: USER_TYPES.HOST });

    return ResponseHandler.successWithData(res, result, req.t('auth.reset.success'));
  } catch (error) {
    return handleError(res, req, error, 'resetPasswordHost');
  }
};

// ─────────────────────────────────────────────────────────────────────────────
// PROFIL & CHANGEMENT DE MOT DE PASSE (routes protégées)
// ─────────────────────────────────────────────────────────────────────────────

export const getProfileClient = async (req, res) => {
  console.log(`\n[AuthController] ── GET /api/auth/client/me (userId: ${req.user._id}) ──`);
  try {
    const userProfile = await authService.getUserProfileForType({ userId: req.user._id, userType: USER_TYPES.CLIENT });
    return ResponseHandler.successWithData(res, userProfile, req.t('auth.profile.success'));
  } catch (error) {
    return handleError(res, req, error, 'getProfileClient');
  }
};

export const getProfileHost = async (req, res) => {
  try {
    const userProfile = await authService.getUserProfileForType({ userId: req.user._id, userType: USER_TYPES.HOST });
    return ResponseHandler.successWithData(res, userProfile, req.t('auth.profile.success'));
  } catch (error) {
    return handleError(res, req, error, 'getProfileHost');
  }
};

export const updateProfileClient = async (req, res) => {
  console.log(`\n[AuthController] ── PUT /api/auth/client/me (userId: ${req.user._id}) ──`);
  try {
    const name = req.body?.name ?? req.body?.fullName ?? req.body?.fullname ?? req.body?.username;
    const uploadedUrl = req.file?.path || req.file?.secure_url || null;
    const profileImage = uploadedUrl || (req.body?.profileImage ?? undefined);

    if (name === undefined && profileImage === undefined) {
      return ResponseHandler.validationErrorWithMessage(res, req.t ? req.t('auth.profile.update.missing_fields') : 'Nothing to update.', [
        { field: 'name', code: 'OPTIONAL', message: 'optional' },
        { field: 'profileImage', code: 'OPTIONAL', message: 'optional' },
      ]);
    }

    const updated = await authService.updateUserProfileForType({ userId: req.user._id, userType: USER_TYPES.CLIENT, name, profileImage });
    console.log(`[AuthController] ✅ Profil client mis à jour`);
    return ResponseHandler.successWithData(res, updated, req.t ? req.t('auth.profile.update.success') : 'Profile updated.');
  } catch (error) {
    return handleError(res, req, error, 'updateProfileClient');
  }
};

export const updateProfileHost = async (req, res) => {
  try {
    const name = req.body?.name ?? req.body?.fullName ?? req.body?.fullname ?? req.body?.username;
    const uploadedUrl = req.file?.path || req.file?.secure_url || null;
    const profileImage = uploadedUrl || (req.body?.profileImage ?? undefined);

    if (name === undefined && profileImage === undefined) {
      return ResponseHandler.validationErrorWithMessage(res, req.t('auth.profile.update.missing_fields'), [
        { field: 'name', code: 'OPTIONAL', message: 'optional' },
        { field: 'profileImage', code: 'OPTIONAL', message: 'optional' },
      ]);
    }

    const updated = await authService.updateUserProfileForType({ userId: req.user._id, userType: USER_TYPES.HOST, name, profileImage });
    return ResponseHandler.successWithData(res, updated, req.t('auth.profile.update.success'));
  } catch (error) {
    return handleError(res, req, error, 'updateProfileHost');
  }
};

export const changePasswordClient = async (req, res) => {
  console.log(`\n[AuthController] ── PUT /api/auth/client/update-password (userId: ${req.user._id}) ──`);
  try {
    const { currentPassword, newPassword, confirmNewPassword } = req.body;
    if (!currentPassword || !newPassword || !confirmNewPassword) return ResponseHandler.validationError(res, req.t('auth.change_password.missing_fields'));
    if (newPassword.length < 8) return ResponseHandler.validationError(res, req.t('auth.change_password.too_short'));
    if (newPassword !== confirmNewPassword) return ResponseHandler.validationError(res, req.t('auth.change_password.not_match'));

    const user = await authService.changePasswordForType({ userId: req.user._id, currentPassword, newPassword, userType: USER_TYPES.CLIENT });
    console.log(`[AuthController] ✅ MDP changé (client)`);
    return ResponseHandler.successWithData(res, { user }, req.t('auth.change_password.success'));
  } catch (error) {
    return handleError(res, req, error, 'changePasswordClient');
  }
};

export const changePasswordHost = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmNewPassword } = req.body;
    if (!currentPassword || !newPassword || !confirmNewPassword) return ResponseHandler.validationError(res, req.t('auth.change_password.missing_fields'));
    if (newPassword.length < 8) return ResponseHandler.validationError(res, req.t('auth.change_password.too_short'));
    if (newPassword !== confirmNewPassword) return ResponseHandler.validationError(res, req.t('auth.change_password.not_match'));

    const user = await authService.changePasswordForType({ userId: req.user._id, currentPassword, newPassword, userType: USER_TYPES.HOST });
    return ResponseHandler.successWithData(res, { user }, req.t('auth.change_password.success'));
  } catch (error) {
    return handleError(res, req, error, 'changePasswordHost');
  }
};
