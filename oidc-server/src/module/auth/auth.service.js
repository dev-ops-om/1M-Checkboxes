import User from './auth.model.js';
import ApiError from '../../common/utils/ApiError.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  hashToken,
  generateResetToken,
} from '../../common/utils/jwt.utils.js';


export const register = async ({ name, email, password }) => {

  const existing = await User.findOne({ email });
  if (existing) throw ApiError.conflict('Email already registered');

  
  const { rawToken, hashedToken } = generateResetToken();

  const user = await User.create({
    name,
    email,
    password,
    verificationToken: hashedToken,
  });

 
  console.log(`\n[Verify Email] Token for ${email}: ${rawToken}\n`);

  
  const userObj = user.toObject();
  delete userObj.password;
  delete userObj.verificationToken;

   if (process.env.NODE_ENV === 'development' || process.env.ALLOW_INSTANT_VERIFY === 'true') {
    userObj.verificationToken = rawToken;
  }
  return userObj;
};


export const verifyEmail = async (rawToken) => {
  if (!rawToken) throw ApiError.badRequest('Verification token required');

  
  const hashedToken = hashToken(rawToken.trim());

  const user = await User.findOne({ verificationToken: hashedToken })
    .select('+verificationToken');

  if (!user) throw ApiError.badRequest('Invalid or expired verification token');

  
  await User.findByIdAndUpdate(user._id, {
    $set:   { isVerified: true },
    $unset: { verificationToken: 1 },
  });

  return true;
};


export const login = async ({ email, password }) => {
  
  const user = await User.findOne({ email }).select('+password');
  if (!user) throw ApiError.unauthorized('Invalid email or password');

  const isMatch = await user.comparePassword(password);
  if (!isMatch) throw ApiError.unauthorized('Invalid email or password');

  

  if (!user.isVerified) {
    throw ApiError.forbidden('Please verify your email before logging in');
  }


  const accessToken  = generateAccessToken({ id: user._id });
  const refreshToken = generateRefreshToken({ id: user._id });

  
  user.refreshToken = hashToken(refreshToken);
  await user.save({ validateBeforeSave: false });

  const userObj = user.toObject();
  delete userObj.password;
  delete userObj.refreshToken;

  return { user: userObj, accessToken, refreshToken };
};


export const refresh = async (token) => {
  if (!token) throw ApiError.unauthorized('Refresh token required');

  let decoded;
  try {
    decoded = verifyRefreshToken(token);
  } catch {
    throw ApiError.unauthorized('Invalid or expired refresh token. Please log in again.');
  }

  
  const user = await User.findById(decoded.id).select('+refreshToken');
  if (!user) throw ApiError.unauthorized('User no longer exists');

  if (user.refreshToken !== hashToken(token)) {
    throw ApiError.unauthorized('Invalid refresh token. Please log in again.');
  }

  const accessToken = generateAccessToken({ id: user._id });
  return { accessToken };
};


export const getMe = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw ApiError.notFound('User not found');
  return user;
};


export const logout = async (userId) => {
  
  await User.findByIdAndUpdate(userId, { $unset: { refreshToken: 1 } });
};


export const forgotPassword = async (email) => {
  const user = await User.findOne({ email });
  if (!user) throw ApiError.notFound('No account with that email');

  const { rawToken, hashedToken } = generateResetToken();

  user.resetPasswordToken   = hashedToken;
  user.resetPasswordExpires = Date.now() + 15 * 60 * 1000; // 15 minutes
  await user.save({ validateBeforeSave: false });

  
  console.log(`\n[Reset Password] Token for ${email}: ${rawToken}\n`);
};


export const resetPassword = async (rawToken, newPassword) => {
  const hashedToken = hashToken(rawToken);

  const user = await User.findOne({
    resetPasswordToken:   hashedToken,
    resetPasswordExpires: { $gt: Date.now() }, // token not expired
  }).select('+resetPasswordToken +resetPasswordExpires');

  if (!user) throw ApiError.badRequest('Invalid or expired reset token');

  
  user.password             = newPassword;
  user.resetPasswordToken   = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();
};