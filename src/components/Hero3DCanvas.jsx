import React, { useEffect, useRef } from 'react';
import { initHeroScene } from '../utils/book3DEngine';

export default function Hero3DCanvas({ height = '240px' }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return undefined;
    const cleanup = initHeroScene(containerRef.current);
    return cleanup;
  }, []);

  return (
    <div
      ref={containerRef}
      className="canvas-3d-wrapper"
      style={{ marginTop: '24px', height }}
      aria-label="Interactive 3D book carousel"
    />
  );
}
