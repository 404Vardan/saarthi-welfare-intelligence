import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ChevronRight, Send, Sparkles, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useAssistant } from '../../utils/useAssistant';

export default function AskSaarthiDrawer() {
  const { pathname } = useLocation();
  const { evaluations } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const { greeting, messages, busy, send } = useAssistant();
  const end = useRef(null);

  useEffect(() => { end.current?.scrollIntoView?.({ block: 'nearest' }); }, [messages, busy, isOpen]);

  // The full assistant page has its own conversation
  if (pathname === '/citizen/assistant') return null;

  const top = evaluations.find(e => e.status === 'eligible');
  const suggestions = [
    'Which schemes do I qualify for?',
    'Which documents am I missing?',
    top && `Why do I qualify for ${top.schemeName}?`
  ].filter(Boolean);

  const submit = e => {
    e.preventDefault();
    if (send(input)) setInput('');
  };

  return (
    <>
      <button type="button" className="ask-fab" onClick={() => setIsOpen(open => !open)} aria-expanded={isOpen}>
        <Sparkles size={18} color="#C4A252" />
        <span>Ask Saarthi</span>
      </button>

      {isOpen && (
        <section className="ask-panel" aria-label="Ask Saarthi" onKeyDown={e => e.key === 'Escape' && setIsOpen(false)}>
          <div style={{ background: 'var(--ink-navy)', color: 'white', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong>Ask Saarthi</strong>
            <button type="button" onClick={() => setIsOpen(false)} aria-label="Close assistant" style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer', padding: '6px' }}><X size={18} /></button>
          </div>

          <div className="chat-messages" style={{ padding: '14px', gap: '10px' }} aria-live="polite">
            <div className="chat-message ai">{greeting}</div>
            {messages.map(m => <div key={m.id} className={`chat-message ${m.sender}`} style={{ whiteSpace: 'pre-wrap' }}>{m.text}</div>)}
            {busy && <div className="chat-message ai">Checking…</div>}
            <div ref={end} />
          </div>

          {messages.length === 0 && (
            <div style={{ padding: '8px 12px', display: 'grid', gap: '6px' }}>
              {suggestions.map(q => (
                <button key={q} type="button" className="btn btn-outline btn-sm" style={{ justifyContent: 'space-between', textAlign: 'left', whiteSpace: 'normal' }} onClick={() => send(q)}>
                  {q} <ChevronRight size={12} style={{ flexShrink: 0 }} />
                </button>
              ))}
            </div>
          )}

          <form onSubmit={submit} style={{ padding: '10px 12px', borderTop: '1px solid var(--border)', display: 'flex', gap: '6px' }}>
            <input type="text" className="form-input" aria-label="Your question" placeholder="Ask about a scheme or document" autoFocus value={input} onChange={e => setInput(e.target.value)} />
            <button type="submit" className="btn btn-primary btn-sm" aria-label="Send" disabled={busy || !input.trim()}><Send size={14} /></button>
          </form>
        </section>
      )}
    </>
  );
}
