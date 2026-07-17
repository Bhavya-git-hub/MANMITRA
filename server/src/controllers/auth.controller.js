import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/tokens.js';
import { env, isProd } from '../config/env.js';

const REFRESH_COOKIE = 'mm_refresh';

const refreshCookieOpts = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7d — mirrors JWT_REFRESH_TTL
  path: '/api/auth',
};

function issueTokens(res, user) {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  res.cookie(REFRESH_COOKIE, refreshToken, refreshCookieOpts);
  return { accessToken, refreshToken };
}

/** POST /api/auth/register — student self-registration. */
export const register = asyncHandler(async (req, res) => {
  const { email, password, displayName, language } = req.body;

  const exists = await User.findOne({ email });
  if (exists) throw ApiError.conflict('An account with this email already exists');

  const user = new User({ email, displayName, language, role: 'student', consentAcceptedAt: new Date() });
  await user.setPassword(password);
  await user.save();

  const tokens = issueTokens(res, user);
  res.status(201).json({ user, ...tokens });
});

/** POST /api/auth/login — email + password. */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || user.disabled) throw ApiError.unauthorized('Invalid email or password');

  const ok = await user.verifyPassword(password);
  if (!ok) throw ApiError.unauthorized('Invalid email or password');

  const tokens = issueTokens(res, user);
  res.json({ user, ...tokens });
});

/** POST /api/auth/refresh — mint a new access token from a refresh token. */
export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE] || req.body?.refreshToken;
  if (!token) throw ApiError.unauthorized('No refresh token provided');

  let payload;
  try {
    payload = verifyRefreshToken(token);
  } catch {
    throw ApiError.unauthorized('Invalid or expired refresh token');
  }

  const user = await User.findById(payload.sub);
  if (!user || user.disabled) throw ApiError.unauthorized('Account not found or disabled');

  const tokens = issueTokens(res, user);
  res.json({ user, ...tokens });
});

/** POST /api/auth/logout — clear the refresh cookie. */
export const logout = asyncHandler(async (req, res) => {
  res.clearCookie(REFRESH_COOKIE, { path: '/api/auth' });
  res.json({ message: 'Logged out' });
});

/** GET /api/auth/me — current authenticated user. */
export const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});

export { REFRESH_COOKIE };
