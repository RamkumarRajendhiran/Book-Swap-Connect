/**
 * Book Swap Connect — 3D WebGL Engine
 * Powered by Three.js
 */

window.Book3DEngine = (function() {
  'use strict';

  const GENRE_PALETTES = {
    'Fiction':     { bg: '#3B82F6', spine: '#1D4ED8', text: '#FFFFFF', accent: '#60A5FA', icon: '📖' },
    'Sci-Fi':      { bg: '#8B5CF6', spine: '#6D28D9', text: '#FFFFFF', accent: '#C084FC', icon: '🚀' },
    'Mystery':     { bg: '#1E293B', spine: '#0F172A', text: '#F8FAFC', accent: '#38BDF8', icon: '🔍' },
    'Non-Fiction': { bg: '#10B981', spine: '#047857', text: '#FFFFFF', accent: '#34D399', icon: '💡' },
    'Technology':  { bg: '#6366F1', spine: '#4338CA', text: '#FFFFFF', accent: '#818CF8', icon: '💻' },
    'Fantasy':     { bg: '#EC4899', spine: '#BE185D', text: '#FFFFFF', accent: '#F472B6', icon: '✨' },
    'Classic':     { bg: '#D97706', spine: '#B45309', text: '#FFFFFF', accent: '#FBBF24', icon: '🏛️' }
  };

  function createBookTexture(title, author, genre, colorConfig) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 768;
    const ctx = canvas.getContext('2d');

    const bg = colorConfig.bg || '#4F46E5';
    const accent = colorConfig.accent || '#A5B4FC';
    const textCol = colorConfig.text || '#FFFFFF';

    const gradient = ctx.createLinearGradient(0, 0, 512, 768);
    gradient.addColorStop(0, bg);
    gradient.addColorStop(1, adjustColor(bg, -30));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 512, 768);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.strokeRect(20, 20, 472, 728);
    ctx.strokeRect(28, 28, 456, 712);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
    ctx.beginPath();
    ctx.roundRect(156, 60, 200, 36, 18);
    ctx.fill();
    ctx.font = 'bold 16px Inter, sans-serif';
    ctx.fillStyle = textCol;
    ctx.textAlign = 'center';
    ctx.fillText((genre || 'BOOK').toUpperCase(), 256, 84);

    ctx.font = '72px sans-serif';
    ctx.fillText(colorConfig.icon || '📚', 256, 260);

    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(120, 310);
    ctx.lineTo(392, 310);
    ctx.stroke();

    ctx.font = 'bold 34px Inter, sans-serif';
    ctx.fillStyle = textCol;
    ctx.textAlign = 'center';
    wrapText(ctx, title || 'Untitled Book', 256, 380, 420, 44);

    ctx.font = 'italic 20px Inter, sans-serif';
    ctx.fillStyle = accent;
    ctx.fillText('By ' + (author || 'Unknown Author'), 256, 580);

    ctx.font = '14px Inter, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.fillText('BOOK SWAP CONNECT 3D', 256, 710);

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }

  function createSpineTexture(title, author, colorConfig) {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 768;
    const ctx = canvas.getContext('2d');

    const spineBg = colorConfig.spine || '#3730A3';
    ctx.fillStyle = spineBg;
    ctx.fillRect(0, 0, 128, 768);

    ctx.fillStyle = colorConfig.accent || '#A5B4FC';
    ctx.fillRect(10, 30, 108, 4);
    ctx.fillRect(10, 40, 108, 2);
    ctx.fillRect(10, 726, 108, 4);

    ctx.save();
    ctx.translate(64, 384);
    ctx.rotate(Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px Inter, sans-serif';
    ctx.fillStyle = colorConfig.text || '#FFFFFF';
    ctx.fillText(truncateText(title, 26), 0, -8);

    ctx.font = '14px Inter, sans-serif';
    ctx.fillStyle = colorConfig.accent || '#CCCCCC';
    ctx.fillText(truncateText(author, 20), 0, 18);
    ctx.restore();

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }

  function createPagesTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#F8F6F0';
    ctx.fillRect(0, 0, 256, 256);

    ctx.fillStyle = '#E5E0D4';
    for (let y = 0; y < 256; y += 4) {
      ctx.fillRect(0, y, 256, 1);
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.needsUpdate = true;
    return texture;
  }

  function adjustColor(col, amt) {
    let usePound = false;
    if (col[0] === '#') { col = col.slice(1); usePound = true; }
    let num = parseInt(col, 16);
    let r = (num >> 16) + amt;
    if (r > 255) r = 255; else if (r < 0) r = 0;
    let b = ((num >> 8) & 0x00FF) + amt;
    if (b > 255) b = 255; else if (b < 0) b = 0;
    let g = (num & 0x0000FF) + amt;
    if (g > 255) g = 255; else if (g < 0) g = 0;
    return (usePound ? '#' : '') + (g | (b << 8) | (r << 16)).toString(16).padStart(6, '0');
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let currentY = y;
    for (let n = 0; n < words.length; n++) {
      let testLine = line + words[n] + ' ';
      let metrics = ctx.measureText(testLine);
      let testWidth = metrics.width;
      if (testWidth > maxWidth && n > 0) {
        ctx.fillText(line, x, currentY);
        line = words[n] + ' ';
        currentY += lineHeight;
      } else {
        line = testLine;
      }
    }
    ctx.fillText(line, x, currentY);
  }

  function truncateText(str, max) {
    if (!str) return '';
    return str.length > max ? str.substring(0, max - 3) + '...' : str;
  }

  function create3DBookMesh(bookData) {
    const width = 1.6;
    const height = 2.3;
    const thickness = 0.35;

    const genre = bookData.genre || 'Fiction';
    const palette = GENRE_PALETTES[genre] || GENRE_PALETTES['Fiction'];

    const frontTexture = createBookTexture(bookData.title, bookData.author, genre, palette);
    const spineTexture = createSpineTexture(bookData.title, bookData.author, palette);
    const pageTexture = createPagesTexture();

    const coverMaterial = new THREE.MeshStandardMaterial({ map: frontTexture, roughness: 0.3, metalness: 0.1 });
    const spineMaterial = new THREE.MeshStandardMaterial({ map: spineTexture, roughness: 0.3, metalness: 0.1 });
    const pageMaterial  = new THREE.MeshStandardMaterial({ map: pageTexture, roughness: 0.9, metalness: 0.0 });
    const backMaterial  = new THREE.MeshStandardMaterial({ color: palette.spine, roughness: 0.4, metalness: 0.1 });

    const materials = [pageMaterial, spineMaterial, pageMaterial, pageMaterial, coverMaterial, backMaterial];
    const geometry = new THREE.BoxGeometry(width, height, thickness);
    const mesh = new THREE.Mesh(geometry, materials);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = bookData;

    return mesh;
  }

  function initHeroScene(containerId) {
    const container = document.getElementById(containerId);
    if (!container || typeof THREE === 'undefined') return;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0f172a, 0.05);

    const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 1000);
    camera.position.set(0, 0, 7.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0x818cf8, 1.2);
    dirLight.position.set(5, 8, 5);
    scene.add(dirLight);

    const sampleBooks = [
      { title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', genre: 'Classic' },
      { title: 'Dune Chronicles', author: 'Frank Herbert', genre: 'Sci-Fi' },
      { title: 'Clean Code', author: 'Robert C. Martin', genre: 'Technology' },
      { title: 'Atomic Habits', author: 'James Clear', genre: 'Non-Fiction' }
    ];

    const bookGroup = new THREE.Group();
    scene.add(bookGroup);

    const radius = 2.6;
    sampleBooks.forEach((bData, i) => {
      const mesh = create3DBookMesh(bData);
      const angle = (i / sampleBooks.length) * Math.PI * 2;
      mesh.position.x = Math.cos(angle) * radius;
      mesh.position.z = Math.sin(angle) * radius;
      mesh.position.y = Math.sin(i * 1.5) * 0.4;
      mesh.rotation.y = -angle + Math.PI / 2;
      bookGroup.add(mesh);
    });

    let clock = new THREE.Clock();
    function animate() {
      requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();
      bookGroup.rotation.y = elapsedTime * 0.2;
      renderer.render(scene, camera);
    }
    animate();
  }

  function init3DBookshelf(containerId, booksArray, onBookSelect) {
    const container = document.getElementById(containerId);
    if (!container || typeof THREE === 'undefined') return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 100);
    camera.position.set(0, 0.5, 6.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambient);

    const light1 = new THREE.DirectionalLight(0x6366f1, 1.2);
    light1.position.set(4, 6, 4);
    scene.add(light1);

    const shelfGeo = new THREE.BoxGeometry(10, 0.2, 1.8);
    const shelfMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2, metalness: 0.5 });
    const shelf = new THREE.Mesh(shelfGeo, shelfMat);
    shelf.position.set(0, -1.3, 0);
    scene.add(shelf);

    const bookMeshes = [];
    const displayList = (booksArray && booksArray.length > 0) ? booksArray : [
      { title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', genre: 'Classic' },
      { title: 'Dune', author: 'Frank Herbert', genre: 'Sci-Fi' },
      { title: 'Clean Code', author: 'Robert C. Martin', genre: 'Technology' }
    ];

    const startX = -((displayList.length - 1) * 1.3) / 2;

    displayList.forEach((bData, i) => {
      const mesh = create3DBookMesh(bData);
      mesh.position.set(startX + i * 1.3, -0.15, 0);
      mesh.rotation.y = 0.2;
      scene.add(mesh);
      bookMeshes.push(mesh);
    });

    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let hoveredMesh = null;

    function onMouseMove(event) {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(bookMeshes);

      if (intersects.length > 0) {
        const hit = intersects[0].object;
        if (hoveredMesh !== hit) {
          if (hoveredMesh) { hoveredMesh.position.z = 0; hoveredMesh.position.y = -0.15; }
          hoveredMesh = hit;
          container.style.cursor = 'pointer';
        }
        hit.position.z = 0.4;
        hit.position.y = 0.1;
      } else {
        if (hoveredMesh) {
          hoveredMesh.position.z = 0;
          hoveredMesh.position.y = -0.15;
          hoveredMesh = null;
          container.style.cursor = 'default';
        }
      }
    }

    function onClick() {
      if (hoveredMesh && onBookSelect) {
        onBookSelect(hoveredMesh.userData);
      }
    }

    renderer.domElement.addEventListener('mousemove', onMouseMove);
    renderer.domElement.addEventListener('click', onClick);

    function animate() {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    }
    animate();
  }

  function inspect3DBook(containerId, bookData) {
    const container = document.getElementById(containerId);
    if (!container || typeof THREE === 'undefined') return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, container.clientWidth / container.clientHeight, 0.1, 100);
    camera.position.set(0, 0, 4.8);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0xffffff, 0.9);
    scene.add(ambient);

    const light = new THREE.DirectionalLight(0x818cf8, 1.5);
    light.position.set(4, 5, 4);
    scene.add(light);

    const bookMesh = create3DBookMesh(bookData);
    scene.add(bookMesh);

    let isDragging = false;
    let previousMousePosition = { x: 0, y: 0 };

    renderer.domElement.addEventListener('mousedown', (e) => {
      isDragging = true;
      previousMousePosition = { x: e.clientX, y: e.clientY };
    });

    renderer.domElement.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      const deltaMove = { x: e.clientX - previousMousePosition.x, y: e.clientY - previousMousePosition.y };
      bookMesh.rotation.y += deltaMove.x * 0.015;
      bookMesh.rotation.x += deltaMove.y * 0.015;
      previousMousePosition = { x: e.clientX, y: e.clientY };
    });

    window.addEventListener('mouseup', () => { isDragging = false; });

    function animate() {
      requestAnimationFrame(animate);
      if (!isDragging) bookMesh.rotation.y += 0.005;
      renderer.render(scene, camera);
    }
    animate();
  }

  return {
    create3DBookMesh: create3DBookMesh,
    initHeroScene: initHeroScene,
    init3DBookshelf: init3DBookshelf,
    inspect3DBook: inspect3DBook
  };

})();
