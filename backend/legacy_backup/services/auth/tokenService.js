import { generateToken } from '../../middlewares/authMiddleware.js';
import { USER_TYPES } from '../../utils/enums.js';
import { UnauthorizedError } from '../../utils/AppError.js';
import ClientAccount from '../../models/ClientAccount.js';
import HostAccount from '../../models/HostAccount.js';
import crypto from 'crypto';

const REFRESH_TOKEN_EXPIRES_IN = '30d';
const MAX_REFRESH_TOKENS_PER_USER = 4;

export const getModel = (userType) => (userType === USER_TYPES.HOST ? HostAccount : ClientAccount);

export const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
const _hashToken = hashToken;

export const buildUserPayload = (user, userType) => ({
  id: user._id,
  firstName: user.firstName || null,
  lastName: user.lastName || null,
  name: user.name || null,
  username: user.username || null,
  email: user.email,
  phone: user.phone || null,
  profileImage: user.profileImage || null,
  userType,
  kycStatus: userType === USER_TYPES.HOST ? user.kycStatus : undefined,
  isVerified: user.isVerified,
  isTerminated: userType === USER_TYPES.CLIENT ? !!user.isTerminated : undefined,
  accountStatus: user.accountStatus,
  createdAt: user.createdAt,
});

const _getRefreshTokenExpiryDate = () => {
  const raw = String(REFRESH_TOKEN_EXPIRES_IN).trim();
  const match = raw.match(/^([0-9]+)\s*([smhd])$/i);
  if (!match) return new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  const multipliers = { s: 1000, m: 60 * 1000, h: 3600 * 1000, d: 86400 * 1000 };
  return new Date(Date.now() + amount * (multipliers[unit] || multipliers.d));
};

const _createRefreshTokenValue = () => crypto.randomBytes(64).toString('hex');

const _findRefreshTokenRecord = (user, tokenHash) => {
  const list = Array.isArray(user.refreshTokens) ? user.refreshTokens : [];
  return list.find((t) => t && t.tokenHash === tokenHash);
};

const _isRefreshTokenRecordValid = (record) => {
  if (!record) return false;
  if (record.revokedAt) return false;
  if (record.expiresAt && record.expiresAt.getTime() <= Date.now()) return false;
  return true;
};

export const issueTokensForUser = async (user, userType) => {
  const token = generateToken({ _id: user._id, userType });
  const refreshToken = _createRefreshTokenValue();
  const tokenHash = _hashToken(refreshToken);

  const refreshTokenRecord = {
    tokenHash,
    expiresAt: _getRefreshTokenExpiryDate(),
    createdAt: new Date(),
    revokedAt: null,
    replacedByTokenHash: null,
  };

  user.refreshTokens = Array.isArray(user.refreshTokens) ? user.refreshTokens : [];
  user.refreshTokens.push(refreshTokenRecord);

  const now = Date.now();
  const tokensWithIndex = user.refreshTokens.map((t, i) => ({ t, i }));
  const active = tokensWithIndex.filter(({ t }) => {
    if (!t || t.revokedAt) return false;
    if (t.expiresAt && t.expiresAt.getTime() <= now) return false;
    return true;
  });

  if (active.length > MAX_REFRESH_TOKENS_PER_USER) {
    const toRevoke = [...active]
      .sort((a, b) => (a.t.createdAt?.getTime() || 0) - (b.t.createdAt?.getTime() || 0))
      .slice(0, active.length - MAX_REFRESH_TOKENS_PER_USER);
    for (const { i } of toRevoke) {
      if (user.refreshTokens[i] && !user.refreshTokens[i].revokedAt) {
        user.refreshTokens[i].revokedAt = new Date();
      }
    }
  }

  user.refreshTokens = user.refreshTokens.filter((t) => !t?.expiresAt || t.expiresAt.getTime() > now);
  await user.save({ validateBeforeSave: false });
  return { token, refreshToken };
};

export const refreshAccessToken = async ({ refreshToken, userType }) => {
  const decodedUserType = userType === USER_TYPES.HOST ? USER_TYPES.HOST : USER_TYPES.CLIENT;
  const UserModel = getModel(decodedUserType);
  const tokenHash = _hashToken(refreshToken);

  const user = await UserModel.findOne({ 'refreshTokens.tokenHash': tokenHash }).select('+refreshTokens');
  if (!user) throw new UnauthorizedError('auth.middleware.expired_token');

  const existing = _findRefreshTokenRecord(user, tokenHash);
  if (!_isRefreshTokenRecordValid(existing)) {
    if (existing?.revokedAt && existing.replacedByTokenHash) {
      user.refreshTokens = (user.refreshTokens || []).map((t) => {
        if (!t.revokedAt) return { ...t.toObject?.() || t, revokedAt: new Date() };
        return t;
      });
      await user.save({ validateBeforeSave: false });
    }
    throw new UnauthorizedError('auth.middleware.expired_token');
  }

  const newRefreshToken = _createRefreshTokenValue();
  const newHash = _hashToken(newRefreshToken);
  existing.revokedAt = new Date();
  existing.replacedByTokenHash = newHash;

  user.refreshTokens.push({
    tokenHash: newHash,
    expiresAt: _getRefreshTokenExpiryDate(),
    createdAt: new Date(),
    revokedAt: null,
    replacedByTokenHash: null,
  });

  await user.save({ validateBeforeSave: false });

  return {
    token: generateToken({ _id: user._id, userType: decodedUserType }),
    refreshToken: newRefreshToken,
    user: buildUserPayload(user, decodedUserType),
  };
};

// Alias backward-compat
export const issueTokens = issueTokensForUser;
