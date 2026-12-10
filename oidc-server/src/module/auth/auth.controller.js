import * as authService from './auth.service.js';
import ApiResponse from '../../common/utils/api-response.js';

export const register = async (req, res, next) => {
  try {
    const user = await authService.register(req.body);
    return ApiResponse.created(res, 'Registered successfully. Check console for verification token.', user);
  } catch (error) { next(error); }
};

export const verifyEmail = async (req, res, next) => {
  try {
    await authService.verifyEmail(req.params.token);
    return ApiResponse.ok(res, 'Email verified! You can now log in.');
  } catch (error) { next(error); }
};

export const login = async (req, res, next) => {
  try {
    const { user, accessToken, refreshToken } = await authService.login(req.body);

    
    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,                                       // No JS access → XSS safe
      secure:   process.env.NODE_ENV === 'production',     // HTTPS only in prod
      sameSite: 'strict',                                  // CSRF protection
      maxAge:   7 * 24 * 60 * 60 * 1000,                  // 7 days in ms
    });

    return ApiResponse.ok(res, 'Login successful', { user, accessToken });
  } catch (error) { next(error); }
};

export const refreshToken = async (req, res, next) => {
  try {
   
    const { accessToken } = await authService.refresh(req.cookies?.refreshToken);
    return ApiResponse.ok(res, 'Token refreshed', { accessToken });
  } catch (error) { next(error); }
};

export const getMe = async (req, res, next) => {
  try {
   
    const user = await authService.getMe(req.user.id);
    return ApiResponse.ok(res, 'Profile fetched', user);
  } catch (error) { next(error); }
};

export const logout = async (req, res, next) => {
  try {
    await authService.logout(req.user.id);
    res.clearCookie('refreshToken', {
      httpOnly: true,
      secure:   process.env.NODE_ENV === 'production',
      sameSite: 'strict',
    });
    return ApiResponse.ok(res, 'Logged out successfully');
  } catch (error) { next(error); }
};

export const forgotPassword = async (req, res, next) => {
  try {
    await authService.forgotPassword(req.body.email);
    return ApiResponse.ok(res, 'Check console for reset token');
  } catch (error) { next(error); }
};

export const resetPassword = async (req, res, next) => {
  try {
    await authService.resetPassword(req.params.token, req.body.password);
    return ApiResponse.ok(res, 'Password reset successful. You can now log in.');
  } catch (error) { next(error); }
};