import React, { useEffect, useRef } from 'react';

export default function Book3DInspectorModal({ book, onClose }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (book && canvasRef.current && window.Book3DEngine) {
      window.Book3DEngine.inspect3DBook(canvasRef.current.id, book);
    }
  }, [book]);

  if (!book) return null;

  return (
    <div className="modal-overlay active" role="dialog" aria-modal="true">
      <div className="modal" style={{ maxWidth: '540px', textAlign: 'center' }}>
        <div className="modal-header">
          <h3>3D Book Inspector</h3>
          <button className="modal-close" onClick={onClose} aria-label="Close modal">✕</button>
        </div>
        <div style={{ padding: '16px 0' }}>
          <div id="react-inspect-3d-canvas" ref={canvasRef} className="modal-3d-viewport" />
          <p className="modal-3d-hint" style={{ marginTop: '8px' }}>🔄 Drag mouse or touch to rotate 3D hardcover book 360°</p>
        </div>
        <div style={{ textAlign: 'left', background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: '12px', marginBottom: '16px' }}>
          <h4 style={{ fontSize: '1.1rem', color: 'var(--text-primary)', marginBottom: '4px' }}>{book.title || 'Untitled Book'}</h4>
          <p style={{ color: 'var(--indigo-light)', fontSize: '0.9rem', marginBottom: '8px' }}>By {book.author || 'Unknown Author'}</p>
          <span className="badge" style={{ background: 'var(--indigo)', color: '#fff' }}>{book.genre || 'General'}</span>
        </div>
        <button className="btn btn-primary w-full" onClick={onClose}>Close 3D Inspector</button>
      </div>
    </div>
  );
}
