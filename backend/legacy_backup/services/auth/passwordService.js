import { sendPasswordResetEmail } from '../../config/emailConfig.js';
import { NotFoundError, ForbiddenError, ValidationError, UnauthorizedError } from '../../utils/AppError.js';
import jwt from 'jsonwebtoken';
import config from '../../config/index.js';
import { USER_TYPES } from '../../utils/enums.js';
import { getModel, buildUserPayload, issueTokensForUser } from './tokenService.js';

const OTP_EXPIRES_IN_SECONDS = 10 * 60;
const PASSWORD_RESET_TOKEN_EXPIRES_IN = '15m';

export const requestPasswordReset = async ({ email, userType, locale = 'fr' }) => {
  const UserModel = getModel(userType);
  const user = await UserModel.findOne({ email });
  if (!user) throw new NotFoundError('auth.forgot.account_not_found');
  if (!user.isVerified) throw new ForbiddenError('auth.forgot.email_not_verified');

  const code = user.generatePasswordResetCode();
  await user.save({ validateBeforeSave: false });
  const displayName = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.name || 'Utilisateur';
  await sendPasswordResetEmail(user.email, code, displayName, locale, OTP_EXPIRES_IN_SECONDS);
  return true;
};

const _generateResetToken = ({ userId, userType, email }) =>
  jwt.sign(
    { sub: String(userId), userType, email, purpose: 'password_reset' },
    config.jwt.secret,
    { expiresIn: PASSWORD_RESET_TOKEN_EXPIRES_IN }
  );

export const verifyPasswordResetOtp = async ({ email, code, userType }) => {
  const UserModel = getModel(userType);
  const user = await UserModel.findOne({ email, passwordResetCode: code, passwordResetExpires: { $gt: Date.now() } });
  if (!user) throw new ValidationError('auth.reset.invalid_or_expired');

  const resetToken = _generateResetToken({ userId: user._id, userType, email: user.email });
  return { resetToken, user: buildUserPayload(user, userType) };
};

export const resetPasswordWithToken = async ({ resetToken, password, userType }) => {
  let decoded;
  try { decoded = jwt.verify(resetToken, config.jwt.secret); } catch { throw new UnauthorizedError('auth.reset.invalid_or_expired'); }
  if (decoded.purpose !== 'password_reset') throw new UnauthorizedError('auth.reset.invalid_or_expired');

  const decodedUserType = decoded.userType === USER_TYPES.HOST ? USER_TYPES.HOST : USER_TYPES.CLIENT;
  const UserModel = getModel(decodedUserType);
  const user = await UserModel.findOne({
    _id: decoded.sub,
    email: decoded.email,
    passwordResetExpires: { $gt: Date.now() },
  }).select('+passwordResetCode +passwordResetExpires');
  if (!user) throw new ValidationError('auth.reset.invalid_or_expired');

  user.password = password;
  user.passwordResetCode = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  const tokens = await issueTokensForUser(user, decodedUserType);
  return { ...tokens, user: buildUserPayload(user, decodedUserType) };
};

export const resetPasswordWithCode = async ({ email, code, password, userType }) => {
  const UserModel = getModel(userType);
  const user = await UserModel.findOne({ email, passwordResetCode: code, passwordResetExpires: { $gt: Date.now() } });
  if (!user) throw new ValidationError('auth.reset.invalid_or_expired');

  user.password = password;
  user.passwordResetCode = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  const tokens = await issueTokensForUser(user, userType);
  return { ...tokens, user: buildUserPayload(user, userType) };
};

export const changePassword = async ({ userId, currentPassword, newPassword, userType }) => {
  const UserModel = getModel(userType);
  const user = await UserModel.findById(userId).select('+password');
  if (!user) throw new NotFoundError('auth.profile.user_not_found');
  if (!(await user.comparePassword(currentPassword))) throw new UnauthorizedError('auth.change_password.current_incorrect');
  if (await user.comparePassword(newPassword)) throw new ValidationError('auth.change_password.same_as_old');

  user.password = newPassword;
  await user.save();

  const safeUser = await UserModel.findById(userId).select('-password');
  return buildUserPayload(safeUser, userType);
};

