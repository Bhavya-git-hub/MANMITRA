import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';

/**
 * Thin wrapper around the Gemini SDK.
 *
 * The whole app is designed to DEGRADE GRACEFULLY: if GEMINI_API_KEY is absent
 * (or the API errors), `isAvailable` is false and callers fall back to a canned
 * empathetic reply. This keeps local dev and the free-tier experience working
 * without a key, and means an LLM outage never takes the chatbot fully down.
 */

const hasKey = Boolean(env.GEMINI_API_KEY);

const client = hasKey ? new GoogleGenerativeAI(env.GEMINI_API_KEY) : null;

export const isAvailable = hasKey;

/**
 * Generate a single assistant reply.
 *
 * @param {object}   opts
 * @param {string}   opts.systemPrompt  Mitra persona + safety rules.
 * @param {Array<{role:'user'|'assistant', content:string}>} opts.history  prior turns.
 * @param {string}   opts.message       the latest user message.
 * @returns {Promise<string|null>}  reply text, or null if the LLM is unavailable/failed.
 */
export async function generateReply({ systemPrompt, history = [], message }) {
  if (!client) return null;

  try {
    const model = client.getGenerativeModel({
      model: env.GEMINI_MODEL,
      systemInstruction: systemPrompt,
      generationConfig: { temperature: 0.7, maxOutputTokens: 400 },
    });

    // Gemini uses 'model' for the assistant role.
    const contents = history.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: m.content }],
    }));
    contents.push({ role: 'user', parts: [{ text: message }] });

    const result = await model.generateContent({ contents });
    const text = result?.response?.text?.();
    return text?.trim() || null;
  } catch (err) {
    logger.warn({ err: err.message }, 'Gemini generateReply failed — falling back');
    return null;
  }
}

/**
 * Second-opinion crisis classifier for ambiguous text. Returns one of
 * 'none'|'low'|'medium'|'high', or null if the LLM is unavailable (caller then
 * trusts the deterministic detector alone). Kept cheap: tiny prompt, terse output.
 */
export async function classifyRisk(text) {
  if (!client) return null;

  try {
    const model = client.getGenerativeModel({
      model: env.GEMINI_MODEL,
      generationConfig: { temperature: 0, maxOutputTokens: 6 },
    });
    const prompt = `You are a triage classifier for a student mental-health chat. Read the message and reply with EXACTLY ONE word — none, low, medium, or high — rating the risk of self-harm or crisis. Message: """${text}"""`;
    const result = await model.generateContent(prompt);
    const word = result?.response?.text?.()?.trim().toLowerCase().match(/none|low|medium|high/)?.[0];
    return word || null;
  } catch (err) {
    logger.warn({ err: err.message }, 'Gemini classifyRisk failed');
    return null;
  }
}
