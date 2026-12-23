import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function Modal({ title, onClose, children, maxWidth = 560 }) {
  const panel = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const opener = document.activeElement;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    if (!panel.current?.contains(document.activeElement)) panel.current?.focus();

    const onKeyDown = e => {
      if (e.key === 'Escape') close.current();
      if (e.key !== 'Tab') return;
      const items = panel.current?.querySelectorAll('a[href], button:not(:disabled), input, select, textarea');
      if (!items?.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && [first, panel.current].includes(document.activeElement)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = overflow;
      opener?.focus?.();
    };
  }, []);

  return (
    <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && onClose()}>
      <div ref={panel} className="card modal-panel" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} style={{ maxWidth, outline: 'none' }}>
        <h3 style={{ marginBottom: '1rem', paddingRight: '2rem' }}>{title}</h3>
        {children}
        <button type="button" className="modal-close" onClick={onClose} aria-label="Close"><X size={18} /></button>
      </div>
    </div>
  );
}
