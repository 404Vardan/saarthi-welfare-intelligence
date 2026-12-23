import React from 'react';
import { AlertTriangle, FlaskConical } from 'lucide-react';

/** Says plainly that figures on screen are not real records. */
export function SampleDataNote({ children = 'Sample data for demonstration. These are not real records.' }) {
  return (
    <div className="sample-note" role="note">
      <FlaskConical size={15} aria-hidden="true" />
      <span>{children}</span>
    </div>
  );
}

export function ErrorNote({ message, onRetry }) {
  if (!message) return null;
  return (
    <div className="error-note" role="alert">
      <AlertTriangle size={16} aria-hidden="true" />
      <span>{message}</span>
      {onRetry && <button type="button" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export function EmptyState({ title, children, action }) {
  return (
    <div className="empty-state">
      <h3>{title}</h3>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}
