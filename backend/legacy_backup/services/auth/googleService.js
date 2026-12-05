import { googleAuthService } from '../../config/googleConfig.js';
import { USER_TYPES, ACCOUNT_STATUS } from '../../utils/enums.js';
import { UnauthorizedError } from '../../utils/AppError.js';
import { normalizePhoneNumber } from '../../utils/phoneNormalizer.js';
import jwt from 'jsonwebtoken';
import config from '../../config/index.js';

const GOOGLE_VERIFIED_TOKEN_TTL = '5m';

export const googleCompleteProfile = async ({ googleVerifiedToken, firstName, lastName, username, password, phoneNumber, userType, hostRole, UserModel, buildUserPayload, issueTokens }) => {
  let decoded;
  try {
    decoded = jwt.verify(googleVerifiedToken, config.jwt.secret);
  } catch (err) {
    throw new UnauthorizedError('auth.google.invalid_token');
  }

  const normalizedUserType = decoded.userType === USER_TYPES.HOST ? USER_TYPES.HOST : USER_TYPES.CLIENT;
  if (userType && userType !== normalizedUserType) throw new UnauthorizedError('auth.google.invalid_token');

  const name = `${firstName} ${lastName}`.trim();
  const normalizedPhone = normalizePhoneNumber(phoneNumber);

  let user = await UserModel.findOne({ email: decoded.email });

  if (user) {
    user.firstName = firstName.trim();
    user.lastName = lastName.trim();
    user.username = username.trim().toLowerCase();
    user.name = name;
    user.phoneNumber = normalizedPhone;
    user.password = password;
    user.googleId = decoded.googleId;
    user.isVerified = true;
    user.accountStatus = normalizedUserType === USER_TYPES.HOST ? ACCOUNT_STATUS.PENDING : ACCOUNT_STATUS.ACTIVE;
    if (normalizedUserType === USER_TYPES.HOST && hostRole) user.hostRole = hostRole;
    await user.save({ validateBeforeSave: false });
  } else {
    const userData = {
      email: decoded.email,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      username: username.trim().toLowerCase(),
      name,
      phoneNumber: normalizedPhone,
      password,
      googleId: decoded.googleId,
      isVerified: true,
      accountStatus: normalizedUserType === USER_TYPES.HOST ? ACCOUNT_STATUS.PENDING : ACCOUNT_STATUS.ACTIVE,
      ...(normalizedUserType === USER_TYPES.HOST && hostRole ? { hostRole } : {}),
    };
    user = new UserModel(userData);
    await user.save({ validateBeforeSave: false });
  }

  const tokens = await issueTokens(user, normalizedUserType);
  return { token: tokens.token, refreshToken: tokens.refreshToken, user: buildUserPayload(user, normalizedUserType) };
};
