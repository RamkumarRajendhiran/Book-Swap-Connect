import * as THREE from 'three';

const GENRE_PALETTES = {
  fiction:       { bg: '#3B82F6', spine: '#1D4ED8', text: '#FFFFFF', accent: '#60A5FA', icon: '📖' },
  scifi:         { bg: '#8B5CF6', spine: '#6D28D9', text: '#FFFFFF', accent: '#C084FC', icon: '🚀' },
  mystery:       { bg: '#1E293B', spine: '#0F172A', text: '#F8FAFC', accent: '#38BDF8', icon: '🔍' },
  'non-fiction': { bg: '#10B981', spine: '#047857', text: '#FFFFFF', accent: '#34D399', icon: '💡' },
  technology:    { bg: '#6366F1', spine: '#4338CA', text: '#FFFFFF', accent: '#818CF8', icon: '💻' },
  fantasy:       { bg: '#EC4899', spine: '#BE185D', text: '#FFFFFF', accent: '#F472B6', icon: '✨' },
  classic:       { bg: '#D97706', spine: '#B45309', text: '#FFFFFF', accent: '#FBBF24', icon: '🏛️' },
  history:       { bg: '#B45309', spine: '#78350F', text: '#FEF3C7', accent: '#FCD34D', icon: '📜' },
  other:         { bg: '#475569', spine: '#334155', text: '#FFFFFF', accent: '#94A3B8', icon: '📚' }
};

function getPalette(genre) {
  const key = String(genre || 'fiction').toLowerCase().trim();
  return GENRE_PALETTES[key] || GENRE_PALETTES.fiction;
}

function adjustColor(col, amt) {
  let usePound = false;
  let hex = col;
  if (hex[0] === '#') {
    hex = hex.slice(1);
    usePound = true;
  }
  const num = parseInt(hex, 16);
  const clamp = (v) => Math.max(0, Math.min(255, v));
  const r = clamp((num >> 16) + amt);
  const g = clamp(((num >> 8) & 0x00ff) + amt);
  const b = clamp((num & 0x0000ff) + amt);
  return (usePound ? '#' : '') + ((r << 16) | (g << 8) | b).toString(16).padStart(6, '0');
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
  const words = String(text || '').split(' ');
  let line = '';
  let currentY = y;
  let linesDrawn = 0;

  for (let n = 0; n < words.length; n++) {
    const testLine = `${line}${words[n]} `;
    if (ctx.measureText(testLine).width > maxWidth && n > 0) {
      ctx.fillText(line.trim(), x, currentY);
      linesDrawn += 1;
      if (linesDrawn >= maxLines) return;
      line = `${words[n]} `;
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line.trim()) {
    ctx.fillText(line.trim(), x, currentY);
  }
}

function truncateText(str, max) {
  if (!str) return '';
  return str.length > max ? `${str.substring(0, max - 3)}...` : str;
}

function createProceduralCoverTexture(title, author, genre, palette) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');

  const bg = palette.bg;
  const accent = palette.accent;
  const textCol = palette.text;

  const gradient = ctx.createLinearGradient(0, 0, 512, 768);
  gradient.addColorStop(0, bg);
  gradient.addColorStop(1, adjustColor(bg, -35));
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 512, 768);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(20, 20, 472, 728);
  ctx.strokeRect(28, 28, 456, 712);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.beginPath();
  if (ctx.roundRect) {
    ctx.roundRect(146, 58, 220, 38, 19);
  } else {
    ctx.rect(146, 58, 220, 38);
  }
  ctx.fill();

  ctx.font = 'bold 16px Inter, sans-serif';
  ctx.fillStyle = textCol;
  ctx.textAlign = 'center';
  ctx.fillText(String(genre || 'BOOK').toUpperCase(), 256, 83);

  ctx.font = '72px sans-serif';
  ctx.fillText(palette.icon, 256, 250);

  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(120, 298);
  ctx.lineTo(392, 298);
  ctx.stroke();

  ctx.font = 'bold 34px Inter, sans-serif';
  ctx.fillStyle = textCol;
  wrapText(ctx, title || 'Untitled Book', 256, 365, 410, 44);

  ctx.font = 'italic 20px Inter, sans-serif';
  ctx.fillStyle = accent;
  ctx.fillText(`By ${truncateText(author || 'Unknown Author', 30)}`, 256, 595);

  ctx.font = '14px Inter, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.fillText('BOOK SWAP CONNECT 3D', 256, 710);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function createSpineTexture(title, author, palette) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = palette.spine;
  ctx.fillRect(0, 0, 128, 768);

  ctx.fillStyle = palette.accent;
  ctx.fillRect(10, 30, 108, 4);
  ctx.fillRect(10, 40, 108, 2);
  ctx.fillRect(10, 726, 108, 4);

  ctx.save();
  ctx.translate(64, 384);
  ctx.rotate(Math.PI / 2);
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px Inter, sans-serif';
  ctx.fillStyle = palette.text;
  ctx.fillText(truncateText(title, 26), 0, -8);

  ctx.font = '14px Inter, sans-serif';
  ctx.fillStyle = palette.accent;
  ctx.fillText(truncateText(author || 'Unknown', 20), 0, 18);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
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
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

function create3DBookMesh(bookData, texturesToDispose) {
  const palette = getPalette(bookData.genre);
  const frontTexture = createProceduralCoverTexture(bookData.title, bookData.author, bookData.genre, palette);
  const spineTexture = createSpineTexture(bookData.title, bookData.author, palette);
  const pageTexture = createPagesTexture();

  texturesToDispose.push(frontTexture, spineTexture, pageTexture);

  const coverMaterial = new THREE.MeshStandardMaterial({ map: frontTexture, roughness: 0.3, metalness: 0.1 });
  const spineMaterial = new THREE.MeshStandardMaterial({ map: spineTexture, roughness: 0.3, metalness: 0.1 });
  const pageMaterial = new THREE.MeshStandardMaterial({ map: pageTexture, roughness: 0.9, metalness: 0.0 });
  const backMaterial = new THREE.MeshStandardMaterial({ color: palette.spine, roughness: 0.4, metalness: 0.1 });

  // Apply custom uploaded/linked cover image asynchronously if present
  if (bookData.coverUrl) {
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      bookData.coverUrl,
      (loadedTex) => {
        loadedTex.colorSpace = THREE.SRGBColorSpace;
        texturesToDispose.push(loadedTex);
        coverMaterial.map = loadedTex;
        coverMaterial.needsUpdate = true;
      },
      undefined,
      () => {
        // Keep procedural cover on image load error
      }
    );
  }

  const geometry = new THREE.BoxGeometry(1.6, 2.3, 0.35);
  const mesh = new THREE.Mesh(geometry, [
    pageMaterial,
    spineMaterial,
    pageMaterial,
    pageMaterial,
    coverMaterial,
    backMaterial
  ]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData = bookData;
  return mesh;
}

function disposeSceneResources(scene, renderer, texturesToDispose) {
  scene.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((m) => m.dispose());
    }
  });
  texturesToDispose.forEach((t) => t.dispose());
  renderer.dispose();
}

export function initHeroScene(container) {
  if (!container) return () => {};

  const width = container.clientWidth || 480;
  const height = container.clientHeight || 240;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0f172a, 0.05);

  const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
  camera.position.set(0, 0, 7.5);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0xffffff, 0.85));
  const dirLight = new THREE.DirectionalLight(0x818cf8, 1.3);
  dirLight.position.set(5, 8, 5);
  scene.add(dirLight);

  const sampleBooks = [
    { title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', genre: 'classic' },
    { title: 'Dune Chronicles', author: 'Frank Herbert', genre: 'scifi' },
    { title: 'Clean Code', author: 'Robert C. Martin', genre: 'technology' },
    { title: 'Atomic Habits', author: 'James Clear', genre: 'non-fiction' }
  ];

  const texturesToDispose = [];
  const bookGroup = new THREE.Group();
  scene.add(bookGroup);

  const radius = 2.55;
  sampleBooks.forEach((bData, i) => {
    const mesh = create3DBookMesh(bData, texturesToDispose);
    const angle = (i / sampleBooks.length) * Math.PI * 2;
    mesh.position.x = Math.cos(angle) * radius;
    mesh.position.z = Math.sin(angle) * radius;
    mesh.position.y = Math.sin(i * 1.5) * 0.35;
    mesh.rotation.y = -angle + Math.PI / 2;
    bookGroup.add(mesh);
  });

  const handleResize = () => {
    if (!container.clientWidth || !container.clientHeight) return;
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  };

  window.addEventListener('resize', handleResize);

  const clock = new THREE.Clock();
  let frameId = null;

  const animate = () => {
    frameId = requestAnimationFrame(animate);
    bookGroup.rotation.y = clock.getElapsedTime() * 0.24;
    renderer.render(scene, camera);
  };
  animate();

  return () => {
    if (frameId) cancelAnimationFrame(frameId);
    window.removeEventListener('resize', handleResize);
    disposeSceneResources(scene, renderer, texturesToDispose);
    container.innerHTML = '';
  };
}

export function init3DBookshelf(container, booksArray, onBookSelect) {
  if (!container) return () => {};

  const width = container.clientWidth || 800;
  const height = container.clientHeight || 480;

  const displayList =
    booksArray && booksArray.length > 0
      ? booksArray.slice(0, 12)
      : [
          { title: 'The Great Gatsby', author: 'F. Scott Fitzgerald', genre: 'classic' },
          { title: 'Dune', author: 'Frank Herbert', genre: 'scifi' },
          { title: 'Clean Code', author: 'Robert C. Martin', genre: 'technology' }
        ];

  const spacing = 1.45;
  const shelfWidth = Math.max(8, displayList.length * spacing + 2);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
  camera.position.set(0, 0.5, Math.max(6.5, displayList.length * 1.15));

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0xffffff, 0.9));
  const light1 = new THREE.DirectionalLight(0x6366f1, 1.3);
  light1.position.set(4, 6, 4);
  scene.add(light1);

  const shelfGeo = new THREE.BoxGeometry(shelfWidth, 0.2, 1.8);
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2, metalness: 0.5 });
  const shelf = new THREE.Mesh(shelfGeo, shelfMat);
  shelf.position.set(0, -1.3, 0);
  scene.add(shelf);

  const texturesToDispose = [];
  const bookMeshes = [];
  const startX = -((displayList.length - 1) * spacing) / 2;

  displayList.forEach((bData, i) => {
    const mesh = create3DBookMesh(bData, texturesToDispose);
    mesh.position.set(startX + i * spacing, -0.15, 0);
    mesh.rotation.y = 0.22;
    scene.add(mesh);
    bookMeshes.push(mesh);
  });

  const raycaster = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  let hoveredMesh = null;

  const onMouseMove = (event) => {
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(bookMeshes);

    if (intersects.length > 0) {
      const hit = intersects[0].object;
      if (hoveredMesh !== hit) {
        if (hoveredMesh) {
          hoveredMesh.position.z = 0;
          hoveredMesh.position.y = -0.15;
        }
        hoveredMesh = hit;
        container.style.cursor = 'pointer';
      }
      hit.position.z = 0.45;
      hit.position.y = 0.1;
    } else if (hoveredMesh) {
      hoveredMesh.position.z = 0;
      hoveredMesh.position.y = -0.15;
      hoveredMesh = null;
      container.style.cursor = 'default';
    }
  };

  const onClick = (event) => {
    const rect = renderer.domElement.getBoundingClientRect();
    mouse.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(bookMeshes);
    if (intersects.length > 0 && onBookSelect) {
      onBookSelect(intersects[0].object.userData);
    }
  };

  const handleResize = () => {
    if (!container.clientWidth || !container.clientHeight) return;
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  };

  renderer.domElement.addEventListener('mousemove', onMouseMove);
  renderer.domElement.addEventListener('click', onClick);
  window.addEventListener('resize', handleResize);

  let frameId = null;
  const animate = () => {
    frameId = requestAnimationFrame(animate);
    renderer.render(scene, camera);
  };
  animate();

  return () => {
    if (frameId) cancelAnimationFrame(frameId);
    renderer.domElement.removeEventListener('mousemove', onMouseMove);
    renderer.domElement.removeEventListener('click', onClick);
    window.removeEventListener('resize', handleResize);
    container.style.cursor = 'default';
    disposeSceneResources(scene, renderer, texturesToDispose);
    container.innerHTML = '';
  };
}

export function inspect3DBook(container, bookData) {
  if (!container || !bookData) return () => {};

  const width = container.clientWidth || 440;
  const height = container.clientHeight || 300;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
  camera.position.set(0, 0, 4.8);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  scene.add(new THREE.AmbientLight(0xffffff, 0.95));
  const light = new THREE.DirectionalLight(0x818cf8, 1.5);
  light.position.set(4, 5, 4);
  scene.add(light);

  const texturesToDispose = [];
  const bookMesh = create3DBookMesh(bookData, texturesToDispose);
  scene.add(bookMesh);

  let isDragging = false;
  let prevPos = { x: 0, y: 0 };

  const startDrag = (x, y) => {
    isDragging = true;
    prevPos = { x, y };
  };

  const moveDrag = (x, y) => {
    if (!isDragging) return;
    bookMesh.rotation.y += (x - prevPos.x) * 0.015;
    bookMesh.rotation.x += (y - prevPos.y) * 0.015;
    prevPos = { x, y };
  };

  const endDrag = () => {
    isDragging = false;
  };

  const onMouseDown = (e) => startDrag(e.clientX, e.clientY);
  const onMouseMove = (e) => moveDrag(e.clientX, e.clientY);
  const onTouchStart = (e) => {
    if (e.touches[0]) startDrag(e.touches[0].clientX, e.touches[0].clientY);
  };
  const onTouchMove = (e) => {
    if (e.touches[0]) moveDrag(e.touches[0].clientX, e.touches[0].clientY);
  };

  const handleResize = () => {
    if (!container.clientWidth || !container.clientHeight) return;
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  };

  renderer.domElement.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', endDrag);
  renderer.domElement.addEventListener('touchstart', onTouchStart, { passive: true });
  renderer.domElement.addEventListener('touchmove', onTouchMove, { passive: true });
  window.addEventListener('touchend', endDrag);
  window.addEventListener('resize', handleResize);

  let frameId = null;
  const animate = () => {
    frameId = requestAnimationFrame(animate);
    if (!isDragging) bookMesh.rotation.y += 0.005;
    renderer.render(scene, camera);
  };
  animate();

  return () => {
    if (frameId) cancelAnimationFrame(frameId);
    renderer.domElement.removeEventListener('mousedown', onMouseDown);
    window.removeEventListener('mousemove', onMouseMove);
    window.removeEventListener('mouseup', endDrag);
    renderer.domElement.removeEventListener('touchstart', onTouchStart);
    renderer.domElement.removeEventListener('touchmove', onTouchMove);
    window.removeEventListener('touchend', endDrag);
    window.removeEventListener('resize', handleResize);
    disposeSceneResources(scene, renderer, texturesToDispose);
    container.innerHTML = '';
  };
}
