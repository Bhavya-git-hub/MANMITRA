import { buildSystemPrompt } from './systemPrompt.js';
import { retrieveContext } from './retriever.js';
import { generateReply, classifyRisk, isAvailable } from './geminiClient.js';
import { detectCrisis, maxRisk } from '../safety/crisisDetector.js';
import { buildEscalation } from '../safety/helplines.js';

/**
 * Empathetic canned replies used when the LLM is unavailable (no API key or an
 * outage). The app must still feel supportive with zero external dependencies.
 */
const FALLBACK_REPLIES = {
  en: "I'm really glad you reached out. I'm having a little trouble thinking clearly right now, but I'm still here with you. Can you tell me a bit more about what's on your mind?",
  hi: 'आपने बात की, यह बहुत अच्छा है। अभी मुझे थोड़ी दिक्कत हो रही है, फिर भी मैं आपके साथ हूँ। क्या आप मुझे बता सकते हैं कि आपके मन में क्या चल रहा है?',
  pa: 'ਤੁਸੀਂ ਗੱਲ ਕੀਤੀ, ਇਹ ਬਹੁਤ ਵਧੀਆ ਹੈ। ਮੈਂ ਇਸ ਵੇਲੇ ਥੋੜ੍ਹਾ ਔਖਾ ਮਹਿਸੂਸ ਕਰ ਰਿਹਾ ਹਾਂ, ਪਰ ਮੈਂ ਤੁਹਾਡੇ ਨਾਲ ਹਾਂ। ਕੀ ਤੁਸੀਂ ਦੱਸ ਸਕਦੇ ਹੋ ਕਿ ਤੁਹਾਡੇ ਮਨ ਵਿੱਚ ਕੀ ਹੈ?',
};

const CRISIS_REPLIES = {
  en: "I'm really sorry you're feeling this much pain right now — thank you for telling me. You matter, and you don't have to carry this alone. Please reach out to one of the helplines below; they have caring people ready to talk with you right now.",
  hi: 'मुझे बहुत दुख है कि आप अभी इतना दर्द महसूस कर रहे हैं — मुझे बताने के लिए धन्यवाद। आप महत्वपूर्ण हैं, और आपको यह अकेले सहना नहीं है। कृपया नीचे दी गई हेल्पलाइन पर संपर्क करें; वहाँ लोग अभी आपसे बात करने के लिए तैयार हैं।',
  pa: 'ਮੈਨੂੰ ਬਹੁਤ ਅਫ਼ਸੋਸ ਹੈ ਕਿ ਤੁਸੀਂ ਇਸ ਵੇਲੇ ਇੰਨਾ ਦਰਦ ਮਹਿਸੂਸ ਕਰ ਰਹੇ ਹੋ — ਮੈਨੂੰ ਦੱਸਣ ਲਈ ਧੰਨਵਾਦ। ਤੁਸੀਂ ਮਹੱਤਵਪੂਰਨ ਹੋ, ਅਤੇ ਤੁਹਾਨੂੰ ਇਹ ਇਕੱਲੇ ਨਹੀਂ ਝੱਲਣਾ ਪਵੇਗਾ। ਕਿਰਪਾ ਕਰਕੇ ਹੇਠਾਂ ਦਿੱਤੀ ਹੈਲਪਲਾਈਨ ਨਾਲ ਸੰਪਰਕ ਕਰੋ।',
};

const pick = (map, language) => map[language] || map.en;

/**
 * Assess the risk of a user message. Deterministic detector runs first (fast,
 * free, biased to false-positives). Only for AMBIGUOUS mid-range text do we ask
 * the LLM for a second opinion — and we take the HIGHER of the two, never lower.
 *
 * @returns {Promise<{ level, matched, source: 'rules'|'rules+llm' }>}
 */
export async function assessRisk(text) {
  const base = detectCrisis(text);
  if (!base.ambiguous || !isAvailable) {
    return { level: base.level, matched: base.matched, source: 'rules' };
  }

  const llmLevel = await classifyRisk(text);
  if (!llmLevel) return { level: base.level, matched: base.matched, source: 'rules' };

  // Safety-first: escalate to whichever is higher, never de-escalate.
  return { level: maxRisk(base.level, llmLevel), matched: base.matched, source: 'rules+llm' };
}

/**
 * Produce Mitra's reply to a single message, grounded in retrieved resources and
 * wrapped with the safety layer.
 *
 * @param {object} opts
 * @param {string} opts.message
 * @param {Array}  opts.history    prior [{role, content}] turns for context.
 * @param {string} opts.language   'en' | 'hi' | 'pa'
 * @returns {Promise<{ reply, risk, escalation, sources, llmUsed }>}
 */
export async function generateMitraReply({ message, history = [], language = 'en' }) {
  const risk = await assessRisk(message);
  const escalation = risk.level === 'none' ? null : buildEscalation(risk.level);

  // On HIGH risk we do NOT hand the conversation to the LLM — we respond with a
  // fixed, safe crisis message plus helplines. This removes any chance the model
  // says something harmful at the most critical moment.
  if (risk.level === 'high') {
    return {
      reply: pick(CRISIS_REPLIES, language),
      risk: risk.level,
      escalation,
      sources: [],
      llmUsed: false,
    };
  }

  // Ground the reply in the curated resource library (RAG).
  const { context, sources } = await retrieveContext(message, { language });
  const systemPrompt = buildSystemPrompt({ language, context });

  const llmReply = await generateReply({ systemPrompt, history, message });
  const reply = llmReply || pick(FALLBACK_REPLIES, language);

  return {
    reply,
    risk: risk.level,
    escalation,
    sources,
    llmUsed: Boolean(llmReply),
  };
}
