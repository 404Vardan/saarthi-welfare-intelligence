import React from 'react';
import { Link } from 'react-router-dom';

export default function PrivacyPolicy() {
  return (
    <article className="legal-page">
      <h1>Privacy</h1>
      <p>Saarthi is an academic project. Please do not enter real Aadhaar numbers, bank details or other sensitive information.</p>

      <h2>What Saarthi stores</h2>
      <ul>
        <li>Your Welfare Passport: age, place, income, work and the other answers you give. Saarthi uses them to check scheme rules.</li>
        <li>The family members you add. Their income counts towards your household income.</li>
        <li>Documents you upload, your saved schemes, applications and feedback.</li>
      </ul>

      <h2>Demo personas</h2>
      <p>If you try a demo persona, everything stays in your browser. Clearing your browser data removes it.</p>

      <h2>Who can see it</h2>
      <ul>
        <li>You can see everything in your own account.</li>
        <li>Authorised officials can see documents and applications so that they can review them.</li>
        <li>Saarthi does not sell your data or show advertising.</li>
      </ul>

      <h2>The assistant</h2>
      <p>If the project has Google Gemini switched on, your question and the profile answers needed to reply are sent to Google. Otherwise the assistant answers from the scheme rules on your device.</p>

      <h2>Your choices</h2>
      <ul>
        <li>Change your answers at any time in your <Link to="/citizen/profile">Welfare Passport</Link>.</li>
        <li>Download your data from <Link to="/citizen/settings">Settings</Link>.</li>
        <li>To delete your account, ask the person who runs this copy of Saarthi. The app cannot do this for you yet.</li>
      </ul>
    </article>
  );
}
