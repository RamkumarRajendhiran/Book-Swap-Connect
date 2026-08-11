import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';

export default function SwapsPage() {
  const { user, token } = useAuth();
  const [swaps, setSwaps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  const fetchSwaps = async () => {
    try {
      const res = await fetch('/api/swaps/my', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setSwaps(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchSwaps();
  }, [token]);

  const handleUpdateStatus = async (swapId, newStatus) => {
    try {
      const res = await fetch(`/api/swaps/${swapId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        showToast(`Swap request ${newStatus}!`);
        fetchSwaps();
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

      <div className="page-header">
        <h1 className="page-title">Book Swaps</h1>
        <p className="text-muted text-sm">Manage incoming and outgoing book exchange requests</p>
      </div>

      {loading ? (
        <div className="loading-overlay"><div className="spinner" /></div>
      ) : swaps.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🔄</div>
          <h3>No active swaps</h3>
          <p className="text-muted mt-8">Browse books in the community and start requesting exchanges!</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {swaps.map(swap => {
            const isRequester = swap.requester?._id === user?.id || swap.requester === user?.id;
            const partner = isRequester ? swap.owner : swap.requester;
            const partnerName = partner?.name || 'Reader';
            const bookTitle = swap.book?.title || swap.book_title || 'Book';

            return (
              <div key={swap._id || swap.id} className="card" style={{ padding: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                  <div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      📖 {bookTitle}
                    </div>
                    <div className="text-sm text-muted" style={{ marginTop: '4px' }}>
                      {isRequester ? `Requested from ${partnerName}` : `Request from ${partnerName}`}
                    </div>
                  </div>

                  <span className={`badge ${swap.status === 'accepted' ? 'badge-available' : swap.status === 'pending' ? 'badge-pending' : 'badge-declined'}`}>
                    {swap.status.toUpperCase()}
                  </span>
                </div>

                {swap.status === 'accepted' && (
                  <div style={{ marginTop: '16px', padding: '12px', background: 'rgba(16,185,129,0.1)', border: '1px solid var(--emerald)', borderRadius: '10px', fontSize: '0.88rem', color: '#a7f3d0' }}>
                    🔒 <strong>Private Exchange Location Revealed:</strong> Partner is located near <strong>{partner?.location || 'Greenwich, NY'}</strong>. Contact via email: {partner?.email || 'partner@example.com'}.
                  </div>
                )}

                {!isRequester && swap.status === 'pending' && (
                  <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
                    <button className="btn btn-primary btn-sm" onClick={() => handleUpdateStatus(swap._id || swap.id, 'accepted')}>
                      Accept Swap ✓
                    </button>
                    <button className="btn btn-ghost btn-sm" onClick={() => handleUpdateStatus(swap._id || swap.id, 'declined')}>
                      Decline
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
