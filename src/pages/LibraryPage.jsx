import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import Bookshelf3D from '../components/Bookshelf3D';
import Book3DInspectorModal from '../components/Book3DInspectorModal';

export default function LibraryPage() {
  const { user, token } = useAuth();
  const [myBooks, setMyBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [genre, setGenre] = useState('fiction');
  const [submitting, setSubmitting] = useState(false);
  const [inspectBook, setInspectBook] = useState(null);
  const [toast, setToast] = useState('');

  const fetchMyBooks = async () => {
    try {
      const res = await fetch('/api/books/my', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setMyBooks(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchMyBooks();
  }, [token]);

  const handleAddBook = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/books', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ title, author, genre })
      });
      if (!res.ok) throw new Error('Failed to add book');
      showToast(`"${title}" added to your library! 📚`);
      setIsAddModalOpen(false);
      setTitle('');
      setAuthor('');
      fetchMyBooks();
    } catch (err) {
      showToast(err.message || 'Error adding book', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleAvailability = async (id) => {
    try {
      const res = await fetch(`/api/books/${id}/toggle`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        showToast('Updated availability ✓');
        fetchMyBooks();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteBook = async (id) => {
    if (!window.confirm('Delete this book from your library?')) return;
    try {
      const res = await fetch(`/api/books/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        showToast('Book deleted');
        fetchMyBooks();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  return (
    <main className="page-container">
      {toast && (
        <div style={{ position: 'fixed', bottom: '24px', right: '24px', background: 'var(--indigo)', color: '#fff', padding: '12px 24px', borderRadius: '12px', zIndex: 1000 }}>
          {toast}
        </div>
      )}

      <div className="page-header flex justify-between items-center" style={{ flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 className="page-title">My Library</h1>
          <p className="text-muted text-sm">
            <span>{myBooks.length}</span> books in your personal collection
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
          <button className="btn btn-primary" onClick={() => setIsAddModalOpen(true)}>
            + Add Book
          </button>
        </div>
      </div>

      {viewMode === '3d' && (
        <Bookshelf3D
          books={myBooks}
          onSelectBook={(b) => setInspectBook(b)}
        />
      )}

      {viewMode === 'grid' && (
        <div className="books-grid">
          {loading ? (
            <div className="loading-overlay" style={{ gridColumn: '1/-1' }}>
              <div className="spinner" />
            </div>
          ) : myBooks.length === 0 ? (
            <div className="empty-state" style={{ gridColumn: '1/-1' }}>
              <div className="empty-icon">📚</div>
              <h3>Your library is empty</h3>
              <p className="text-muted mt-8">Add your first book to start swapping!</p>
              <button className="btn btn-primary mt-16" onClick={() => setIsAddModalOpen(true)}>+ Add Book</button>
            </div>
          ) : (
            myBooks.map(book => (
              <div key={book._id || book.id} className="book-card">
                <div
                  className="book-cover-placeholder"
                  style={{ background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(16,185,129,0.15))', cursor: 'pointer' }}
                  onClick={() => setInspectBook(book)}
                >
                  📖
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '4px' }}>Inspect 3D</span>
                </div>

                <div className="book-info">
                  <span className={`badge ${book.available ? 'badge-available' : 'badge-declined'}`} style={{ marginBottom: '4px' }}>
                    {book.available ? 'Available' : 'Unavailable'}
                  </span>
                  <div className="book-title">{book.title}</div>
                  <div className="book-author">{book.author}</div>
                  <span className="badge badge-pending" style={{ marginTop: '4px', fontSize: '0.68rem' }}>{book.genre || 'General'}</span>

                  <div className="flex gap-8 mt-16">
                    <button
                      className="btn btn-ghost btn-sm w-full"
                      onClick={() => handleToggleAvailability(book._id || book.id)}
                    >
                      {book.available ? '🔒 Unavailable' : '✓ Available'}
                    </button>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDeleteBook(book._id || book.id)}
                    >
                      🗑
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {isAddModalOpen && (
        <div className="modal-overlay active" role="dialog" aria-modal="true">
          <div className="modal" style={{ maxWidth: '520px' }}>
            <div className="modal-header">
              <h3>Add New Book</h3>
              <button className="modal-close" onClick={() => setIsAddModalOpen(false)}>✕</button>
            </div>

            <form onSubmit={handleAddBook} style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginTop: '16px' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="book-title-input">Book Title *</label>
                <input
                  className="form-input"
                  type="text"
                  id="book-title-input"
                  placeholder="e.g. The Alchemist"
                  required
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="book-author-input">Author</label>
                <input
                  className="form-input"
                  type="text"
                  id="book-author-input"
                  placeholder="e.g. Paulo Coelho"
                  value={author}
                  onChange={e => setAuthor(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="book-genre-input">Genre</label>
                <select
                  className="form-select"
                  id="book-genre-input"
                  value={genre}
                  onChange={e => setGenre(e.target.value)}
                >
                  <option value="fiction">Fiction</option>
                  <option value="non-fiction">Non-Fiction</option>
                  <option value="scifi">Sci-Fi</option>
                  <option value="technology">Technology</option>
                  <option value="history">History</option>
                  <option value="mystery">Mystery</option>
                  <option value="fantasy">Fantasy</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
                <button type="button" className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setIsAddModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 2 }} disabled={submitting}>
                  {submitting ? 'Adding…' : 'Add to Library 📚'}
                </button>
              </div>
            </form>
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
