import React from 'react';
import { INDIAN_STATES_AND_UTS } from '../utils/welfarePassportUtils';

const OPTIONS = {
  gender: [['female', 'woman'], ['male', 'man'], ['other', 'person']],
  state: INDIAN_STATES_AND_UTS.filter(s => s !== 'All-India').map(s => [s, s]),
  occupation: [
    ['farmer', 'farm'], ['homemaker', 'run the home'], ['student', 'study'], ['artisan', 'practise a craft'], ['daily_wage', 'work for a daily wage'],
    ['street_vendor', 'sell on the street'], ['self_employed', 'work for myself'], ['salaried', 'have a salaried job'], ['unemployed', 'am looking for work'], ['retired', 'am retired']
  ],
  land: [['none', 'no land'], ['below_2_acres', 'up to 2 acres'], ['2_to_5_acres', '2 to 5 acres'], ['above_5_acres', 'more than 5 acres']],
  income: [[50000, '₹50,000'], [100000, '₹1 lakh'], [200000, '₹2 lakh'], [300000, '₹3 lakh'], [500000, '₹5 lakh'], [800000, '₹8 lakh'], [1200000, '₹12 lakh']],
  category: [['general', 'General'], ['ews', 'EWS'], ['obc', 'OBC'], ['sc', 'SC'], ['st', 'ST']],
  bank: [['yes', 'have'], ['no', 'do not have']]
};

/** One sentence about a person, with the answers as fields inside it. */
export default function AnswerSentence({ answers, onChange }) {
  const pick = (name, label) => (
    <select className="blank" aria-label={label} value={answers[name]} onChange={e => onChange({ [name]: e.target.value })}>
      {OPTIONS[name].map(([value, text]) => <option key={value} value={value}>{text}</option>)}
    </select>
  );

  return (
    <form className="sentence" aria-label="About you" onSubmit={e => e.preventDefault()}>
      I am a {pick('gender', 'Gender')} aged{' '}
      <input className="blank blank-age" type="number" inputMode="numeric" min="0" max="120" aria-label="Age" value={answers.age} onChange={e => onChange({ age: e.target.value })} />{' '}
      from {pick('state', 'State or union territory')}. I {pick('occupation', 'Work')}
      {answers.occupation === 'farmer' && <> and own {pick('land', 'Farm land you own')}</>}.
      My family earns about {pick('income', 'Family income a year')} a year. My category is {pick('category', 'Social category')} and I {pick('bank', 'Bank account')} a bank account.
    </form>
  );
}
