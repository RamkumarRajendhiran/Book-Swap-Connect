import React from 'react';

export default function SpaceBackdrop({ image, tint = 'rgba(7, 7, 26, 0.72)' }) {
  if (!image) return null;

  return (
    <div className="space-backdrop" aria-hidden="true">
      <div
        className="space-backdrop-img"
        style={{ backgroundImage: `url(${image})` }}
      />
      <div
        className="space-backdrop-scrim"
        style={{
          background: `radial-gradient(circle at 50% 15%, rgba(30, 27, 75, 0.42), ${tint} 65%, rgba(7, 7, 26, 0.92) 100%)`
        }}
      />
    </div>
  );
}
