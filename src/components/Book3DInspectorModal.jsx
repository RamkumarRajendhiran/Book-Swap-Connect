import React, { useEffect, useRef } from 'react';
import { inspect3DBook } from '../utils/book3DEngine';
import { formatGenreLabel } from '../utils/helpers';
import { SPACE_BACKGROUNDS } from '../utils/spaceBackgrounds';

export default function Book3DInspectorModal({ book, onClose }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!book || !canvasRef.current) return undefined;
    const cleanup = inspect3DBook(canvasRef.current, book);
    return cleanup;
  }, [book]);

  if (!book) return null;

  return (
    <div className="modal-overlay active" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal" style={{ maxWidth: '540px', textAlign: 'center' }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>3D Book Inspector</h3>
          <button className="modal-close" onClick={onClose} aria-label="Close modal">
            ✕
          </button>
        </div>
        <div style={{ padding: '8px 0 16px' }}>
          <div
            ref={canvasRef}
            className="modal-3d-viewport"
            style={{
              backgroundImage: `linear-gradient(rgba(7, 7, 26, 0.66), rgba(15, 23, 42, 0.86)), url(${SPACE_BACKGROUNDS.showcase3d})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center'
            }}
          />
          <p className="modal-3d-hint" style={{ marginTop: '8px' }}>
            🔄 Drag mouse or touch to rotate 3D hardcover book 360°
          </p>
        </div>
        <div
          style={{
            textAlign: 'left',
            background: 'rgba(255,255,255,0.03)',
            padding: '16px',
            borderRadius: '12px',
            marginBottom: '16px',
            border: '1px solid var(--glass-border)'
          }}
        >
          <h4 style={{ fontSize: '1.1rem', color: 'var(--text-primary)', marginBottom: '4px' }}>
            {book.title || 'Untitled Book'}
          </h4>
          <p style={{ color: 'var(--indigo-light)', fontSize: '0.9rem', marginBottom: '10px' }}>
            By {book.author || 'Unknown Author'}
          </p>
          <div className="flex gap-8" style={{ flexWrap: 'wrap', marginBottom: book.description ? '10px' : 0 }}>
            <span className="badge badge-indigo">{formatGenreLabel(book.genre)}</span>
            {book.condition && <span className="badge badge-available">Condition: {book.condition}</span>}
          </div>
          {book.description && (
            <p className="text-sm text-muted" style={{ lineHeight: 1.5 }}>
              {book.description}
            </p>
          )}
        </div>
        <button className="btn btn-primary w-full" onClick={onClose}>
          Close 3D Inspector
        </button>
      </div>
    </div>
  );
}
