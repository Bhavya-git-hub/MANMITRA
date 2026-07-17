import rateLimit from 'express-rate-limit';

/** General API limiter — protects against abuse/scraping. */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 min
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { message: 'Too many requests, please slow down.' } },
});

/** Stricter limiter for auth endpoints — blunts brute-force/credential stuffing. */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { message: 'Too many attempts, please try again later.' } },
});

/** Tight limiter for the AI chat endpoint — LLM calls are the costliest path. */
export const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { message: 'You are sending messages too fast. Take a breath 💙' } },
});
