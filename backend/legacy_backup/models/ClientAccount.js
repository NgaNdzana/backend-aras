/**
 * Modèle ClientAccount - Collection MongoDB pour les comptes Clients
 *
 * Champs requis par le CDC Djulah (section 4.1 Inscription) :
 *   - nom (lastName), prénom (firstName), username (unique, alphanumérique),
 *     email (unique), téléphone (unique), mot de passe (>=8 chars)
 *
 * Architecture :
 *   - Collection séparée de HostAccount (pas de discriminatorKey)
 *   - refreshTokens stockés en tableau pour le multi-device
 *   - Vérification OTP 10 min selon CDC (§21.4 Limites système)
 */
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { ACCOUNT_STATUS } from '../utils/enums.js';

const clientAccountSchema = new mongoose.Schema(
  {
    // ── Identité (CDC §4.1) ────────────────────────────────────────────────
    firstName: {
      type: String,
      required: false, // Peut être absent pour comptes Google créés avant la MAJ
      trim: true,
    },
    lastName: {
      type: String,
      required: false,
      trim: true,
    },
    /**
     * name : champ synthétique = firstName + lastName (ou nom complet)
     * Conservé pour la compatibilité avec les comptes Google et l'affichage
     */
    name: {
      type: String,
      required: false,
      trim: true,
    },

    // ── Identifiant unique (CDC §4.1 : alphanumérique unique) ─────────────
    username: {
      type: String,
      unique: true,
      sparse: true,    // Permet null/undefined pour anciens comptes Google
      lowercase: true, // Stocké en minuscules pour la recherche insensible à la casse
      trim: true,
    },

    // ── Email (CDC §4.1 : adresse unique) ─────────────────────────────────
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    // ── Téléphone (CDC §4.1 : numéro unique) ──────────────────────────────
    phone: {
      type: String,
      unique: true,
      sparse: true,  // Optionnel pour les comptes Google sans téléphone
      trim: true,
    },

    // ── Bio / Description ─────────────────────────────────────────────────
    bio: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    // ── Authentification ──────────────────────────────────────────────────
    password: {
      type: String,
      required: function () {
        // Le mot de passe n'est pas requis pour les comptes créés via Google ou Apple
        // Ces comptes reçoivent un mot de passe temporaire généré automatiquement
        return !this.googleId && !this.appleId;
      },
      minlength: 8, // CDC §4.1 : "min 8 caractères"
      select: false, // Jamais renvoyé dans les requêtes par défaut
    },
    googleId: {
      type: String,
      sparse: true, // Permet null/undefined pour les comptes non-Google
    },
    // ── Identifiant Apple (Sign in with Apple) ────────────────────────────────
    // Correspond au champ `sub` du JWT Apple — identifiant stable unique par utilisateur
    // Reste identique même si l'utilisateur supprime/recrée son compte Apple
    // Note : un utilisateur peut avoir à la fois googleId ET appleId (comptes liés)
    appleId: {
      type: String,
      sparse: true, // Permet null/undefined pour les comptes non-Apple
    },

    // ── Profil ─────────────────────────────────────────────────────────────
    profileImage: {
      type: String,
      trim: true,
    },

    // ── Vérification compte ────────────────────────────────────────────────
    isVerified: {
      type: Boolean,
      default: false,
    },
    isTerminated: {
      type: Boolean,
      default: false,
    },
    mustUpdatePassword: {
      type: Boolean,
      default: false,
    },

    // ── Langue préférée ───────────────────────────────────────────────────
    locale: {
      type: String,
      default: 'fr',
    },

    // ── OTP de vérification d'email ───────────────────────────────────────
    // (CDC §21.4 : "Durée validité OTP: 10 minutes")
    verificationCode: {
      type: String,
      select: false,
    },
    verificationCodeExpires: {
      type: Date,
      select: false,
    },
    verificationCodeResentAt: {
      type: Date,
      select: false,
    },
    failedVerificationAttempts: {
      type: Number,
      default: 0,
      select: false,
    },
    verificationCodeSendCount: {
      type: Number,
      default: 0,
      select: false,
    },
    verificationCodeBlockedUntil: {
      type: Date,
      select: false,
    },

    // ── OTP de réinitialisation de mot de passe ────────────────────────────
    passwordResetCode: {
      type: String,
      select: false,
    },
    passwordResetExpires: {
      type: Date,
      select: false,
    },

    // ── Changement d'email (en attente de validation OTP) ─────────────────
    pendingEmail: {
      type: String,
      lowercase: true,
      trim: true,
      select: false,
    },
    emailChangeCode: {
      type: String,
      select: false,
    },
    emailChangeCodeExpires: {
      type: Date,
      select: false,
    },

    // ── Statut du compte ──────────────────────────────────────────────────
    accountStatus: {
      type: String,
      enum: Object.values(ACCOUNT_STATUS),
      default: ACCOUNT_STATUS.INACTIVE,
    },

    // ── Historique des propriétés consultées (max 200, plus récent en tête) ──
    propertyViewHistory: {
      type: [
        {
          propertyId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Property',
            required: true,
          },
          viewedAt: {
            type: Date,
            default: Date.now,
          },
        },
      ],
      default: [],
      select: false, // Sélectionner explicitement quand nécessaire
    },

    // ── Refresh tokens (multi-device, max 4 actifs) ───────────────────────
    refreshTokens: {
      type: [
        {
          tokenHash: { type: String, select: false },
          expiresAt: { type: Date, select: false },
          createdAt: { type: Date, default: Date.now, select: false },
          revokedAt: { type: Date, select: false },
          replacedByTokenHash: { type: String, select: false },
        },
      ],
      default: [],
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

// ── Hooks ──────────────────────────────────────────────────────────────────

/**
 * Avant sauvegarde : hacher le mot de passe si modifié
 * CDC §18.2 : "Hashage mots de passe: Bcrypt avec salt rounds: 10"
 */
clientAccountSchema.pre('save', async function (next) {
  // Auto-générer `name` depuis firstName + lastName si définis
  if ((this.isModified('firstName') || this.isModified('lastName')) && (this.firstName || this.lastName)) {
    const parts = [this.firstName, this.lastName].filter(Boolean);
    if (parts.length > 0) {
      this.name = parts.join(' ');
      console.log(`[ClientAccount] name auto-généré : "${this.name}"`);
    }
  }

  if (!this.isModified('password') || !this.password) return next();
  console.log('[ClientAccount] Hashage du mot de passe avec bcrypt (salt rounds: 10)');
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// ── Méthodes ───────────────────────────────────────────────────────────────

/**
 * Compare un mot de passe en clair avec le hash stocké
 */
clientAccountSchema.methods.comparePassword = async function (candidatePassword) {
  console.log(`[ClientAccount] Comparaison du mot de passe pour ${this.email}`);
  return bcrypt.compare(candidatePassword, this.password);
};

/**
 * Génère un code OTP à 6 chiffres valable 10 minutes (CDC §21.4)
 * @returns {string} Le code OTP généré
 */
clientAccountSchema.methods.generateVerificationCode = function () {
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  this.verificationCode = code;
  this.verificationCodeExpires = Date.now() + 10 * 60 * 1000; // ✅ 10 minutes (CDC)
  this.verificationCodeResentAt = Date.now();
  console.log(`[ClientAccount] OTP généré pour ${this.email}, expire dans 10 min`);
  return code;
};

/**
 * Génère un code OTP de réinitialisation de mot de passe valable 10 minutes
 * @returns {string} Le code OTP de reset
 */
clientAccountSchema.methods.generatePasswordResetCode = function () {
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  this.passwordResetCode = code;
  this.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
  console.log(`[ClientAccount] OTP reset password généré pour ${this.email}`);
  return code;
};

/**
 * Génère un code OTP de changement d'email valable 10 minutes
 * @returns {string} Le code OTP de changement d'email
 */
clientAccountSchema.methods.generateEmailChangeCode = function () {
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  this.emailChangeCode = code;
  this.emailChangeCodeExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
  console.log(`[ClientAccount] OTP changement email généré pour ${this.email}`);
  return code;
};

/**
 * Incrémente le compteur de tentatives de vérification échouées
 */
clientAccountSchema.methods.incrementFailedAttempts = function () {
  this.failedVerificationAttempts += 1;
  console.log(`[ClientAccount] Tentatives échouées pour ${this.email} : ${this.failedVerificationAttempts}`);
};

// ── Index ──────────────────────────────────────────────────────────────────
clientAccountSchema.index({ accountStatus: 1 });
clientAccountSchema.index({ googleId: 1 }, { sparse: true });
clientAccountSchema.index({ appleId: 1 }, { sparse: true });
clientAccountSchema.index({ isVerified: 1 });
clientAccountSchema.index({ username: 1 }, { sparse: true });
clientAccountSchema.index({ phone: 1 }, { sparse: true });
clientAccountSchema.index({ 'propertyViewHistory.viewedAt': -1 });

const ClientAccount =
  mongoose.models.ClientAccount ||
  mongoose.model('ClientAccount', clientAccountSchema);

export default ClientAccount;
