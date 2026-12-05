/**
 * Modèle HostAccount - Collection MongoDB pour les comptes Hosts (app pro)
 *
 * Champs requis par le CDC Djulah (section 4.1 Inscription) :
 *   - nom (lastName), prénom (firstName), username (unique, alphanumérique),
 *     email (unique), téléphone (unique), mot de passe (>=8 chars)
 *
 * Champs spécifiques Host :
 *   - hostRole (Bailleur | Agent immobilier | Hôtel)
 *   - kycStatus + kycSubmission (documents KYC)
 */
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { ACCOUNT_STATUS, HOST_ROLES, KYC_STATUS } from '../utils/enums.js';

const hostAccountSchema = new mongoose.Schema(
  {
    // ── Identité (CDC §4.1) ────────────────────────────────────────────────
    firstName: {
      type: String,
      required: false,
      trim: true,
    },
    lastName: {
      type: String,
      required: false,
      trim: true,
    },
    /**
     * name : champ synthétique = firstName + lastName (ou nom complet)
     * Conservé pour compatibilité et affichage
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
      lowercase: true, // Stocké en minuscules pour la cohérence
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
      sparse: true,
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
        return !this.googleId;
      },
      minlength: 8, // CDC §4.1 : "min 8 caractères"
      select: false,
    },
    googleId: {
      type: String,
      sparse: true,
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

    // ── Langue préférée ───────────────────────────────────────────────────
    locale: {
      type: String,
      default: 'fr',
    },

    // ── Champs spécifiques Host ───────────────────────────────────────────
    /**
     * Type de host (CDC §3.2) :
     *   - proprietaire (Bailleur)
     *   - agent_immobilier (Agent immobilier)
     *   - hotel (Hôtel)
     */
    hostRole: {
      type: String,
      enum: Object.values(HOST_ROLES),
    },

    /**
     * Statut KYC (CDC §5.2) :
     *   - not_submitted : documents pas encore soumis
     *   - pending       : documents soumis, en attente de validation admin
     *   - under_review  : en cours d'examen
     *   - approved      : documents validés, host peut publier
     *   - rejected      : documents non conformes
     */
    kycStatus: {
      type: String,
      enum: Object.values(KYC_STATUS),
      default: KYC_STATUS.NOT_SUBMITTED,
    },

    /**
     * Documents KYC soumis (CDC §5.1)
     * Les documents requis varient selon le type de host :
     *   - Bailleur      : CNI (avant + arrière) + preuve de propriété
     *   - Agent immo    : CNI + carte professionnelle
     *   - Hôtel         : Registre de commerce + licence d'exploitation
     */
    kycSubmission: {
      submittedAt: { type: Date },
      reviewedAt: { type: Date },
      rejectionReason: { type: String, trim: true },
      documents: {
        idCardFront: { type: String, trim: true },
        idCardBack: { type: String, trim: true },
        selfiePhoto: { type: String, trim: true },
        proCardFront: { type: String, trim: true },
        proCardBack: { type: String, trim: true },
        additionalDocs: [{ type: String, trim: true }],
      },
    },

    // ── OTP de vérification d'email (CDC §21.4 : 10 min) ─────────────────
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
hostAccountSchema.pre('save', async function (next) {
  // Auto-générer `name` depuis firstName + lastName si définis
  if ((this.isModified('firstName') || this.isModified('lastName')) && (this.firstName || this.lastName)) {
    const parts = [this.firstName, this.lastName].filter(Boolean);
    if (parts.length > 0) {
      this.name = parts.join(' ');
      console.log(`[HostAccount] name auto-généré : "${this.name}"`);
    }
  }

  if (!this.isModified('password') || !this.password) return next();
  console.log('[HostAccount] Hashage du mot de passe avec bcrypt (salt rounds: 10)');
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

// ── Méthodes ───────────────────────────────────────────────────────────────

/**
 * Compare un mot de passe en clair avec le hash stocké
 */
hostAccountSchema.methods.comparePassword = async function (candidatePassword) {
  console.log(`[HostAccount] Comparaison du mot de passe pour ${this.email}`);
  return bcrypt.compare(candidatePassword, this.password);
};

/**
 * Génère un code OTP à 6 chiffres valable 10 minutes (CDC §21.4)
 * @returns {string} Le code OTP généré
 */
hostAccountSchema.methods.generateVerificationCode = function () {
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  this.verificationCode = code;
  this.verificationCodeExpires = Date.now() + 10 * 60 * 1000; // ✅ 10 minutes (CDC)
  this.verificationCodeResentAt = Date.now();
  console.log(`[HostAccount] OTP généré pour ${this.email}, expire dans 10 min`);
  return code;
};

/**
 * Génère un code OTP de réinitialisation de mot de passe valable 10 minutes
 * @returns {string} Le code OTP de reset
 */
hostAccountSchema.methods.generatePasswordResetCode = function () {
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  this.passwordResetCode = code;
  this.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
  console.log(`[HostAccount] OTP reset password généré pour ${this.email}`);
  return code;
};

/**
 * Génère un code OTP de changement d'email valable 10 minutes
 * @returns {string} Le code OTP de changement d'email
 */
hostAccountSchema.methods.generateEmailChangeCode = function () {
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  this.emailChangeCode = code;
  this.emailChangeCodeExpires = Date.now() + 10 * 60 * 1000; // 10 minutes
  console.log(`[HostAccount] OTP changement email généré pour ${this.email}`);
  return code;
};

/**
 * Incrémente le compteur de tentatives de vérification échouées
 */
hostAccountSchema.methods.incrementFailedAttempts = function () {
  this.failedVerificationAttempts += 1;
  console.log(`[HostAccount] Tentatives échouées pour ${this.email} : ${this.failedVerificationAttempts}`);
};

// ── Index ──────────────────────────────────────────────────────────────────
hostAccountSchema.index({ accountStatus: 1 });
hostAccountSchema.index({ googleId: 1 }, { sparse: true });
hostAccountSchema.index({ isVerified: 1 });
hostAccountSchema.index({ username: 1 }, { sparse: true });
hostAccountSchema.index({ phone: 1 }, { sparse: true });
hostAccountSchema.index({ kycStatus: 1 });

const HostAccount =
  mongoose.models.HostAccount ||
  mongoose.model('HostAccount', hostAccountSchema);

export default HostAccount;
