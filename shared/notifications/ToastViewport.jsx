import React, { useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { dismissToast, getToasts, subscribeToToasts } from './toast.js';
import './toast.css';

const empty = [];
const icons = { success: '✓', error: '!', info: 'i' };

export default function ToastViewport() {
  const items = useSyncExternalStore(subscribeToToasts, getToasts, () => empty);
  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="site-toast-list">
      {items.map(({ id, type, message }) => (
        <div key={id} className={`site-toast site-toast-${type}`} data-state={type}>
          <span className="site-toast-icon" aria-hidden="true">{icons[type]}</span>
          <p className="site-toast-message" role={type === 'error' ? 'alert' : 'status'}>{message}</p>
          <button type="button" aria-label="Đóng thông báo" onClick={() => dismissToast(id)}>×</button>
        </div>
      ))}
    </div>,
    document.body,
  );
}
