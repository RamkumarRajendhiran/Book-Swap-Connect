import React, { useEffect, useRef } from 'react';

export default function Bookshelf3D({ books = [], onSelectBook, height = '480px' }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (containerRef.current && window.Book3DEngine) {
      const formatted = books.map(b => ({
        id: b._id || b.id,
        title: b.title,
        author: b.author || 'Unknown',
        genre: b.genre ? b.genre.charAt(0).toUpperCase() + b.genre.slice(1) : 'Fiction',
        owner: b.owner
      }));

      window.Book3DEngine.init3DBookshelf(containerRef.current.id, formatted, (selected) => {
        if (onSelectBook) onSelectBook(selected);
      });
    }
  }, [books]);

  return (
    <div
      id="react-bookshelf-3d-canvas"
      ref={containerRef}
      className="canvas-3d-wrapper"
      style={{ height, marginBottom: '28px' }}
    />
  );
}
