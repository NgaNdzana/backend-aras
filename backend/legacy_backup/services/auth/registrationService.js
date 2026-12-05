import { sendVerificationEmail } from '../../config/emailConfig.js';
import { USER_TYPES, ACCOUNT_STATUS } from '../../utils/enums.js';
import {
  ConflictError, NotFoundError, ForbiddenError, ValidationError, TooManyRequestsError, AppError,
} from '../../utils/AppError.js';
import { getModel, buildUserPayload, issueTokensForUser } from './tokenService.js';

const OTP_EXPIRES_IN_SECONDS = 10 * 60;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;
const OTP_MAX_SENDS_BEFORE_BLOCK = 5;
const OTP_BLOCK_MS = 60 * 1000;

export const registerUser = async ({
  email, password, firstName, lastName, username, phone,
  userType = USER_TYPES.CLIENT, hostRole, locale = 'fr',
}) => {
  const UserModel = getModel(userType);
  const existingByEmail = await UserModel.findOne({ email });

  if (existingByEmail) {
    if (existingByEmail.isVerified) throw new ConflictError('auth.register.already_registered_login');
    if (typeof firstName === 'string' && firstName.trim()) existingByEmail.firstName = firstName.trim();
    if (typeof lastName === 'string' && lastName.trim()) existingByEmail.lastName = lastName.trim();
    if (typeof username === 'string' && username.trim()) existingByEmail.username = username.trim().toLowerCase();
    if (typeof password === 'string' && password.length >= 8) existingByEmail.password = password;
    await existingByEmail.save({ validateBeforeSave: false });
    await resendVerificationCode({ email, userType, locale });
    return { otpExpiresInSeconds: OTP_EXPIRES_IN_SECONDS, user: buildUserPayload(existingByEmail, userType) };
  }

  if (username) {
    const taken = await UserModel.findOne({ username: username.trim().toLowerCase() }).select('_id').lean();
    if (taken) throw new ConflictError('auth.register.username_taken');
  }
  if (phone) {
    const taken = await UserModel.findOne({ phone: phone.trim() }).select('_id').lean();
    if (taken) throw new ConflictError('auth.register.phone_taken');
  }

  const user = new UserModel({
    email, password,
    firstName: firstName?.trim(),
    lastName: lastName?.trim(),
    username: username?.trim().toLowerCase(),
    phone: phone?.trim(),
    isVerified: false,
    isTerminated: false,
    accountStatus: ACCOUNT_STATUS.INACTIVE,
    ...(userType === USER_TYPES.HOST && hostRole ? { hostRole } : {}),
  });
  user.generateVerificationCode();
  await user.save({ validateBeforeSave: false });

  const displayName = [firstName, lastName].filter(Boolean).join(' ') || username || 'Utilisateur';
  const emailResult = await sendVerificationEmail(email, user.verificationCode, displayName, locale, OTP_EXPIRES_IN_SECONDS, userType);
  if (!emailResult.success) throw new AppError('auth.register.email_failed', { statusCode: 502, errorCode: 'EMAIL_FAILED' });

  return { otpExpiresInSeconds: OTP_EXPIRES_IN_SECONDS, user: buildUserPayload(user, userType) };
};

export const verifyEmailCode = async ({ email, code, userType }) => {
  const UserModel = getModel(userType);
  const user = await UserModel.findOne({ email }).select('+verificationCode +verificationCodeExpires');
  if (!user) throw new NotFoundError('auth.verify.user_not_found_register');
  if (!user.verificationCode || !user.verificationCodeExpires) throw new ValidationError('auth.verify.invalid_or_expired');
  if (user.verificationCodeExpires.getTime() <= Date.now()) throw new ValidationError('auth.verify.expired');
  if (user.verificationCode !== code) {
    if (!user.isVerified) { user.incrementFailedAttempts?.(); await user.save({ validateBeforeSave: false }); }
    throw new ValidationError('auth.verify.incorrect');
  }

  user.isVerified = true;
  user.verificationCode = undefined;
  user.verificationCodeExpires = undefined;
  user.failedVerificationAttempts = 0;

  if (userType === USER_TYPES.HOST) {
    user.accountStatus = ACCOUNT_STATUS.PENDING;
  } else {
    const profileComplete = !!(user.firstName?.trim() && user.lastName?.trim() && user.username?.trim() && user.phone?.trim());
    user.isTerminated = profileComplete;
    user.accountStatus = ACCOUNT_STATUS.ACTIVE;
  }
  await user.save();

  const tokens = await issueTokensForUser(user, userType);
  return {
    ...tokens,
    nextStep: userType === USER_TYPES.CLIENT && !user.isTerminated ? 'complete-profile' : undefined,
    registrationCompleted: userType === USER_TYPES.CLIENT ? !!user.isTerminated : true,
    user: buildUserPayload(user, userType),
  };
};

export const resendVerificationCode = async ({ email, userType, locale = 'fr' }) => {
  const UserModel = getModel(userType);
  const user = await UserModel.findOne({ email }).select('+verificationCodeSendCount +verificationCodeBlockedUntil');
  if (!user) throw new NotFoundError('auth.resend.user_not_found');
  if (user.isVerified) throw new ValidationError('auth.resend.already_verified');

  const now = Date.now();
  if (user.verificationCodeBlockedUntil?.getTime() > now) throw new TooManyRequestsError('auth.resend.temporarily_blocked');
  if (user.verificationCodeResentAt && now - user.verificationCodeResentAt < OTP_RESEND_COOLDOWN_MS) {
    throw new TooManyRequestsError('auth.resend.too_many_requests');
  }

  const code = user.generateVerificationCode();
  user.verificationCodeSendCount = (user.verificationCodeSendCount || 0) + 1;
  if (user.verificationCodeSendCount >= OTP_MAX_SENDS_BEFORE_BLOCK) {
    user.verificationCodeBlockedUntil = new Date(now + OTP_BLOCK_MS);
    user.verificationCodeSendCount = 0;
  }
  await user.save({ validateBeforeSave: false });

  const displayName = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username || 'Utilisateur';
  await sendVerificationEmail(email, code, displayName, locale, OTP_EXPIRES_IN_SECONDS, userType);
  return true;
};

export const completeClientRegistration = async ({ userId, firstName, lastName, username, phone }) => {
  const UserModel = getModel(USER_TYPES.CLIENT);
  const user = await UserModel.findById(userId);
  if (!user) throw new NotFoundError('auth.verify.user_not_found_register');
  if (!user.isVerified) throw new ForbiddenError('auth.register.client_step3_email_not_verified');

  const normalizedUsername = username.trim().toLowerCase();
  const normalizedPhone = phone.trim();
  if (await UserModel.findOne({ username: normalizedUsername, _id: { $ne: user._id } }).lean())
    throw new ConflictError('auth.register.username_taken');
  if (await UserModel.findOne({ phone: normalizedPhone, _id: { $ne: user._id } }).lean())
    throw new ConflictError('auth.register.phone_taken');

  user.firstName = firstName.trim();
  user.lastName = lastName.trim();
  user.username = normalizedUsername;
  user.phone = normalizedPhone;
  user.accountStatus = ACCOUNT_STATUS.ACTIVE;
  user.isTerminated = true;
  await user.save();

  return { registrationCompleted: true, user: buildUserPayload(user, USER_TYPES.CLIENT) };
};
