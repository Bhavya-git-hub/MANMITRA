import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../store/auth.js';
import { sendChatMessage } from '../lib/api.js';
import { getGuestKey } from '../lib/guest.js';
import EscalationCard from '../components/EscalationCard.jsx';

const GREETING = {
  role: 'assistant',
  content:
    "Hi, I'm Mitra. This is a private space — you can tell me whatever is on your mind, and we can take it one step at a time. What's been going on?",
};

export default function Chat() {
  const status = useAuth((s) => s.status);
  const language = useAuth((s) => s.user?.language) || 'en';
  const isGuest = status !== 'authed';

  const [messages, setMessages] = useState([GREETING]);
  const [sessionId, setSessionId] = useState(null);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);

  const endRef = useRef(null);
  const inputRef = useRef(null);

  // Keep the newest message in view as the conversation grows.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, sending]);

  async function onSend(e) {
    e.preventDefault();
    const text = input.trim();
    if (!text || sending) return;

    setError(null);
    setInput('');
    setMessages((m) => [...m, { role: 'user', content: text }]);
    setSending(true);

    try {
      const res = await sendChatMessage({
        message: text,
        sessionId,
        // Guest mode only — logged-in users are scoped by their account.
        guestKey: isGuest ? getGuestKey() : undefined,
        language,
      });
      setSessionId(res.sessionId);
      setMessages((m) => [
        ...m,
        {
          role: 'assistant',
          content: res.reply,
          escalation: res.escalation,
          sources: res.sources,
        },
      ]);
    } catch (err) {
      setError(err.message || 'Could not reach Mitra. Please try again.');
      // Put the text back so nothing the student wrote is lost.
      setInput(text);
      setMessages((m) => m.slice(0, -1));
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  function newConversation() {
    setSessionId(null);
    setMessages([GREETING]);
    setError(null);
    inputRef.current?.focus();
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-9rem)] max-w-2xl flex-col">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Talk to Mitra</h1>
          <p className="text-sm text-slate-600">
            Private and judgement-free. Mitra is a supportive tool, not a clinician.
          </p>
        </div>
        <button onClick={newConversation} className="btn-ghost shrink-0">
          New chat
        </button>
      </div>

      {isGuest && (
        <p className="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-xs text-brand-800">
          You’re chatting anonymously — nothing here is tied to your name.{' '}
          <Link to="/register" className="font-semibold underline">
            Create an account
          </Link>{' '}
          to keep your history across devices.
        </p>
      )}

      <div className="mt-4 flex-1 space-y-4 overflow-y-auto rounded-xl border border-slate-200 bg-white p-4">
        {messages.map((m, i) => (
          <div key={i}>
            <div className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
              <div
                className={
                  m.role === 'user'
                    ? 'max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-brand-600 px-4 py-2 text-sm text-white'
                    : 'max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-bl-sm bg-slate-100 px-4 py-2 text-sm text-slate-800'
                }
              >
                {m.content}
              </div>
            </div>

            {/* Safety content always renders under the reply that triggered it. */}
            {m.escalation && (
              <div className="mt-3">
                <EscalationCard escalation={m.escalation} />
              </div>
            )}

            {m.sources?.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-2">
                {m.sources.map((s, j) => (
                  <span
                    key={j}
                    className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600"
                    title="Mitra grounded this answer in a resource from the library"
                  >
                    {s.title || s}
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}

        {sending && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-sm bg-slate-100 px-4 py-2 text-sm text-slate-400">
              Mitra is typing…
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {error && (
        <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      <form onSubmit={onSend} className="mt-3 flex gap-2">
        <input
          ref={inputRef}
          className="field flex-1"
          placeholder="Type what's on your mind…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={2000}
          aria-label="Message"
        />
        <button type="submit" className="btn-brand" disabled={sending || !input.trim()}>
          Send
        </button>
      </form>
    </div>
  );
}
