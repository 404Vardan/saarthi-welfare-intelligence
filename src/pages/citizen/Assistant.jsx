import React, { useEffect, useRef, useState } from 'react';
import { Send, ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useAssistant } from '../../utils/useAssistant';
import FeedbackWidget from '../../components/common/FeedbackWidget';
import LanguageSelector from '../../components/common/LanguageSelector';

export default function CitizenAssistant() {
  const { evaluations } = useAuth();
  const { t } = useLanguage();
  const { greeting, messages, busy, send } = useAssistant();
  const [input, setInput] = useState('');
  const list = useRef(null);

  useEffect(() => { list.current?.scrollTo?.({ top: list.current.scrollHeight, behavior: 'smooth' }); }, [messages, busy]);

  const top = evaluations.find(e => e.status === 'eligible');
  const near = evaluations.find(e => e.status === 'nearly_eligible');
  const prompts = [
    'Which schemes do I qualify for?',
    top && `Why do I qualify for ${top.schemeName}?`,
    'Which documents am I missing?',
    near && `Why do I miss out on ${near.schemeName}?`,
    'मैं किन योजनाओं के लिए पात्र हूँ?',
    'હું કઈ યોજનાઓ માટે પાત્ર છું?'
  ].filter(Boolean);

  const submit = e => {
    e.preventDefault();
    if (send(input)) setInput('');
  };

  return (
    <div>
      <header className="page-header" style={{ marginBottom: '1rem' }}>
        <div>
          <h1 className="page-title">{t('askSaarthi')}</h1>
          <p className="page-description">Ask about a scheme, a rule or a document, in your own words.</p>
        </div>
        <LanguageSelector />
      </header>

      <p style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', fontSize: '0.82rem', marginBottom: '1rem' }}>
        <ShieldAlert size={16} style={{ flexShrink: 0, marginTop: '2px' }} />
        The assistant explains results. The rule engine works them out, and the department makes the final decision.
      </p>

      <div className="chip-row">
        {prompts.map(p => <button key={p} type="button" className="filter-chip" disabled={busy} onClick={() => send(p)}>{p}</button>)}
      </div>

      <div className="chat-container">
        <div className="chat-messages" ref={list} aria-live="polite">
          <div className="chat-message ai">{greeting}</div>
          {messages.map(m => (
            <div key={m.id} className={`chat-message ${m.sender}`}>
              <div style={{ whiteSpace: 'pre-wrap' }}>{m.text}</div>
              {m.sender === 'ai' && (
                <div style={{ marginTop: '10px', paddingTop: '8px', borderTop: '1px solid var(--border)', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '8px', fontSize: '0.75rem', color: 'var(--slate)' }}>
                  <span>{m.source === 'ai' ? 'AI-written, based on your results' : 'Written from your rule results, without AI'}</span>
                  <FeedbackWidget contextType="assistant_response" contextId={`answer-${m.id}`} contextTitle="Assistant answer" />
                </div>
              )}
            </div>
          ))}
          {busy && <div className="chat-message ai">Checking…</div>}
        </div>

        <form onSubmit={submit} className="chat-input-area">
          <input type="text" className="form-input" aria-label="Your question" placeholder="Ask about eligibility, documents or how to apply" value={input} onChange={e => setInput(e.target.value)} />
          <button type="submit" className="btn btn-primary" disabled={busy || !input.trim()}><Send size={16} /> Send</button>
        </form>
      </div>
    </div>
  );
}
