import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import Bookshelf3D from '../components/Bookshelf3D';
import Book3DInspectorModal from '../components/Book3DInspectorModal';

export default function DashboardPage() {
  const { user, token } = useAuth();
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  const [search, setSearch] = useState('');
  const [selectedGenre, setSelectedGenre] = useState('all');
  const [selectedBookForSwap, setSelectedBookForSwap] = useState(null);
  const [inspectBook, setInspectBook] = useState(null);
  const [swapSending, setSwapSending] = useState(false);
  const [toast, setToast] = useState('');

  const fetchBooks = async () => {
    try {
      let url = `/api/books?genre=${selectedGenre}`;
      if (search) url += `&search=${encodeURIComponent(search)}`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setBooks(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBooks();
  }, [selectedGenre, search]);

  const handleRequestSwap = async () => {
    if (!selectedBookForSwap) return;
    setSwapSending(true);
    try {
      const ownerId = selectedBookForSwap.owner?._id || selectedBookForSwap.owner;
      const res = await fetch('/api/swaps', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          bookId: selectedBookForSwap._id || selectedBookForSwap.id,
          ownerId
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Swap request failed');
      showToast('Swap request sent! 📬');
      setSelectedBookForSwap(null);
    } catch (err) {
      showToast(err.message || 'Failed to send swap request', 'error');
    } finally {
      setSwapSending(false);
    }
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  return (
    <main className="page-container">
      {toast && (
        <div style={{ position: 'fixed', bottom: '24px', right: '24px', background: 'var(--indigo)', color: '#fff', padding: '12px 24px', borderRadius: '12px', zIndex: 1000, boxShadow: 'var(--shadow-card)' }}>
          {toast}
        </div>
      )}

      <div className="page-header flex justify-between items-center" style={{ flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 className="page-title">Discover Books</h1>
          <p className="text-muted text-sm">
            <span>{books.length}</span> books available for exchange
          </p>
        </div>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <div className="view-toggle-bar" style={{ marginBottom: 0 }}>
            <button
              className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => setViewMode('grid')}
            >
              📱 2D Grid
            </button>
            <button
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
          <div className="search-container" style={{ flex: 1, minWidth: '200px' }}>
            <span className="search-icon">🔍</span>
            <input
              type="text"
              className="form-input search-input"
              placeholder="Search by title, author, or genre…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-8" style={{ flexWrap: 'wrap' }}>
            {['all', 'fiction', 'non-fiction', 'scifi', 'technology', 'mystery'].map(genre => (
              <button
                key={genre}
                className={`tab-btn ${selectedGenre === genre ? 'active' : ''}`}
                onClick={() => setSelectedGenre(genre)}
              >
                {genre.charAt(0).toUpperCase() + genre.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {viewMode === '3d' && (
        <Bookshelf3D
          books={books}
          onSelectBook={(b) => setInspectBook(b)}
        />
      )}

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
            books.map(book => {
              const isOwner = user && (book.owner?._id === user.id || book.owner === user.id);
              const ownerName = book.owner?.name || 'Community Member';

              return (
                <div key={book._id || book.id} className="book-card">
                  <div
                    className="book-cover-placeholder"
                    style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(168,85,247,0.1))', cursor: 'pointer' }}
                    onClick={() => setInspectBook(book)}
                  >
                    📖
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                      Click for 3D View
                    </span>
                  </div>

                  <div className="book-info">
                    <div className="book-title">{book.title}</div>
                    <div className="book-author">{book.author}</div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
                      <span className="badge badge-pending">{book.genre || 'General'}</span>
                      <span className="text-sm text-muted">by {ownerName}</span>
                    </div>

                    {!isOwner ? (
                      <button
                        className="btn btn-primary btn-sm w-full mt-16"
                        onClick={() => setSelectedBookForSwap(book)}
                      >
                        Request Swap 🔄
                      </button>
                    ) : (
                      <span className="badge badge-available w-full text-center mt-16" style={{ display: 'block' }}>
                        In Your Collection
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {selectedBookForSwap && (
        <div className="modal-overlay active" role="dialog" aria-modal="true">
          <div className="modal">
            <div className="modal-header">
              <h3>Request Book Swap</h3>
              <button className="modal-close" onClick={() => setSelectedBookForSwap(null)}>✕</button>
            </div>

            <div className="card" style={{ padding: '20px', marginBottom: '20px', borderColor: 'rgba(99,102,241,0.2)' }}>
              <div style={{ fontSize: '1.5rem', marginBottom: '8px' }}>📖</div>
              <div style={{ fontWeight: 600, marginBottom: '4px' }}>{selectedBookForSwap.title}</div>
              <div className="text-sm text-muted">by {selectedBookForSwap.owner?.name || 'Owner'}</div>
            </div>

            <p className="text-sm text-muted" style={{ marginBottom: '20px', lineHeight: 1.6 }}>
              Send a swap request to the book owner. If they accept,
              <strong style={{ color: 'var(--emerald)' }}> both of you will see each other's approximate location </strong>
              to arrange the exchange.
            </p>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setSelectedBookForSwap(null)}>Cancel</button>
              <button className="btn btn-primary" style={{ flex: 2 }} disabled={swapSending} onClick={handleRequestSwap}>
                {swapSending ? 'Sending…' : 'Send Request 📬'}
              </button>
            </div>
          </div>
        </div>
      )}

      <Book3DInspectorModal
        book={inspectBook}
        onClose={() => setInspectBook(null)}
      />
    </main>
  );
}
