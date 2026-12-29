import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiRequest } from '../api/client';
import { getApproxCityLocation, timeAgo } from '../utils/helpers';
import SpaceBackdrop from '../components/SpaceBackdrop';
import Toast from '../components/Toast';
import { SPACE_BACKGROUNDS } from '../utils/spaceBackgrounds';

export default function SwapsPage() {
  const { user, refreshSwapCount } = useAuth();
  const [swaps, setSwaps] = useState([]);
  const [activeTab, setActiveTab] = useState('incoming');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [locationDrafts, setLocationDrafts] = useState({});
  const [editingLocationId, setEditingLocationId] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  };

  const fetchSwaps = useCallback(async () => {
    try {
      const data = await apiRequest('/api/swaps/my');
      setSwaps(data);
    } catch (err) {
      showToast(err.message || 'Failed to load swaps', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSwaps();
  }, [fetchSwaps]);

  const currentUserId = String(user?.id || user?._id || '');

  const categorized = useMemo(() => {
    const incoming = [];
    const outgoing = [];
    const active = [];
    const history = [];

    swaps.forEach((swap) => {
      const reqId = String(swap.requester?._id || swap.requester?.id || swap.requester || '');
      const isRequester = reqId === currentUserId;

      if (swap.status === 'pending') {
        if (isRequester) outgoing.push(swap);
        else incoming.push(swap);
      } else if (swap.status === 'accepted') {
        active.push(swap);
      } else {
        history.push(swap);
      }
    });

    return { incoming, outgoing, active, history };
  }, [swaps, currentUserId]);

  const handleUpdateStatus = async (swapId, newStatus) => {
    setBusyId(swapId);
    try {
      let location = undefined;
      if (newStatus === 'accepted') {
        try {
          location = await getApproxCityLocation();
        } catch {
          location = user?.location && user.location !== 'Not specified' ? user.location : 'Local Reader Area';
        }
      }

      await apiRequest(`/api/swaps/${swapId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus, ...(location ? { location } : {}) })
      });

      showToast(`Swap ${newStatus}!`, 'success');
      await fetchSwaps();
      refreshSwapCount();
    } catch (err) {
      showToast(err.message || 'Failed to update swap', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleAutoDetectAndShare = async (swapId) => {
    setBusyId(swapId);
    try {
      const city = await getApproxCityLocation();
      await apiRequest(`/api/swaps/${swapId}/location`, {
        method: 'PATCH',
        body: JSON.stringify({ location: city })
      });
      showToast('City-level location shared with partner! 📍', 'success');
      await fetchSwaps();
    } catch {
      setEditingLocationId(swapId);
      setLocationDrafts((prev) => ({
        ...prev,
        [swapId]: user?.location && user.location !== 'Not specified' ? user.location : ''
      }));
      showToast('Enter your city/area manually below', 'info');
    } finally {
      setBusyId(null);
    }
  };

  const handleManualLocationSave = async (swapId) => {
    const loc = (locationDrafts[swapId] || '').trim();
    if (!loc) {
      showToast('Please enter a city or area', 'error');
      return;
    }
    setBusyId(swapId);
    try {
      await apiRequest(`/api/swaps/${swapId}/location`, {
        method: 'PATCH',
        body: JSON.stringify({ location: loc })
      });
      setEditingLocationId(null);
      showToast('Location updated! 📍', 'success');
      await fetchSwaps();
    } catch (err) {
      showToast(err.message || 'Failed to update location', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const visibleList = categorized[activeTab] || [];

  const getBadgeClass = (status) => {
    if (status === 'accepted' || status === 'completed') return 'badge-available';
    if (status === 'pending') return 'badge-pending';
    return 'badge-declined';
  };

  return (
    <main className="page-container">
      <SpaceBackdrop image={SPACE_BACKGROUNDS.swaps} tint="rgba(7, 7, 26, 0.76)" />
      <Toast toast={toast} />

      <div className="page-header flex justify-between items-center" style={{ flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 className="page-title">Book Swaps</h1>
          <p className="text-muted text-sm">Manage incoming requests, outgoing offers, and private location exchanges</p>
        </div>
      </div>

      <div className="flex gap-8" style={{ flexWrap: 'wrap', marginBottom: '24px' }}>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'incoming' ? 'active' : ''}`}
          onClick={() => setActiveTab('incoming')}
        >
          📥 Incoming ({categorized.incoming.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'outgoing' ? 'active' : ''}`}
          onClick={() => setActiveTab('outgoing')}
        >
          📤 Outgoing ({categorized.outgoing.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'active' ? 'active' : ''}`}
          onClick={() => setActiveTab('active')}
        >
          🤝 Active ({categorized.active.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'history' ? 'active' : ''}`}
          onClick={() => setActiveTab('history')}
        >
          📜 History ({categorized.history.length})
        </button>
      </div>

      {loading ? (
        <div className="loading-overlay">
          <div className="spinner" />
        </div>
      ) : visibleList.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🔄</div>
          <h3>No {activeTab} swaps</h3>
          <p className="text-muted mt-8">
            {activeTab === 'incoming'
              ? 'Requests from readers wanting your books will appear here.'
              : activeTab === 'outgoing'
              ? 'Browse the community library to request a book exchange.'
              : activeTab === 'active'
              ? 'Accepted swaps reveal private city-level meetup locations here.'
              : 'Completed, declined, and cancelled exchanges appear here.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {visibleList.map((swap) => {
            const id = swap._id || swap.id;
            const reqId = String(swap.requester?._id || swap.requester?.id || swap.requester || '');
            const isRequester = reqId === currentUserId;
            const partner = isRequester ? swap.owner : swap.requester;
            const partnerName = partner?.name || 'Reader';
            const bookTitle = swap.book?.title || 'Book';
            const myLocation = isRequester ? swap.requesterLocation : swap.ownerLocation;
            const theirLocation = isRequester ? swap.ownerLocation : swap.requesterLocation;
            const isBusy = busyId === id;

            return (
              <div key={id} className="swap-card">
                <div className="swap-card-header">
                  <div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      📖 {bookTitle}
                    </div>
                    <div className="text-sm text-muted" style={{ marginTop: '4px' }}>
                      {isRequester ? `Requested from ${partnerName}` : `Requested by ${partnerName}`} ·{' '}
                      {timeAgo(swap.createdAt)}
                    </div>
                    {swap.message && (
                      <p className="text-sm text-muted" style={{ marginTop: '8px', fontStyle: 'italic' }}>
                        “{swap.message}”
                      </p>
                    )}
                  </div>

                  <span className={`badge ${getBadgeClass(swap.status)}`}>{swap.status.toUpperCase()}</span>
                </div>

                {(swap.status === 'accepted' || swap.status === 'completed') && (
                  <div className="location-reveal-card">
                    <div
                      style={{
                        fontSize: '0.76rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.06em',
                        color: 'var(--emerald)'
                      }}
                    >
                      🔒 Private Exchange Details
                    </div>

                    <div className="location-item">
                      <div className="location-icon">🏠</div>
                      <div>
                        <div className="text-xs text-muted">Your Shared Area</div>
                        <div style={{ fontWeight: 500 }}>{myLocation || 'Not shared yet'}</div>
                      </div>
                    </div>

                    <div className="location-item">
                      <div
                        className="location-icon"
                        style={{ background: 'rgba(99,102,241,0.2)', color: 'var(--indigo-light)' }}
                      >
                        📌
                      </div>
                      <div>
                        <div className="text-xs text-muted">{partnerName}&apos;s Area &amp; Contact</div>
                        <div style={{ fontWeight: 500 }}>
                          {theirLocation || partner?.location || 'Waiting for partner to share…'}
                        </div>
                        {partner?.email && (
                          <div className="text-xs text-muted">✉️ {partner.email}</div>
                        )}
                      </div>
                    </div>

                    {swap.status === 'accepted' && (
                      <div style={{ marginTop: '12px' }}>
                        {editingLocationId === id ? (
                          <div className="flex gap-8" style={{ flexWrap: 'wrap' }}>
                            <input
                              type="text"
                              className="form-input"
                              style={{ flex: 1, minWidth: '180px', padding: '8px 12px' }}
                              placeholder="Enter city / neighborhood"
                              value={locationDrafts[id] || ''}
                              onChange={(e) =>
                                setLocationDrafts((prev) => ({ ...prev, [id]: e.target.value }))
                              }
                            />
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={isBusy}
                              onClick={() => handleManualLocationSave(id)}
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => setEditingLocationId(null)}
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex gap-8" style={{ flexWrap: 'wrap' }}>
                            <button
                              type="button"
                              className="btn btn-amber btn-sm"
                              disabled={isBusy}
                              onClick={() => handleAutoDetectAndShare(id)}
                            >
                              📍 {myLocation ? 'Update via GPS City' : 'Share My City'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              onClick={() => {
                                setEditingLocationId(id);
                                setLocationDrafts((prev) => ({ ...prev, [id]: myLocation || '' }));
                              }}
                            >
                              ✏️ Edit Area
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {!isRequester && swap.status === 'pending' && (
                  <div className="swap-actions">
                    <button
                      type="button"
                      className="btn btn-success btn-sm"
                      disabled={isBusy}
                      onClick={() => handleUpdateStatus(id, 'accepted')}
                    >
                      {isBusy ? 'Updating…' : 'Accept Swap ✓'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={isBusy}
                      onClick={() => handleUpdateStatus(id, 'declined')}
                    >
                      Decline
                    </button>
                  </div>
                )}

                {isRequester && swap.status === 'pending' && (
                  <div className="swap-actions">
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      disabled={isBusy}
                      onClick={() => handleUpdateStatus(id, 'cancelled')}
                    >
                      Cancel Request
                    </button>
                  </div>
                )}

                {swap.status === 'accepted' && (
                  <div className="swap-actions">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={isBusy}
                      onClick={() => handleUpdateStatus(id, 'completed')}
                    >
                      ✓ Mark Exchange Completed
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={isBusy}
                      onClick={() => handleUpdateStatus(id, 'cancelled')}
                    >
                      Cancel Swap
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
