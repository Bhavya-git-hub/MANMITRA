import { ApiError } from '../utils/ApiError.js';
import { verifyAccessToken } from '../utils/tokens.js';
import { User } from '../models/User.js';

/**
 * Populate req.user from a Bearer access token.
 * @param {boolean} required  when false, an absent/invalid token is allowed
 *                            (req.user stays undefined) — used for endpoints
 *                            that support anonymous/guest usage.
 */
export const authenticate =
  ({ required = true } = {}) =>
  async (req, res, next) => {
    try {
      const header = req.headers.authorization || '';
      const token = header.startsWith('Bearer ') ? header.slice(7) : null;

      if (!token) {
        if (required) throw ApiError.unauthorized('Authentication required');
        return next();
      }

      const payload = verifyAccessToken(token);
      const user = await User.findById(payload.sub);
      if (!user || user.disabled) throw ApiError.unauthorized('Account not found or disabled');

      req.user = user;
      return next();
    } catch (err) {
      if (required) return next(ApiError.unauthorized('Invalid or expired token'));
      return next(); // optional auth: proceed anonymously
    }
  };

/** Restrict a route to one or more roles. Use after authenticate(). */
export const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!req.user) return next(ApiError.unauthorized('Authentication required'));
    if (!roles.includes(req.user.role)) {
      return next(ApiError.forbidden('You do not have permission to perform this action'));
    }
    return next();
  };
