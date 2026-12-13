import { useState, useEffect, useRef } from 'react';
import {
  Send, AlertTriangle, Shield, MessageCircle, Phone,
  MapPin, HelpCircle, Zap, Bot, ChevronDown, type LucideIcon
} from 'lucide-react';
import api from '../lib/api';
import { useSosStore } from '../store/sos.store';

interface Message {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  offer_sos?: boolean;
  timestamp?: Date;
}

const QUICK_PROMPTS: { text: string; icon: LucideIcon; tag?: string }[] = [
  { text: 'Am I safe here?',           icon: MapPin,        tag: 'Location' },
  { text: 'I feel unsafe right now',   icon: AlertTriangle, tag: 'Urgent' },
  { text: 'Safety tips for tonight',   icon: Shield,        tag: 'Tips' },
  { text: 'What to do if followed',    icon: HelpCircle,    tag: 'Advice' },
  { text: 'Emergency numbers nearby',  icon: Phone,         tag: 'Numbers' },
];

const HELPLINES = [
  { num: '112', label: 'Emergency' },
  { num: '100', label: 'Police' },
  { num: '1091', label: "Women's Help" },
];

const FOLLOW_UPS: Record<string, string[]> = {
  safe:      ['What areas to avoid?', 'Share my location', 'Call for help'],
  unsafe:    ['Trigger SOS now', 'Nearest safe place', 'Call police 100'],
  tips:      ['More nighttime tips', 'Safe route planning', 'Share my route'],
  followed:  ['Trigger SOS', 'Find safe space nearby', 'Call 112 now'],
  numbers:   ['Who to call for what?', 'Save these contacts', 'Police stations near me'],
};

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([{
    id: 0, role: 'assistant',
    content: "Hello! I'm your AI safety assistant, powered by Groq LLaMA 3. I'm here to help you stay safe — ask me for routes, emergency advice, or safety tips.",
    timestamp: new Date(),
  }]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [showScrollDown, setShowScrollDown] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { startCountdown } = useSosStore();

  const lastMsg = messages[messages.length - 1];
  const hasSosOffer = lastMsg?.role === 'assistant' && lastMsg?.offer_sos;

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  function handleScroll() {
    const el = scrollRef.current;
    if (!el) return;
    setShowScrollDown(el.scrollHeight - el.scrollTop - el.clientHeight > 80);
  }

  async function sendMessage(text?: string) {
    const msgText = (text || input).trim();
    if (!msgText || sending) return;
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    const userMsg: Message = { id: Date.now(), role: 'user', content: msgText, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setSending(true);
    try {
      const res = await api.post('/api/chat/message', { session_id: sessionId, message: msgText });
      setSessionId(res.data.session_id);
      setMessages(prev => [...prev, {
        id: Date.now() + 1, role: 'assistant',
        content: res.data.reply, offer_sos: res.data.offer_sos,
        timestamp: new Date(),
      }]);
    } catch {
      setMessages(prev => [...prev, {
        id: Date.now() + 1, role: 'assistant',
        content: "I'm having trouble connecting. If you're in danger, use the SOS button or call 112 immediately.",
        timestamp: new Date(),
      }]);
    } finally {
      setSending(false);
    }
  }

  function fmt(d?: Date) {
    return d ? d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '';
  }

  return (
    <div className="flex h-full overflow-hidden" style={{ background: 'var(--color-bg-canvas)' }}>

      {/* ── Left panel (desktop) ─────────── */}
      <div className="hidden lg:flex flex-col flex-shrink-0"
        style={{ width: 264, borderRight: '1px solid var(--color-border-default)', background: 'var(--color-bg-surface)' }}>

        {/* AI identity */}
        <div className="p-5 flex-shrink-0" style={{ borderBottom: '1px solid var(--color-border-default)' }}>
          <div className="flex items-center gap-3 mb-3">
            <div style={{
              width: 44, height: 44, borderRadius: 12,
              background: 'linear-gradient(135deg, var(--color-accent-surface), rgba(15,118,110,0.25))',
              border: '1px solid var(--color-accent-border)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Bot style={{ width: 22, height: 22, color: 'var(--color-text-link)' }} />
            </div>
            <div>
              <p style={{ fontSize: '14px', fontWeight: 700, color: 'var(--color-text-primary)', lineHeight: 1.2 }}>Safety Assistant</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="rounded-full animate-pulse" style={{ width: 5, height: 5, background: 'var(--color-success)', display: 'inline-block' }} />
                <p style={{ fontSize: '10px', color: 'var(--color-success-text)', fontWeight: 600 }}>Online</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg"
            style={{ background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-default)' }}>
            <Zap style={{ width: 11, height: 11, color: 'var(--color-warning-text)', flexShrink: 0 }} />
            <p style={{ fontSize: '10px', color: 'var(--color-text-secondary)', fontWeight: 500 }}>Powered by Groq · LLaMA 3</p>
          </div>
        </div>

        {/* Suggested prompts */}
        <div className="flex-1 overflow-y-auto px-3 py-4">
          <p className="section-title">Suggested Questions</p>
          <div className="flex flex-col gap-0.5">
            {QUICK_PROMPTS.map(p => (
              <button key={p.text} onClick={() => sendMessage(p.text)} disabled={sending}
                className="flex items-center gap-2.5 w-full text-left rounded-lg disabled:opacity-40 transition-colors px-2.5 py-2"
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: 'var(--color-text-secondary)', fontSize: '12px' }}
                onMouseEnter={e => (e.currentTarget.style.background = 'var(--color-bg-elevated)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                <p.icon style={{ width: 14, height: 14, flexShrink: 0, color: 'var(--color-text-tertiary)' }} strokeWidth={1.75} />
                <span className="flex-1">{p.text}</span>
                {p.tag && <span className="tag">{p.tag}</span>}
              </button>
            ))}
          </div>
        </div>

        {/* Helplines */}
        <div className="px-4 py-4 flex-shrink-0" style={{ borderTop: '1px solid var(--color-border-default)' }}>
          <p className="section-title mb-2">Helplines</p>
          <div className="flex flex-col gap-1">
            {HELPLINES.map(({ num, label }) => (
              <a key={num} href={`tel:${num}`} className="flex items-center justify-between py-1.5 rounded px-1"
                style={{ textDecoration: 'none', color: 'var(--color-text-secondary)', fontSize: '12px' }}
                onMouseEnter={e => (e.currentTarget.style.color = 'var(--color-text-primary)')}
                onMouseLeave={e => (e.currentTarget.style.color = 'var(--color-text-secondary)')}>
                <span>{label}</span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', fontWeight: 700, color: 'var(--color-danger-text)' }}>{num}</span>
              </a>
            ))}
          </div>
          <p style={{ fontSize: '10px', color: 'var(--color-text-tertiary)', marginTop: 8 }}>{messages.length} messages in session</p>
        </div>
      </div>

      {/* ── Main chat area ───────────────── */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">

        {/* Chat header */}
        <div className="flex items-center gap-3 px-5 py-3 flex-shrink-0"
          style={{ borderBottom: '1px solid var(--color-border-default)', background: 'var(--color-bg-surface)' }}>
          <div style={{ width: 32, height: 32, borderRadius: 9, background: 'var(--color-accent-surface)', border: '1px solid var(--color-accent-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Shield style={{ width: 14, height: 14, color: 'var(--color-text-link)' }} />
          </div>
          <div>
            <p style={{ fontSize: '13px', fontWeight: 700, color: 'var(--color-text-primary)', lineHeight: 1.2 }}>Safety Assistant</p>
            <p style={{ fontSize: '10px', color: 'var(--color-success-text)' }}>● Always available · Groq LLaMA 3</p>
          </div>
          {/* Mobile helplines */}
          <div className="lg:hidden flex items-center gap-3 ml-auto">
            {HELPLINES.map(({ num }) => (
              <a key={num} href={`tel:${num}`} style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', fontWeight: 700, color: 'var(--color-danger-text)', textDecoration: 'none' }}>{num}</a>
            ))}
          </div>
        </div>

        {/* SOS emergency banner */}
        {hasSosOffer && (
          <div className="flex items-center gap-3 px-4 py-3 flex-shrink-0 animate-fade-in"
            style={{ background: 'var(--color-danger-surface)', borderBottom: '1px solid var(--color-danger-border)' }}>
            <AlertTriangle style={{ width: 16, height: 16, color: 'var(--color-danger-text)', flexShrink: 0 }} />
            <p style={{ flex: 1, fontSize: '13px', fontWeight: 600, color: 'var(--color-danger-text)' }}>
              It sounds like you may be in danger. Should I send an emergency alert now?
            </p>
            <button onClick={() => startCountdown()}
              style={{ padding: '6px 14px', borderRadius: 8, border: 'none', cursor: 'pointer', background: 'var(--color-danger)', color: 'white', fontSize: '12px', fontWeight: 700, flexShrink: 0 }}>
              Send SOS
            </button>
          </div>
        )}

        {/* Messages */}
        <div ref={scrollRef} onScroll={handleScroll}
          className="flex-1 overflow-y-auto custom-scrollbar px-4 py-5 space-y-5"
          role="log" aria-live="polite" style={{ background: 'var(--color-bg-canvas)' }}>

          {messages.map(msg => (
            <div key={msg.id} className={`flex gap-3 animate-fade-in ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'assistant' && (
                <div style={{ width: 28, height: 28, borderRadius: 8, background: 'var(--color-accent-surface)', border: '1px solid var(--color-accent-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 }}>
                  <Bot style={{ width: 13, height: 13, color: 'var(--color-text-link)' }} />
                </div>
              )}
              <div className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'} max-w-[76%]`}>
                <div className={msg.role === 'user' ? 'bubble-user' : 'bubble-assistant'}
                  style={{ padding: '10px 14px', fontSize: '13px', lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>
                  {msg.content}
                </div>
                <p style={{ fontSize: '10px', color: 'var(--color-text-tertiary)', marginTop: 4, padding: '0 2px' }}>
                  {fmt(msg.timestamp)}
                </p>
              </div>
              {msg.role === 'user' && (
                <div className="avatar avatar-sm flex-shrink-0" style={{ marginTop: 2, borderRadius: 8 }}>
                  <span style={{ fontSize: 10, fontWeight: 700 }}>U</span>
                </div>
              )}
            </div>
          ))}

          {/* Typing indicator */}
          {sending && (
            <div className="flex gap-3 animate-fade-in">
              <div style={{ width: 28, height: 28, borderRadius: 8, background: 'var(--color-accent-surface)', border: '1px solid var(--color-accent-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                <Bot style={{ width: 13, height: 13, color: 'var(--color-text-link)' }} />
              </div>
              <div className="bubble-assistant flex items-center gap-1.5" style={{ padding: '12px 16px' }}>
                <span className="typing-dot" /><span className="typing-dot" /><span className="typing-dot" />
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Scroll to bottom */}
        {showScrollDown && (
          <button onClick={() => endRef.current?.scrollIntoView({ behavior: 'smooth' })}
            className="absolute bottom-20 right-6 rounded-full flex items-center justify-center"
            style={{ width: 32, height: 32, background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-strong)', color: 'var(--color-text-secondary)', cursor: 'pointer', zIndex: 10, boxShadow: 'var(--shadow-raised)' }}>
            <ChevronDown style={{ width: 16, height: 16 }} />
          </button>
        )}

        {/* Mobile quick prompts */}
        <div className="lg:hidden flex gap-2 px-4 py-2 overflow-x-auto flex-shrink-0 custom-scrollbar"
          style={{ borderTop: '1px solid var(--color-border-default)', background: 'var(--color-bg-surface)' }}>
          {QUICK_PROMPTS.map(p => (
            <button key={p.text} onClick={() => sendMessage(p.text)} disabled={sending}
              className="flex items-center gap-1.5 flex-shrink-0 rounded-full disabled:opacity-40"
              style={{ padding: '5px 12px', fontSize: '11px', color: 'var(--color-text-secondary)', background: 'var(--color-bg-elevated)', border: '1px solid var(--color-border-default)', cursor: 'pointer', whiteSpace: 'nowrap' }}>
              <p.icon style={{ width: 11, height: 11, flexShrink: 0 }} />
              <span>{p.text}</span>
            </button>
          ))}
        </div>

        {/* Input bar */}
        <div className="px-4 py-3 flex-shrink-0"
          style={{ borderTop: '1px solid var(--color-border-default)', background: 'var(--color-bg-surface)' }}>
          <form onSubmit={e => { e.preventDefault(); sendMessage(); }} className="flex gap-2 items-end">
            <div className="flex-1 relative">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={e => { setInput(e.target.value); e.target.style.height = 'auto'; e.target.style.height = Math.min(e.target.scrollHeight, 140) + 'px'; }}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                placeholder="Ask your safety assistant… (Enter to send)"
                rows={1}
                className="input w-full resize-none"
                style={{ minHeight: 40, maxHeight: 140, paddingTop: 10, paddingBottom: 10, lineHeight: 1.5 }}
                aria-label="Type your message"
              />
            </div>
            <button type="submit" disabled={!input.trim() || sending}
              className="btn-primary flex-shrink-0"
              style={{ width: 40, height: 40, padding: 0, borderRadius: 10, flexShrink: 0 }}>
              <Send style={{ width: 15, height: 15 }} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
