import ApiResponse from '../../common/utils/ApiResponse.js';
import { env } from '../../common/config/env.js';
import * as authService from './auth.service.js';

export const SESSION_COOKIE = 'cb_session';

export async function login(req, res, next) {
  try {
    const url = await authService.createLoginUrl();
    return res.redirect(url);
  } catch (error) {
    next(error);
  }
}

export async function callback(req, res, next) {
  try {
    const { code, state, error, error_description } = req.query;
    if (error) {
      return res.redirect(`/?auth_error=${encodeURIComponent(error_description || error)}`);
    }

    const user = await authService.handleCallback({ code, state });
    const sessionToken = authService.signSessionToken(user);

    res.cookie(SESSION_COOKIE, sessionToken, {
      httpOnly: true,
      sameSite: 'lax',
      secure: env.nodeEnv === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.redirect('/');
  } catch (error) {
    return res.redirect(`/?auth_error=${encodeURIComponent(error.message || 'Login failed, please try again')}`);
  }
}

export function getMe(req, res) {
  const token = req.cookies?.[SESSION_COOKIE];
  const user = authService.verifySessionToken(token);
  return ApiResponse.ok(res, 'Session checked', {
    authenticated: Boolean(user),
    user,
  });
}

export function logout(req, res) {
  res.clearCookie(SESSION_COOKIE);
  return ApiResponse.ok(res, 'Logged out', null);
}