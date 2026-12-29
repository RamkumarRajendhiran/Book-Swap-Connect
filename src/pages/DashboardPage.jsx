import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api/client';
import { formatGenreLabel, getApproxCityLocation } from '../utils/helpers';
import Bookshelf3D from '../components/Bookshelf3D';
import Book3DInspectorModal from '../components/Book3DInspectorModal';
import SpaceBackdrop from '../components/SpaceBackdrop';
import Toast from '../components/Toast';
import { SPACE_BACKGROUNDS } from '../utils/spaceBackgrounds';

const GENRES = ['all', 'fiction', 'non-fiction', 'scifi', 'technology', 'mystery', 'fantasy', 'classic', 'history'];

export default function DashboardPage() {
  const { user, refreshSwapCount } = useAuth();
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  const [search, setSearch] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('all');
  const [onlyAvailable, setOnlyAvailable] = useState(true);

  const [selectedBookForSwap, setSelectedBookForSwap] = useState(null);
  const [swapMessage, setSwapMessage] = useState('');
  const [swapLocation, setSwapLocation] = useState('');
  const [detectingLoc, setDetectingLoc] = useState(false);

  const [inspectBook, setInspectBook] = useState(null);
  const [swapSending, setSwapSending] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  };

  const fetchBooks = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ genre: selectedGenre });
      if (search.trim()) params.set('search', search.trim());
      if (onlyAvailable) params.set('available', 'true');
      const data = await apiRequest(`/api/books?${params.toString()}`);
      setBooks(data);
    } catch (err) {
      showToast(err.message || 'Failed to load books', 'error');
    } finally {
      setLoading(false);
    }
  }, [selectedGenre, search, onlyAvailable]);

  useEffect(() => {
    const timer = setTimeout(fetchBooks, 200);
    return () => clearTimeout(timer);
  }, [fetchBooks]);

  const openSwapModal = (book) => {
    setSelectedBookForSwap(book);
    setSwapMessage('');
    setSwapLocation(user?.location && user.location !== 'Not specified' ? user.location : '');
  };

  const handleDetectLocation = async () => {
    setDetectingLoc(true);
    try {
      const city = await getApproxCityLocation();
      setSwapLocation(city);
    } catch (err) {
      showToast(err.message || 'Could not detect location', 'error');
    } finally {
      setDetectingLoc(false);
    }
  };

  const handleRequestSwap = async (e) => {
    e.preventDefault();
    if (!selectedBookForSwap) return;
    setSwapSending(true);
    try {
      await apiRequest('/api/swaps', {
        method: 'POST',
        body: JSON.stringify({
          bookId: selectedBookForSwap._id || selectedBookForSwap.id,
          message: swapMessage,
          requesterLocation: swapLocation
        })
      });
      showToast('Swap request sent! 📬', 'success');
      setSelectedBookForSwap(null);
      refreshSwapCount();
    } catch (err) {
      showToast(err.message || 'Failed to send swap request', 'error');
    } finally {
      setSwapSending(false);
    }
  };

  return (
    <main className="page-container">
      <SpaceBackdrop image={SPACE_BACKGROUNDS.dashboard} tint="rgba(7, 10, 28, 0.76)" />
      <Toast toast={toast} />

      <div className="page-header flex justify-between items-center" style={{ flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 className="page-title">Discover Books</h1>
          <p className="text-muted text-sm">
            <span>{books.length}</span> {books.length === 1 ? 'book' : 'books'} listed in the community
          </p>
        </div>
        <div className="flex gap-12 items-center" style={{ flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`tab-btn ${onlyAvailable ? 'active' : ''}`}
            onClick={() => setOnlyAvailable((prev) => !prev)}
          >
            {onlyAvailable ? '✓ Available Only' : 'Show All Books'}
          </button>
          <div className="view-toggle-bar">
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => setViewMode('grid')}
            >
              📱 2D Grid
            </button>
            <button
              type="button"
              className={`view-toggle-btn ${viewMode === '3d' ? 'active' : ''}`}
              onClick={() => setViewMode('3d')}
            >
              🧊 3D Bookshelf
            </button>
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: '20px', marginBottom: '28px' }}>
        <div className="flex gap-16 items-center" style={{ flexWrap: 'wrap' }}>
          <div className="search-container" style={{ flex: 1, minWidth: '220px' }}>
            <span className="search-icon">🔍</span>
            <input
              type="text"
              className="form-input search-input"
              placeholder="Search by title, author, or genre…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-8" style={{ flexWrap: 'wrap' }}>
            {GENRES.map((genre) => (
              <button
                type="button"
                key={genre}
                className={`tab-btn ${selectedGenre === genre ? 'active' : ''}`}
                onClick={() => setSelectedGenre(genre)}
              >
                {genre === 'all' ? 'All' : formatGenreLabel(genre)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {viewMode === '3d' && <Bookshelf3D books={books} onSelectBook={(b) => setInspectBook(b)} />}

      {viewMode === 'grid' && (
        <div className="books-grid">
          {loading ? (
            <div className="loading-overlay" style={{ gridColumn: '1/-1' }}>
              <div className="spinner" />
            </div>
          ) : books.length === 0 ? (
            <div className="empty-state" style={{ gridColumn: '1/-1' }}>
              <div className="empty-icon">📖</div>
              <h3>No books found</h3>
              <p className="text-muted mt-8">Try adjusting your search or genre filter</p>
            </div>
          ) : (
            books.map((book) => {
              const ownerId = book.owner?._id || book.owner?.id || book.owner;
              const isOwner = user && String(ownerId) === String(user.id || user._id);
              const ownerName = book.owner?.name || 'Community Member';

              return (
                <div key={book._id || book.id} className="book-card">
                  <div className="book-cover-box" onClick={() => setInspectBook(book)}>
                    {book.coverUrl ? (
                      <img src={book.coverUrl} alt={book.title} className="book-cover-img" />
                    ) : (
                      <>
                        <span style={{ fontSize: '3rem' }}>📖</span>
                        <span className="text-xs text-muted mt-8">Click for 3D View</span>
                      </>
                    )}
                    <span className="book-cover-3d-badge">🧊 3D</span>
                  </div>

                  <div className="book-info">
                    <div className="flex justify-between items-center gap-8" style={{ marginBottom: '6px' }}>
                      <span className={`badge ${book.available ? 'badge-available' : 'badge-declined'}`}>
                        {book.available ? 'Available' : 'Reserved'}
                      </span>
                      {book.condition && <span className="text-xs text-muted">{book.condition}</span>}
                    </div>

                    <div className="book-title">{book.title}</div>
                    <div className="book-author">{book.author}</div>

                    {book.description && <p className="book-desc">{book.description}</p>}

                    <div className="flex justify-between items-center mt-8" style={{ marginTop: 'auto', paddingTop: '10px' }}>
                      <span className="badge badge-indigo">{formatGenreLabel(book.genre)}</span>
                      <span className="text-xs text-muted">by {ownerName}</span>
                    </div>

                    {isOwner ? (
                      <span
                        className="badge badge-available w-full text-center mt-16"
                        style={{ display: 'block' }}
                      >
                        In Your Collection
                      </span>
                    ) : book.available ? (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm w-full mt-16"
                        onClick={() => openSwapModal(book)}
                      >
                        Request Swap 🔄
                      </button>
                    ) : (
                      <button type="button" className="btn btn-ghost btn-sm w-full mt-16" disabled>
                        Currently Reserved
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {selectedBookForSwap && (
        <div
          className="modal-overlay active"
          role="dialog"
          aria-modal="true"
          onClick={() => setSelectedBookForSwap(null)}
        >
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Request Book Swap</h3>
              <button
                type="button"
                className="modal-close"
                onClick={() => setSelectedBookForSwap(null)}
              >
                ✕
              </button>
            </div>

            <div className="card" style={{ padding: '18px', marginBottom: '18px', borderColor: 'rgba(99,102,241,0.25)' }}>
              <div style={{ fontWeight: 700, marginBottom: '4px' }}>📖 {selectedBookForSwap.title}</div>
              <div className="text-sm text-muted">
                by {selectedBookForSwap.author} · Owner: {selectedBookForSwap.owner?.name || 'Reader'}
              </div>
            </div>

            <form onSubmit={handleRequestSwap} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="swap-note">
                  Message to Owner (Optional)
                </label>
                <textarea
                  id="swap-note"
                  className="form-textarea"
                  placeholder="Suggest a book you'd like to trade or a preferred meetup spot..."
                  value={swapMessage}
                  onChange={(e) => setSwapMessage(e.target.value)}
                />
              </div>

              <div className="form-group">
                <div className="flex justify-between items-center">
                  <label className="form-label" htmlFor="swap-location">
                    Your City / Area (Shared only if accepted)
                  </label>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={handleDetectLocation}
                    disabled={detectingLoc}
                  >
                    {detectingLoc ? 'Detecting…' : '📍 Detect'}
                  </button>
                </div>
                <input
                  id="swap-location"
                  type="text"
                  className="form-input"
                  placeholder="e.g. Brooklyn, NY"
                  value={swapLocation}
                  onChange={(e) => setSwapLocation(e.target.value)}
                />
              </div>

              <p className="text-xs text-muted" style={{ lineHeight: 1.5 }}>
                🔒 Your city and email stay hidden unless the owner accepts your request.
              </p>

              <div className="flex gap-12" style={{ marginTop: '6px' }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ flex: 1 }}
                  onClick={() => setSelectedBookForSwap(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 2 }} disabled={swapSending}>
                  {swapSending ? 'Sending…' : 'Send Request 📬'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Book3DInspectorModal book={inspectBook} onClose={() => setInspectBook(null)} />
    </main>
  );
}
