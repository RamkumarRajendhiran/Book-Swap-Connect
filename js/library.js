// ============================================================
// LIBRARY.JS — Personal Book Collection (Supabase with Realtime Sync)
// ============================================================

let currentUser      = null;
let uploadedImageFile = null;

// ── Boot ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  requireAuth(async user => {
    currentUser = user;
    await loadNavbarUser();
    await loadMyBooks();
    initAddBookModal();
    initLogout();

    // Cross-tab real-time sync listener
    setupDataSync((event) => {
      if (!event.table || event.table === 'books' || event.table === 'swaps') {
        loadMyBooks();
      }
    });
  });
});

// ── Load My Books ─────────────────────────────────────────────
async function loadMyBooks() {
  const grid    = document.getElementById('my-books-grid');
  const counter = document.getElementById('book-count');

  if (!grid.hasChildNodes() || grid.querySelector('.empty-state')) {
    grid.innerHTML = '<div class="loading-overlay" style="grid-column:1/-1"><div class="spinner"></div></div>';
  }

  const { data: books, error } = await _supabase
    .from('books')
    .select('*')
    .eq('owner_id', currentUser.id)
    .order('created_at', { ascending: false });

  if (error) { showToast('Failed to load library.', 'error'); return; }

  const bookList = books || [];
  if (counter) counter.textContent = bookList.length;

  if (bookList.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="empty-icon">📚</div>
        <h3>Your library is empty</h3>
        <p class="text-muted mt-8">Add your first book to start swapping!</p>
        <button class="btn btn-primary mt-16" onclick="openAddBookModal()">+ Add Book</button>
      </div>`;
    return;
  }

  grid.innerHTML = '';
  bookList.forEach(book => grid.appendChild(createMyBookCard(book)));
}

// ── Book Card (owner view) ────────────────────────────────────
function createMyBookCard(book) {
  const card = document.createElement('div');
  card.className = 'book-card';
  card.dataset.id = book.id;

  const coverHtml = book.cover_url
    ? `<img src="${book.cover_url}" class="book-cover" alt="${escapeHtml(book.title)}" loading="lazy">`
    : `<div class="book-cover-placeholder">📖<span style="font-size:0.75rem;color:var(--text-muted)">${escapeHtml(book.genre || 'Book')}</span></div>`;

  const availableClass = book.available ? 'badge-available' : 'badge-declined';
  const availableLabel = book.available ? 'Available' : 'Unavailable';

  card.innerHTML = `
    ${coverHtml}
    <div class="book-info">
      <span class="badge ${availableClass}" style="margin-bottom:4px">${availableLabel}</span>
      <div class="book-title">${escapeHtml(book.title)}</div>
      <div class="book-author">${escapeHtml(book.author || '')}</div>
      <span class="badge badge-pending" style="margin-top:4px;font-size:0.68rem">${escapeHtml(book.genre || 'General')}</span>
      <div class="flex gap-8 mt-16">
        <button class="btn btn-ghost btn-sm w-full"
          onclick="toggleAvailability('${book.id}', ${book.available})">
          ${book.available ? '🔒 Unavailable' : '✓ Available'}
        </button>
        <button class="btn btn-danger btn-sm"
          onclick="deleteBook('${book.id}', '${escapeHtml(book.cover_url || '')}')">🗑</button>
      </div>
    </div>`;

  return card;
}

// ── Toggle Availability ───────────────────────────────────────
async function toggleAvailability(bookId, current) {
  const { error } = await _supabase
    .from('books')
    .update({ available: !current })
    .eq('id', bookId)
    .eq('owner_id', currentUser.id);

  if (error) { showToast('Failed to update.', 'error'); return; }
  showToast(current ? 'Marked as unavailable.' : 'Marked as available! ✓', 'success');
  await loadMyBooks();
}

// ── Delete Book ───────────────────────────────────────────────
async function deleteBook(bookId, coverUrl) {
  if (!confirm('Delete this book from your library?')) return;

  const { error } = await _supabase
    .from('books')
    .delete()
    .eq('id', bookId)
    .eq('owner_id', currentUser.id);

  if (error) { showToast('Failed to delete.', 'error'); return; }

  // Delete cover from Storage if exists
  if (coverUrl && coverUrl.includes('supabase')) {
    const path = coverUrl.split('/storage/v1/object/public/covers/')[1];
    if (path) await _supabase.storage.from('covers').remove([path]);
  }

  showToast('Book removed.', 'success');
  await loadMyBooks();
}

// ── Add Book Modal ────────────────────────────────────────────
function openAddBookModal() {
  uploadedImageFile = null;
  const modal = document.getElementById('add-book-modal');
  document.getElementById('add-book-form').reset();
  const preview = document.getElementById('upload-preview');
  if (preview) preview.classList.remove('show');
  modal.classList.add('active');
}

function closeAddBookModal() {
  document.getElementById('add-book-modal').classList.remove('active');
}

function initAddBookModal() {
  const form      = document.getElementById('add-book-form');
  const fileInput = document.getElementById('cover-upload');
  const preview   = document.getElementById('upload-preview');
  const zone      = document.getElementById('upload-zone');

  if (fileInput) {
    fileInput.addEventListener('change', () => {
      const file = fileInput.files[0];
      if (!file) return;
      uploadedImageFile = file;
      const reader = new FileReader();
      reader.onload = e => { preview.src = e.target.result; preview.classList.add('show'); };
      reader.readAsDataURL(file);
    });
  }

  if (zone) {
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('dragover'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('dragover'));
    zone.addEventListener('drop', e => {
      e.preventDefault();
      zone.classList.remove('dragover');
      const file = e.dataTransfer.files[0];
      if (file && file.type.startsWith('image/')) {
        uploadedImageFile = file;
        const reader = new FileReader();
        reader.onload = ev => { preview.src = ev.target.result; preview.classList.add('show'); };
        reader.readAsDataURL(file);
      }
    });
  }

  const modal = document.getElementById('add-book-modal');
  if (modal) {
    modal.addEventListener('click', e => {
      if (e.target === modal) closeAddBookModal();
    });
  }

  if (form) form.addEventListener('submit', handleAddBook);
}

async function handleAddBook(e) {
  e.preventDefault();
  const btn = e.target.querySelector('[type="submit"]');
  btn.disabled = true; btn.textContent = 'Saving…';

  const title  = document.getElementById('book-title').value.trim();
  const author = document.getElementById('book-author').value.trim();
  const genre  = document.getElementById('book-genre').value;

  try {
    let coverUrl = '';

    // Upload cover image to Supabase Storage (with fallback if bucket is unconfigured)
    if (uploadedImageFile) {
      try {
        const ext  = uploadedImageFile.name.split('.').pop();
        const path = `${currentUser.id}/${Date.now()}.${ext}`;

        const { error: uploadError } = await _supabase.storage
          .from('covers')
          .upload(path, uploadedImageFile, { upsert: false });

        if (!uploadError) {
          const { data: { publicUrl } } = _supabase.storage
            .from('covers')
            .getPublicUrl(path);
          coverUrl = publicUrl;
        } else {
          console.warn('Storage bucket upload failed, using image data URL fallback:', uploadError);
          const preview = document.getElementById('upload-preview');
          coverUrl = (preview && preview.src) || '';
        }
      } catch (storageErr) {
        console.warn('Storage exception, using preview fallback:', storageErr);
        const preview = document.getElementById('upload-preview');
        coverUrl = (preview && preview.src) || '';
      }
    }

    // Fetch owner display name from profile
    const { data: profile } = await _supabase
      .from('profiles')
      .select('display_name')
      .eq('id', currentUser.id)
      .single();

    const { error: insertError } = await _supabase.from('books').insert({
      owner_id:   currentUser.id,
      owner_name: (profile && profile.display_name) || currentUser.email || 'Anonymous',
      title,
      author,
      genre,
      cover_url:  coverUrl,
      available:  true
    });

    if (insertError) throw insertError;

    showToast(`"${title}" added! 📚`, 'success');
    closeAddBookModal();
    await loadMyBooks();
  } catch (err) {
    console.error(err);
    showToast('Failed to add book. Try again.', 'error');
  } finally {
    btn.disabled = false; btn.textContent = 'Add to Library 📚';
  }
}

// ── Logout ────────────────────────────────────────────────────
function initLogout() {
  document.querySelectorAll('#logout-btn, #mobile-logout-btn').forEach(btn => {
    btn.addEventListener('click', logoutUser);
  });
}
