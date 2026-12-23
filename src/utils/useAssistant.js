import { useCallback, useEffect, useRef, useState } from 'react';
import { GeminiAPI } from '../api/geminiApi';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const GREETINGS = {
  hi: name => `नमस्ते ${name}! मैं योजनाओं के नियम, ज़रूरी दस्तावेज़ और आपकी पात्रता का कारण बता सकता हूँ।`,
  gu: name => `નમસ્તે ${name}! હું યોજનાના નિયમો, જરૂરી દસ્તાવેજો અને તમારી પાત્રતાનું કારણ સમજાવી શકું છું.`,
  en: name => `Namaste ${name}! I can explain scheme rules, required documents, and why you do or do not qualify.`
};

/** Conversation state shared by the assistant page and the floating panel. */
export function useAssistant() {
  const { profile, evaluations } = useAuth();
  const { currentLang } = useLanguage();
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const pending = useRef(false);
  const mounted = useRef(true);
  const nextId = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  /** Returns false when the question was not accepted (empty, or another one is running). */
  const send = useCallback(question => {
    const text = question.trim();
    if (!text || pending.current) return false;
    pending.current = true;
    setBusy(true);
    setMessages(prev => [...prev, { id: nextId.current++, sender: 'user', text }]);
    GeminiAPI.ask(text, { profile, evaluations, lang: currentLang }).then(reply => {
      pending.current = false;
      if (!mounted.current) return;
      setMessages(prev => [...prev, { id: nextId.current++, sender: 'ai', ...reply }]);
      setBusy(false);
    });
    return true;
  }, [profile, evaluations, currentLang]);

  const name = profile?.full_name?.split(' ')[0] || '';
  const greeting = (GREETINGS[currentLang] || GREETINGS.en)(name).replace(' !', '!');
  return { greeting, messages, busy, send };
}
