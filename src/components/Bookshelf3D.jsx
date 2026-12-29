import React, { useEffect, useRef } from 'react';
import { init3DBookshelf } from '../utils/book3DEngine';
import { SPACE_BACKGROUNDS } from '../utils/spaceBackgrounds';

export default function Bookshelf3D({ books = [], onSelectBook, height = '460px' }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return undefined;
    const cleanup = init3DBookshelf(containerRef.current, books, onSelectBook);
    return cleanup;
  }, [books, onSelectBook]);

  return (
    <div style={{ marginBottom: '28px' }}>
      <div
        ref={containerRef}
        className="canvas-3d-wrapper"
        style={{
          height,
          backgroundImage: `linear-gradient(rgba(7, 7, 26, 0.68), rgba(7, 7, 26, 0.85)), url(${SPACE_BACKGROUNDS.showcase3d})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        }}
        aria-label="Interactive 3D bookshelf"
      />
      <p className="text-xs text-muted text-center mt-8">
        {books.length > 0
          ? 'Hover over any hardcover on the shelf and click it to inspect in 3D'
          : 'This 3D shelf is empty — add books in MongoDB to see them appear here'}
      </p>
    </div>
  );
}
