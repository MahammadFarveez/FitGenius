import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, Send, ShieldCheck, Trash2 } from 'lucide-react';
import type { ChatMessage, UserProfile } from '../types/fitness';
import { formatGoalLabel } from '../utils/fitnessMath';

interface ChatbotViewProps {
  profile: UserProfile;
  messages: ChatMessage[];
  onSendMessage: (text: string) => Promise<void>;
  onClearChat: () => Promise<void>;
}

const SUGGESTED_QUESTIONS = [
  'How can I build muscle at home?',
  'Give me a beginner chest workout.',
  'How much protein do I need daily?',
  'What exercises target the triceps?',
  'I have only dumbbells. Suggest a workout.',
  'How many rest days should I take?',
];

function renderInlineFormatting(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-zinc-100">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="not-italic font-medium text-emerald-300">
          {part.slice(1, -1)}
        </em>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function FormattedMessage({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={idx} className="h-1" />;
        }
        if (line === '---' || line === '***') {
          return <hr key={idx} className="border-zinc-800 my-2" />;
        }
        if (line.startsWith('#### ') || line.startsWith('### ') || line.startsWith('## ')) {
          const heading = line.replace(/^#{2,4}\s+/, '');
          return (
            <div key={idx} className="font-display font-semibold text-emerald-400 pt-1">
              {renderInlineFormatting(heading)}
            </div>
          );
        }
        if (line.startsWith('* ') || line.startsWith('- ')) {
          const itemText = line.slice(2);
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="text-emerald-400 mt-0.5 shrink-0" aria-hidden="true">
                •
              </span>
              <span>{renderInlineFormatting(itemText)}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineFormatting(line)}</p>;
      })}
    </div>
  );
}

export function ChatbotView({
  profile,
  messages,
  onSendMessage,
  onClearChat,
}: ChatbotViewProps) {
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  const handleSubmit = async (textToSend?: string) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || sending) return;

    setError(null);
    setSending(true);
    if (!textToSend) setInput('');

    try {
      await onSendMessage(trimmed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reach the AI coach.');
      if (!textToSend) setInput(trimmed);
    } finally {
      setSending(false);
    }
  };

  const handleClear = async () => {
    if (clearing || sending) return;
    setClearing(true);
    setError(null);
    try {
      await onClearChat();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to clear chat.');
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Main Conversation Column */}
      <div className="lg:col-span-8 flex flex-col bg-[#121517] border border-zinc-800/80 rounded-xl overflow-hidden min-h-[600px] max-h-[78vh]">
        {/* Chat Header */}
        <div className="px-5 py-4 border-b border-zinc-800/80 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/src/assets/images/coach_emblem_1796345798406.jpg"
              alt="FitGenius AI Coach"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-lg object-cover border border-zinc-700/80 shrink-0"
            />
            <div className="min-w-0">
              <h2 className="font-display font-semibold text-sm sm:text-base text-zinc-100 truncate">
                FitGenius AI Coach
              </h2>
              <p className="text-xs text-zinc-400 truncate">
                {formatGoalLabel(profile.fitnessGoal)} · {profile.experienceLevel} ·{' '}
                {profile.workoutLocation === 'gym' ? 'Gym' : 'Home'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClear}
            disabled={clearing || sending}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-700/80 bg-zinc-900 hover:bg-zinc-800 text-xs font-medium text-zinc-300 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Chat</span>
          </button>
        </div>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                    isUser
                      ? 'bg-emerald-500 text-zinc-950 font-medium whitespace-pre-wrap'
                      : 'bg-zinc-900 border border-zinc-800 text-zinc-200'
                  }`}
                >
                  {isUser ? msg.content : <FormattedMessage content={msg.content} />}
                </div>
              </div>
            );
          })}

          {sending && (
            <div className="flex justify-start" aria-live="polite">
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 text-xs text-zinc-400 flex items-center gap-2">
                <span>FitGenius AI is thinking</span>
                <span className="inline-flex gap-1" aria-hidden="true">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce [animation-delay:120ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-bounce [animation-delay:240ms]" />
                </span>
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Error Banner */}
        {error && (
          <div
            role="alert"
            className="mx-5 mb-3 px-4 py-2.5 rounded-lg bg-red-950/50 border border-red-800/70 text-xs text-red-200 flex items-center gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSubmit();
          }}
          className="p-4 border-t border-zinc-800/80 bg-[#0F1113] flex items-center gap-3"
        >
          <label htmlFor="chat-message-input" className="sr-only">
            Ask FitGenius AI a fitness question
          </label>
          <input
            id="chat-message-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about workouts, form cues, protein intake, or exercise swaps..."
            maxLength={2000}
            disabled={sending}
            className="flex-1 bg-zinc-900 border border-zinc-800 focus:border-emerald-500 rounded-lg px-4 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" />
            <span>Send</span>
          </button>
        </form>
      </div>

      {/* Right Context & Suggested Prompts Column */}
      <aside className="lg:col-span-4 space-y-5">
        <div className="bg-[#121517] border border-zinc-800/80 rounded-xl p-5 space-y-3">
          <h3 className="font-display font-semibold text-sm text-zinc-100">
            Suggested Questions
          </h3>
          <p className="text-xs text-zinc-400">
            Click any prompt to ask your coach right away.
          </p>
          <div className="space-y-2">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => void handleSubmit(q)}
                className="w-full text-left px-3 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800/80 hover:border-emerald-500/40 text-xs text-zinc-200 transition-colors cursor-pointer disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-[#121517] border border-zinc-800/80 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-emerald-400">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <h3 className="font-display font-semibold text-sm text-zinc-100">
              Active Profile &amp; Safety
            </h3>
          </div>
          <div className="text-xs text-zinc-400 space-y-1.5 leading-relaxed">
            <p>
              Equipment loaded:{' '}
              <span className="text-zinc-200">
                {profile.availableEquipment.join(', ') || 'Bodyweight'}
              </span>
            </p>
            <p>
              FitGenius AI offers general fitness education and does not diagnose medical conditions. Stop exercising immediately if you feel sharp pain, dizziness, or chest discomfort, and consult a healthcare professional when needed.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
