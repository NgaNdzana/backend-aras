import { USER_TYPES } from '../../utils/enums.js';
import { UnauthorizedError, ForbiddenError } from '../../utils/AppError.js';
import { getModel, buildUserPayload, issueTokensForUser } from './tokenService.js';

export const loginUser = async ({ identifier, password, userType }) => {
  const UserModel = getModel(userType);
  const isEmail = identifier.includes('@');
  const query = isEmail
    ? { email: identifier.toLowerCase().trim() }
    : { username: identifier.toLowerCase().trim() };

  const user = await UserModel.findOne(query).select('+password');
  if (!user || !(await user.comparePassword(password))) throw new UnauthorizedError('auth.login.invalid_credentials');
  if (!user.isVerified) throw new ForbiddenError('auth.login.email_not_verified');

  const tokens = await issueTokensForUser(user, userType);
  return { ...tokens, user: buildUserPayload(user, userType) };
};

