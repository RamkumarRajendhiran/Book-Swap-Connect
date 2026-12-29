export function formatGenreLabel(genre) {
  if (!genre) return 'General';
  if (genre.toLowerCase() === 'scifi') return 'Sci-Fi';
  if (genre.toLowerCase() === 'non-fiction') return 'Non-Fiction';
  return genre.charAt(0).toUpperCase() + genre.slice(1);
}

export function timeAgo(dateValue) {
  if (!dateValue) return '';
  const diff = (Date.now() - new Date(dateValue).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export function compressImageToDataUrl(file, maxWidth = 600, quality = 0.82) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image format'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}

export function getApproxCityLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&zoom=10`,
            { headers: { 'Accept-Language': 'en' } }
          );
          const data = await res.json();
          const a = data.address || {};
          const city = a.city || a.town || a.village || a.county || 'Local Area';
          const state = a.state ? `, ${a.state}` : '';
          const country = a.country_code ? ` (${a.country_code.toUpperCase()})` : '';
          resolve(`${city}${state}${country}`);
        } catch {
          resolve(`~${latitude.toFixed(1)}°N, ${longitude.toFixed(1)}°E`);
        }
      },
      (err) => reject(new Error(err.message || 'Location access denied')),
      { timeout: 10000, maximumAge: 300000 }
    );
  });
}
