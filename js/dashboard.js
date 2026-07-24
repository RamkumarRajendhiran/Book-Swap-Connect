// ============================================================
// DASHBOARD.JS — Browse All Books (Supabase with Realtime Sync)
// ============================================================

let currentUser = null;
let allBooks    = [];
let searchTerm  = '';
let activeGenre = 'all';

// ── Boot ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  requireAuth(async user => {
    currentUser = user;
    await loadNavbarUser();
    initSearch();
    initGenreFilters();
    await loadAllBooks();
    initLogout();

    // Cross-tab real-time sync listener
    setupDataSync((event) => {
      if (!event.table || event.table === 'books' || event.table === 'swaps') {
        loadAllBooks();
      }
    });
  });
});

// ── Load all available books ───────────────────
async function loadAllBooks() {
  const countEl = document.getElementById('book-count');
  const grid    = document.getElementById('books-grid');
  
  if (!grid.hasChildNodes() || grid.querySelector('.empty-state')) {
    grid.innerHTML = '<div class="loading-overlay" style="grid-column:1/-1"><div class="spinner"></div></div>';
  }

  const [booksRes, userSwapsRes] = await Promise.all([
    _supabase.from('books').select('*').order('created_at', { ascending: false }),
    currentUser ? _supabase.from('swaps').select('book_id').eq('requester_id', currentUser.id).eq('status', 'pending') : { data: [] }
  ]);

  if (booksRes.error) { 
    console.error('Failed to load books from database:', booksRes.error);
    showToast(`Database error: ${booksRes.error.message || 'Check Supabase RLS policies'}`, 'error'); 
    return; 
  }

  const pendingBookIds = new Set((userSwapsRes.data || []).map(s => s.book_id));
  allBooks = (booksRes.data || []).map(b => ({
    ...b,
    hasPendingRequest: pendingBookIds.has(b.id)
  }));

  if (countEl) countEl.textContent = allBooks.length;
  renderBooks();
}

// ── Render (with search + genre filter) ──────────────────────
function renderBooks() {
  const grid = document.getElementById('books-grid');
  let filtered = allBooks;

  if (searchTerm) {
    const q = searchTerm.toLowerCase();
    filtered = filtered.filter(b =>
      (b.title || '').toLowerCase().includes(q) ||
      (b.author     || '').toLowerCase().includes(q) ||
      (b.owner_name || '').toLowerCase().includes(q)
    );
  }

  if (activeGenre !== 'all') {
    filtered = filtered.filter(b => (b.genre || '').toLowerCase() === activeGenre);
  }

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="empty-icon">🔍</div>
        <h3>No books found</h3>
        <p class="text-muted mt-8">Try a different search or genre.</p>
      </div>`;
    return;
  }

  grid.innerHTML = '';
  filtered.forEach(book => grid.appendChild(createBookCard(book)));
}

// ── Book Card ─────────────────────────────────────────────────
function createBookCard(book) {
  const card = document.createElement('div');
  card.className = 'book-card';

  const coverHtml = book.cover_url
    ? `<img src="${book.cover_url}" class="book-cover" alt="${escapeHtml(book.title)}" loading="lazy">`
    : `<div class="book-cover-placeholder">📖<span style="font-size:0.7rem">${escapeHtml(book.genre||'')}</span></div>`;

  const initial = (book.owner_name || 'A').charAt(0).toUpperCase();
  const isMine  = currentUser && book.owner_id === currentUser.id;

  let actionBtn;
  if (isMine) {
    actionBtn = `<div style="margin-top:12px;text-align:center"><span class="badge badge-accepted" style="font-size:0.75rem;padding:6px 12px;display:inline-block;width:100%">Your Listing</span></div>`;
  } else if (!book.available) {
    actionBtn = `<div style="margin-top:12px;text-align:center"><span class="badge badge-declined" style="font-size:0.75rem;padding:6px 12px;display:inline-block;width:100%">Currently Unavailable</span></div>`;
  } else if (book.hasPendingRequest) {
    actionBtn = `<div style="margin-top:12px;text-align:center"><span class="badge badge-pending" style="font-size:0.75rem;padding:6px 12px;display:inline-block;width:100%">📬 Request Pending</span></div>`;
  } else {
    actionBtn = `<button class="btn btn-primary btn-sm w-full" style="margin-top:12px"
        onclick="openSwapModal('${book.id}','${escapeHtml(book.title)}','${escapeHtml(book.owner_name||'')}','${book.owner_id}')">
        🔄 Request Swap
      </button>`;
  }

  card.innerHTML = `
    ${coverHtml}
    <div class="book-info">
      <div class="book-title">${escapeHtml(book.title)}</div>
      <div class="book-author">${escapeHtml(book.author || 'Unknown Author')}</div>
      <div class="book-owner">
        <div style="background:linear-gradient(135deg,var(--indigo),var(--purple));display:flex;align-items:center;justify-content:center;font-weight:700;font-size:0.6rem;color:#fff;border-radius:50%;width:20px;height:20px;flex-shrink:0">${initial}</div>
        <span>${escapeHtml(book.owner_name || 'Anonymous')}${isMine ? ' (You)' : ''}</span>
      </div>
      <span class="badge badge-pending" style="margin-top:6px;font-size:0.68rem">${escapeHtml(book.genre || 'General')}</span>
      ${actionBtn}
    </div>`;

  return card;
}

// ── Search ────────────────────────────────────────────────────
function initSearch() {
  const input = document.getElementById('search-input');
  if (!input) return;
  let debounce;
  input.addEventListener('input', () => {
    clearTimeout(debounce);
    debounce = setTimeout(() => { searchTerm = input.value.trim(); renderBooks(); }, 250);
  });
}

// ── Genre Filters ─────────────────────────────────────────────
function initGenreFilters() {
  document.querySelectorAll('[data-genre]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-genre]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeGenre = btn.dataset.genre;
      renderBooks();
    });
  });
}

// ── Swap Request Modal ────────────────────────────────────────
async function openSwapModal(bookId, bookTitle, ownerName, ownerId) {
  // Check existing pending request
  const { data: existing } = await _supabase
    .from('swaps')
    .select('id')
    .eq('requester_id', currentUser.id)
    .eq('book_id', bookId)
    .eq('status', 'pending');

  if (existing && existing.length > 0) {
    showToast('You already have a pending request for this book.', 'warning');
    return;
  }

  const modal = document.getElementById('swap-modal');
  document.getElementById('swap-book-title').textContent = bookTitle;
  document.getElementById('swap-owner-name').textContent = ownerName;
  modal.dataset.bookId    = bookId;
  modal.dataset.ownerId   = ownerId;
  modal.dataset.bookTitle = bookTitle;
  modal.classList.add('active');
}

function closeSwapModal() {
  document.getElementById('swap-modal').classList.remove('active');
}

async function confirmSwapRequest() {
  const modal     = document.getElementById('swap-modal');
  const bookId    = modal.dataset.bookId;
  const ownerId   = modal.dataset.ownerId;
  const bookTitle = modal.dataset.bookTitle;
  const btn       = document.getElementById('confirm-swap-btn');

  btn.disabled = true; btn.textContent = 'Sending…';

  // Get requester's display name
  const { data: profile } = await _supabase
    .from('profiles')
    .select('display_name')
    .eq('id', currentUser.id)
    .single();

  const { error } = await _supabase.from('swaps').insert({
    requester_id:   currentUser.id,
    requester_name: (profile && profile.display_name) || currentUser.email || 'Anonymous',
    book_id:        bookId,
    book_title:     bookTitle,
    owner_id:       ownerId,
    status:         'pending'
  });

  if (error) {
    showToast('Failed to send request.', 'error');
  } else {
    showToast('Swap request sent! 📬', 'success');
    closeSwapModal();
    await loadAllBooks();
  }

  btn.disabled = false; btn.textContent = 'Send Request';
}

// ── Logout ────────────────────────────────────────────────────
function initLogout() {
  document.querySelectorAll('#logout-btn, #mobile-logout-btn').forEach(btn => {
    btn.addEventListener('click', logoutUser);
  });
}
