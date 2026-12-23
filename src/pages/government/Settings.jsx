import React, { useState } from 'react';
import { GAP_LEVELS, readGovSettings, saveGovSettings } from '../../utils/govSettings';

export default function GovSettings() {
  const [gapAlert, setGapAlert] = useState(() => readGovSettings().gapAlert);
  const [message, setMessage] = useState('');

  const change = e => {
    const value = Number(e.target.value);
    setGapAlert(value);
    setMessage(saveGovSettings({ gapAlert: value }) ? 'Saved in this browser.' : 'This browser blocked saving, so the setting will not be kept.');
  };

  return (
    <div>
      <h1 className="gov-page-title">Settings</h1>
      <p className="gov-page-subtitle">These choices apply to this browser only.</p>
      <section className="gov-card" style={{ maxWidth: '560px' }}>
        <label htmlFor="gap-alert" style={{ display: 'block', marginBottom: '8px' }}>Highlight districts when the delivery gap is above</label>
        <select id="gap-alert" className="ops-select" value={gapAlert} onChange={change} style={{ width: '160px' }}>
          {GAP_LEVELS.map(n => <option key={n} value={n}>{n}%</option>)}
        </select>
        <p role="status" className="gov-muted" style={{ marginTop: '10px', minHeight: '1.4em' }}>{message}</p>
      </section>
    </div>
  );
}
