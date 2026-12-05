import { NotFoundError, ValidationError } from '../../utils/AppError.js';
import { getModel, buildUserPayload } from './tokenService.js';

export const getUserProfile = async ({ userId, userType }) => {
  const UserModel = getModel(userType);
  const user = await UserModel.findById(userId).select('-password');
  if (!user) throw new NotFoundError('auth.profile.user_not_found');
  return buildUserPayload(user, userType);
};

export const updateUserProfile = async ({ userId, userType, name, profileImage }) => {
  const UserModel = getModel(userType);
  const user = await UserModel.findById(userId).select('-password');
  if (!user) throw new NotFoundError('auth.profile.user_not_found');

  if (name !== undefined) {
    if (typeof name !== 'string' || !name.trim()) throw new ValidationError('auth.register.name_required');
    user.name = name.trim();
  }
  if (profileImage !== undefined) {
    if (profileImage !== null && !profileImage?.trim()) throw new ValidationError('auth.profile.update.invalid_profile_image');
    user.profileImage = profileImage?.trim() || null;
  }
  if (name !== undefined || profileImage !== undefined) await user.save({ validateBeforeSave: false });

  return buildUserPayload(user, userType);
};

