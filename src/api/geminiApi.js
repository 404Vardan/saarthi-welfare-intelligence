import { supabase } from './supabaseClient.js';
import { isDemoSession } from '../utils/session.js';

const REPLIES = {
  en: {
    docsReady: (n, names) => `Your vault holds a document for every proof these schemes ask for: ${names}. ${n} of them are verified; an official still has to confirm the rest.`,
    docsMissing: (scheme, names) => `For ${scheme} you still need: ${names}. You can add them in the Document Vault.`,
    noMatches: 'No scheme matches your profile yet. Complete your Welfare Passport so more rules can be checked.',
    eligible: (scheme, reasons, benefit) => `Your profile meets the rules Saarthi checks for ${scheme}. ${reasons} Benefit: ${benefit}. The department makes the final decision.`,
    notEligible: (scheme, reasons) => `Your profile does not meet the rules for ${scheme}. ${reasons}`,
    unknown: (scheme, fields) => `Saarthi cannot decide on ${scheme} yet. It needs these answers from your Welfare Passport: ${fields}.`,
    informational: scheme => `Saarthi has no machine-checkable rules for ${scheme}, so please confirm your eligibility on its official page.`,
    summary: (n, names) => `Your profile meets the rules of ${n} schemes, including ${names}. Open Recommendations to see the reason for each one.`,
    confirm: conditions => ` You still need to confirm: ${conditions}.`,
    met: 'Met', notMet: 'Not met'
  },
  hi: {
    docsReady: (n, names) => `इन योजनाओं के लिए मांगे गए सभी दस्तावेज़ आपके लॉकर में हैं: ${names}। इनमें से ${n} सत्यापित हैं; बाकी की पुष्टि अधिकारी करेंगे।`,
    docsMissing: (scheme, names) => `${scheme} के लिए अभी ये दस्तावेज़ चाहिए: ${names}। इन्हें दस्तावेज़ लॉकर में जोड़ें।`,
    noMatches: 'अभी कोई योजना आपकी प्रोफ़ाइल से मेल नहीं खाती। अधिक नियम जाँचने के लिए अपना वेलफेयर पासपोर्ट पूरा करें।',
    eligible: (scheme, reasons, benefit) => `आपकी प्रोफ़ाइल ${scheme} के जाँचे गए नियम पूरे करती है। ${reasons} लाभ: ${benefit}। अंतिम निर्णय विभाग का होगा।`,
    notEligible: (scheme, reasons) => `आपकी प्रोफ़ाइल ${scheme} के नियम पूरे नहीं करती। ${reasons}`,
    unknown: (scheme, fields) => `${scheme} पर अभी निर्णय नहीं हो सकता। वेलफेयर पासपोर्ट में यह जानकारी दें: ${fields}।`,
    informational: scheme => `${scheme} के नियम यहाँ जाँचे नहीं जा सकते। कृपया आधिकारिक पेज पर पात्रता देखें।`,
    summary: (n, names) => `आपकी प्रोफ़ाइल ${n} योजनाओं के नियम पूरे करती है, जैसे ${names}। हर योजना का कारण सिफ़ारिशें पेज पर देखें।`,
    confirm: conditions => ` इसकी पुष्टि करें: ${conditions}।`,
    met: 'पूरा', notMet: 'पूरा नहीं'
  },
  gu: {
    docsReady: (n, names) => `આ યોજનાઓ માટે જરૂરી બધા દસ્તાવેજો તમારા લૉકરમાં છે: ${names}. તેમાંથી ${n} ચકાસાયેલ છે; બાકીની પુષ્ટિ અધિકારી કરશે.`,
    docsMissing: (scheme, names) => `${scheme} માટે હજુ આ દસ્તાવેજો જોઈએ: ${names}. તેમને દસ્તાવેજ લૉકરમાં ઉમેરો.`,
    noMatches: 'હજુ કોઈ યોજના તમારી પ્રોફાઇલ સાથે મેળ ખાતી નથી. વધુ નિયમો ચકાસવા તમારો વેલફેર પાસપોર્ટ પૂરો કરો.',
    eligible: (scheme, reasons, benefit) => `તમારી પ્રોફાઇલ ${scheme} ના ચકાસાયેલ નિયમો પૂરા કરે છે. ${reasons} લાભ: ${benefit}. અંતિમ નિર્ણય વિભાગ લેશે.`,
    notEligible: (scheme, reasons) => `તમારી પ્રોફાઇલ ${scheme} ના નિયમો પૂરા કરતી નથી. ${reasons}`,
    unknown: (scheme, fields) => `${scheme} વિશે હજુ નિર્ણય થઈ શકતો નથી. વેલફેર પાસપોર્ટમાં આ માહિતી આપો: ${fields}.`,
    informational: scheme => `${scheme} ના નિયમો અહીં ચકાસી શકાતા નથી. કૃપા કરીને સત્તાવાર પેજ પર પાત્રતા જુઓ.`,
    summary: (n, names) => `તમારી પ્રોફાઇલ ${n} યોજનાઓના નિયમો પૂરા કરે છે, જેમ કે ${names}. દરેકનું કારણ ભલામણો પેજ પર જુઓ.`,
    confirm: conditions => ` આની પુષ્ટિ કરો: ${conditions}.`,
    met: 'પૂરું', notMet: 'પૂરું નથી'
  }
};

const ALIASES = {
  'PM-KISAN': ['kisan samman', 'pm kisan', 'किसान सम्मान', 'पीएम किसान', 'કિસાન સન્માન'],
  'PMJAY': ['ayushman', 'pm jay', 'pmjay', 'आयुष्मान', 'આયુષ્માન'],
  'AB-PMJAY': ['ayushman', 'pm jay', 'pmjay', 'आयुष्मान', 'આયુષ્માન']
};

const simplify = v => String(v || '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();

/** The scheme a question names, by code, short name or full name; the longest mention wins. */
export function findMentionedScheme(question, evaluations = []) {
  const q = ` ${simplify(question)} `;
  let best = null;
  evaluations.forEach(e => {
    [e.schemeCode, e.schemeShortName, e.schemeName, ...(ALIASES[e.schemeCode] || [])].map(simplify).filter(n => n.length > 2).forEach(name => {
      if (q.includes(` ${name} `) && name.length > (best?.length || 0)) best = { evaluation: e, length: name.length };
    });
  });
  return best?.evaluation || null;
}

/** Answers from the citizen's own evaluation, without any AI. */
export function answerFromRules(question, evaluations = [], lang = 'en') {
  const text = REPLIES[lang] || REPLIES.en;
  const eligible = evaluations.filter(e => e.status === 'eligible');
  const scheme = findMentionedScheme(question, evaluations);
  const q = question.toLowerCase();

  if (/document|missing|proof|certificate|paper|दस्तावेज|प्रमाण|દસ્તાવેજ|પુરાવા/.test(q)) {
    const targets = scheme ? [scheme] : eligible.slice(0, 3);
    if (targets.length === 0) return text.noMatches;
    const withGaps = targets.find(e => (e.documents || []).some(d => !d.available));
    if (withGaps) return text.docsMissing(withGaps.schemeName, withGaps.documents.filter(d => !d.available).map(d => d.name).join(', '));
    const docs = [...new Map(targets.flatMap(e => e.documents || []).map(d => [d.name, d])).values()];
    return text.docsReady(docs.filter(d => d.verified).length, docs.map(d => d.name).join(', '));
  }

  if (scheme) {
    const reasons = status => (scheme.ruleBreakdown || []).filter(r => r.status === status).slice(0, 3)
      .map(r => `${status === 'passed' ? text.met : text.notMet}: ${r.rule} (${r.citizenValue}).`).join(' ');
    if (scheme.status === 'eligible' || scheme.status === 'partially_verified') {
      const open = scheme.status === 'partially_verified' ? scheme.unencodedConditions || [] : [];
      return text.eligible(scheme.schemeName, reasons('passed'), scheme.benefit) + (open.length ? text.confirm(open.join('; ')) : '');
    }
    if (scheme.status === 'insufficient_data') {
      return text.unknown(scheme.schemeName, (scheme.ruleBreakdown || []).filter(r => r.isMissingData).map(r => r.rule).join(', '));
    }
    if (scheme.status === 'informational_only') return text.informational(scheme.schemeName);
    return text.notEligible(scheme.schemeName, reasons('failed'));
  }

  if (eligible.length === 0) return text.noMatches;
  return text.summary(eligible.length, eligible.slice(0, 3).map(e => e.schemeName).join(', '));
}

const languageOf = (question, lang) => {
  if (/[\u0A80-\u0AFF]/.test(question)) return 'gu';
  if (/[\u0900-\u097F]/.test(question)) return lang === 'mr' ? 'mr' : 'hi';
  return lang;
};

export const GeminiAPI = {
  /** Resolves with { text, source: 'ai' | 'rules' }; never rejects. */
  async ask(question, { profile, evaluations = [], lang = 'en' }) {
    const language = languageOf(question, lang);
    // Demo sessions have no account the assistant service could accept
    if (!isDemoSession()) {
      try {
        const scheme = findMentionedScheme(question, evaluations);
        const relevant = [scheme, ...evaluations.filter(e => e.status === 'eligible' && e !== scheme).slice(0, 8)].filter(Boolean);
        const { data, error } = await supabase.functions.invoke('ask-saarthi', {
          body: {
            query: question,
            language,
            eligibleCount: evaluations.filter(e => e.status === 'eligible').length,
            // Only what an answer needs: no name, contact or document numbers
            citizenContext: {
              state: profile?.state, district: profile?.district, occupation: profile?.occupation,
              income_annual: profile?.income_annual, land_ownership: profile?.land_ownership
            },
            schemes: relevant.map(e => ({
              name: e.schemeName, code: e.schemeCode, status: e.status, benefit: e.benefit,
              failedRules: (e.ruleBreakdown || []).filter(r => r.status === 'failed').map(r => `${r.rule}: has ${r.citizenValue}, needs ${r.requiredValue}`),
              unknownRules: (e.ruleBreakdown || []).filter(r => r.isMissingData).map(r => r.rule),
              missingDocuments: (e.documents || []).filter(d => !d.available).map(d => d.name)
            }))
          }
        });
        if (!error && data?.response) return { text: data.response, source: 'ai' };
        if (error) console.warn('[Saarthi] Assistant service:', error.message);
      } catch (err) {
        console.warn('[Saarthi] Assistant service:', err.message);
      }
    }
    return { text: answerFromRules(question, evaluations, language), source: 'rules' };
  }
};

export default GeminiAPI;
