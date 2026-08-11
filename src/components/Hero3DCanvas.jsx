import React, { useEffect, useRef } from 'react';

export default function Hero3DCanvas({ height = '260px' }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (containerRef.current && window.Book3DEngine) {
      window.Book3DEngine.initHeroScene(containerRef.current.id);
    }
  }, []);

  return (
    <div
      id="react-hero-3d-canvas"
      ref={containerRef}
      className="canvas-3d-wrapper"
      style={{ marginTop: '24px', height }}
    />
  );
}
