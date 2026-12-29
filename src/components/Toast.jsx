import React from 'react';

export default function Toast({ toast }) {
  if (!toast || !toast.message) return null;
  const type = toast.type || 'info';
  return <div className={`toast toast-${type}`} role="status">{toast.message}</div>;
}
