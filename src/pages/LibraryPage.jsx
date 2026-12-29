import React, { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../api/client';
import { compressImageToDataUrl, formatGenreLabel } from '../utils/helpers';
import Bookshelf3D from '../components/Bookshelf3D';
import Book3DInspectorModal from '../components/Book3DInspectorModal';
import SpaceBackdrop from '../components/SpaceBackdrop';
import Toast from '../components/Toast';
import { SPACE_BACKGROUNDS } from '../utils/spaceBackgrounds';

const EMPTY_FORM = {
  title: '',
  author: '',
  genre: 'fiction',
  condition: 'Good',
  description: '',
  coverUrl: ''
};

export default function LibraryPage() {
  const [myBooks, setMyBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [inspectBook, setInspectBook] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  };

  const fetchMyBooks = useCallback(async () => {
    try {
      const data = await apiRequest('/api/books/my');
      setMyBooks(data);
    } catch (err) {
      showToast(err.message || 'Error loading your library', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMyBooks();
  }, [fetchMyBooks]);

  const openAddModal = () => {
    setEditingBook(null);
    setFormData(EMPTY_FORM);
    setIsModalOpen(true);
  };

  const openEditModal = (book) => {
    setEditingBook(book);
    setFormData({
      title: book.title || '',
      author: book.author || '',
      genre: book.genre || 'fiction',
      condition: book.condition || 'Good',
      description: book.description || '',
      coverUrl: book.coverUrl || ''
    });
    setIsModalOpen(true);
  };

  const handleCoverFile = async (file) => {
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 520, 0.8);
      setFormData((prev) => ({ ...prev, coverUrl: compressed }));
    } catch (err) {
      showToast(err.message || 'Could not process image', 'error');
    }
  };

  const handleSaveBook = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingBook) {
        await apiRequest(`/api/books/${editingBook._id || editingBook.id}`, {
          method: 'PUT',
          body: JSON.stringify(formData)
        });
        showToast(`Updated "${formData.title}" ✓`, 'success');
      } else {
        await apiRequest('/api/books', {
          method: 'POST',
          body: JSON.stringify(formData)
        });
        showToast(`"${formData.title}" added to your library! 📚`, 'success');
      }
      setIsModalOpen(false);
      setFormData(EMPTY_FORM);
      setEditingBook(null);
      fetchMyBooks();
    } catch (err) {
      showToast(err.message || 'Error saving book', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleAvailability = async (id) => {
    try {
      await apiRequest(`/api/books/${id}/toggle`, { method: 'PATCH' });
      showToast('Updated availability ✓', 'success');
      fetchMyBooks();
    } catch (err) {
      showToast(err.message || 'Failed to update availability', 'error');
    }
  };

  const handleDeleteBook = async (id) => {
    if (!window.confirm('Delete this book from your library?')) return;
    try {
      await apiRequest(`/api/books/${id}`, { method: 'DELETE' });
      showToast('Book deleted', 'info');
      fetchMyBooks();
    } catch (err) {
      showToast(err.message || 'Failed to delete book', 'error');
    }
  };

  return (
    <main className="page-container">
      <SpaceBackdrop image={SPACE_BACKGROUNDS.library} tint="rgba(10, 8, 24, 0.74)" />
      <Toast toast={toast} />

      <div className="page-header flex justify-between items-center" style={{ flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 className="page-title">My Library</h1>
          <p className="text-muted text-sm">
            <span>{myBooks.length}</span> {myBooks.length === 1 ? 'book' : 'books'} in your MongoDB collection
          </p>
        </div>
        <div className="flex gap-12 items-center" style={{ flexWrap: 'wrap' }}>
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
          <button type="button" className="btn btn-primary" onClick={openAddModal}>
            + Add Book
          </button>
        </div>
      </div>

      {viewMode === '3d' && <Bookshelf3D books={myBooks} onSelectBook={(b) => setInspectBook(b)} />}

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
              <button type="button" className="btn btn-primary mt-16" onClick={openAddModal}>
                + Add Book
              </button>
            </div>
          ) : (
            myBooks.map((book) => {
              const id = book._id || book.id;
              return (
                <div key={id} className="book-card">
                  <div className="book-cover-box" onClick={() => setInspectBook(book)}>
                    {book.coverUrl ? (
                      <img src={book.coverUrl} alt={book.title} className="book-cover-img" />
                    ) : (
                      <>
                        <span style={{ fontSize: '3rem' }}>📖</span>
                        <span className="text-xs text-muted mt-8">Inspect 3D</span>
                      </>
                    )}
                    <span className="book-cover-3d-badge">🧊 3D</span>
                  </div>

                  <div className="book-info">
                    <div className="flex justify-between items-center gap-8" style={{ marginBottom: '6px' }}>
                      <span className={`badge ${book.available ? 'badge-available' : 'badge-declined'}`}>
                        {book.available ? 'Available' : 'Unavailable'}
                      </span>
                      {book.condition && <span className="text-xs text-muted">{book.condition}</span>}
                    </div>
                    <div className="book-title">{book.title}</div>
                    <div className="book-author">{book.author}</div>
                    {book.description && <p className="book-desc">{book.description}</p>}
                    <span className="badge badge-indigo mt-8" style={{ fontSize: '0.68rem' }}>
                      {formatGenreLabel(book.genre)}
                    </span>

                    <div className="flex gap-8 mt-16" style={{ marginTop: 'auto', paddingTop: '14px' }}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        style={{ flex: 1 }}
                        onClick={() => handleToggleAvailability(id)}
                      >
                        {book.available ? '🔒 Pause' : '✓ Activate'}
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEditModal(book)}>
                        ✏️
                      </button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDeleteBook(id)}>
                        🗑
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {isModalOpen && (
        <div
          className="modal-overlay active"
          role="dialog"
          aria-modal="true"
          onClick={() => setIsModalOpen(false)}
        >
          <div className="modal" style={{ maxWidth: '540px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{editingBook ? 'Edit Book Details' : 'Add New Book'}</h3>
              <button type="button" className="modal-close" onClick={() => setIsModalOpen(false)}>
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveBook} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="book-title-input">
                  Book Title *
                </label>
                <input
                  className="form-input"
                  type="text"
                  id="book-title-input"
                  placeholder="e.g. The Alchemist"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="book-author-input">
                  Author
                </label>
                <input
                  className="form-input"
                  type="text"
                  id="book-author-input"
                  placeholder="e.g. Paulo Coelho"
                  value={formData.author}
                  onChange={(e) => setFormData((prev) => ({ ...prev, author: e.target.value }))}
                />
              </div>

              <div className="flex gap-12" style={{ flexWrap: 'wrap' }}>
                <div className="form-group" style={{ flex: 1, minWidth: '160px' }}>
                  <label className="form-label" htmlFor="book-genre-input">
                    Genre
                  </label>
                  <select
                    className="form-select"
                    id="book-genre-input"
                    value={formData.genre}
                    onChange={(e) => setFormData((prev) => ({ ...prev, genre: e.target.value }))}
                  >
                    <option value="fiction">Fiction</option>
                    <option value="non-fiction">Non-Fiction</option>
                    <option value="scifi">Sci-Fi</option>
                    <option value="technology">Technology</option>
                    <option value="history">History</option>
                    <option value="mystery">Mystery</option>
                    <option value="fantasy">Fantasy</option>
                    <option value="classic">Classic</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div className="form-group" style={{ flex: 1, minWidth: '140px' }}>
                  <label className="form-label" htmlFor="book-condition-input">
                    Condition
                  </label>
                  <select
                    className="form-select"
                    id="book-condition-input"
                    value={formData.condition}
                    onChange={(e) => setFormData((prev) => ({ ...prev, condition: e.target.value }))}
                  >
                    <option value="New">New</option>
                    <option value="Like New">Like New</option>
                    <option value="Good">Good</option>
                    <option value="Fair">Fair</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="book-desc-input">
                  Description / Notes
                </label>
                <textarea
                  id="book-desc-input"
                  className="form-textarea"
                  placeholder="Edition details, hardcover/paperback, swap preferences..."
                  value={formData.description}
                  onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Book Cover Image (Upload or URL)</label>
                <div
                  className={`upload-zone ${dragOver ? 'dragover' : ''}`}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    handleCoverFile(e.dataTransfer.files[0]);
                  }}
                  onClick={() => document.getElementById('cover-file-input')?.click()}
                >
                  {formData.coverUrl ? (
                    <div>
                      <img src={formData.coverUrl} alt="Cover preview" className="upload-preview-img" />
                      <span className="text-xs text-muted">Click or drop another image to replace</span>
                    </div>
                  ) : (
                    <span className="text-sm text-muted">
                      📷 Click or drag & drop a cover image (rendered in 3D too!)
                    </span>
                  )}
                  <input
                    id="cover-file-input"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleCoverFile(e.target.files[0])}
                  />
                </div>
                <div className="flex gap-8 mt-8">
                  <input
                    type="url"
                    className="form-input"
                    placeholder="Or paste cover image URL (https://...)"
                    value={formData.coverUrl.startsWith('data:') ? '' : formData.coverUrl}
                    onChange={(e) => setFormData((prev) => ({ ...prev, coverUrl: e.target.value }))}
                  />
                  {formData.coverUrl && (
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setFormData((prev) => ({ ...prev, coverUrl: '' }))}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="flex gap-12" style={{ marginTop: '8px' }}>
                <button
                  type="button"
                  className="btn btn-ghost"
                  style={{ flex: 1 }}
                  onClick={() => setIsModalOpen(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 2 }} disabled={submitting}>
                  {submitting ? 'Saving…' : editingBook ? 'Save Changes ✓' : 'Add to Library 📚'}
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
