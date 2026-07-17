import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

/** Short-lived access token — carries identity + role for authorization. */
export function signAccessToken(user) {
  return jwt.sign(
    { sub: String(user._id), role: user.role, anon: user.anonId },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_TTL },
  );
}

/** Long-lived refresh token — used only to mint new access tokens. */
export function signRefreshToken(user) {
  return jwt.sign({ sub: String(user._id), type: 'refresh' }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_TTL,
  });
}

export function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET);
}

export function verifyRefreshToken(token) {
  return jwt.verify(token, env.JWT_REFRESH_SECRET);
}
