import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { compressImageToDataUrl, getApproxCityLocation } from '../utils/helpers';
import SpaceBackdrop from '../components/SpaceBackdrop';
import Toast from '../components/Toast';
import { SPACE_BACKGROUNDS } from '../utils/spaceBackgrounds';

export default function ProfilePage() {
  const { user, refreshUser, updateProfile } = useAuth();
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setBio(user.bio || '');
      setLocation(user.location || '');
      setAvatarUrl(user.avatarUrl || '');
    }
  }, [user]);

  const handleAvatarUpload = async (file) => {
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 320, 0.82);
      setAvatarUrl(compressed);
    } catch (err) {
      showToast(err.message || 'Could not process avatar image', 'error');
    }
  };

  const handleDetectCity = async () => {
    setDetecting(true);
    try {
      const city = await getApproxCityLocation();
      setLocation(city);
      showToast('City detected! Click Save Preferences to persist.', 'info');
    } catch (err) {
      showToast(err.message || 'Could not detect city', 'error');
    } finally {
      setDetecting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ name, bio, location, avatarUrl });
      await refreshUser();
      showToast('Profile saved to MongoDB Online ✓', 'success');
    } catch (err) {
      showToast(err.message || 'Failed to update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  const stats = user?.stats || {
    booksCount: 0,
    completedSwapsCount: 0,
    activeSwapsCount: 0,
    pendingIncomingCount: 0
  };

  const joinedText = user?.createdAt
    ? `Joined ${new Date(user.createdAt).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`
    : 'Member';

  return (
    <main className="page-container">
      <SpaceBackdrop image={SPACE_BACKGROUNDS.profile} tint="rgba(12, 9, 26, 0.74)" />
      <Toast toast={toast} />

      <div className="profile-hero">
        {avatarUrl ? (
          <img src={avatarUrl} alt={name || 'Profile'} className="profile-avatar-lg" />
        ) : (
          <div className="profile-avatar-placeholder">
            {name ? name.charAt(0).toUpperCase() : 'U'}
          </div>
        )}

        <div style={{ flex: 1, minWidth: '220px' }}>
          <h1 style={{ fontSize: '1.8rem', color: 'var(--text-primary)', marginBottom: '4px' }}>
            {user?.name || 'Reader Profile'}
          </h1>
          <p className="text-muted text-sm">{user?.email}</p>
          {user?.bio && (
            <p className="text-sm" style={{ marginTop: '8px', color: 'var(--text-primary)' }}>
              {user.bio}
            </p>
          )}
          <div className="flex gap-8" style={{ flexWrap: 'wrap', marginTop: '12px' }}>
            <span className="badge badge-pending">📍 {user?.location || 'Not specified'}</span>
            <span className="badge badge-available">☁️ MongoDB Online Synced</span>
            <span className="badge badge-indigo">{joinedText}</span>
          </div>
        </div>
      </div>

      <div className="profile-stats-grid">
        <div className="stat-card">
          <div className="stat-value">{stats.booksCount}</div>
          <div className="stat-label">Books in Library</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.completedSwapsCount}</div>
          <div className="stat-label">Completed Swaps</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.activeSwapsCount}</div>
          <div className="stat-label">Active Exchanges</div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{stats.pendingIncomingCount}</div>
          <div className="stat-label">Pending Incoming</div>
        </div>
      </div>

      <div className="card" style={{ padding: '32px' }}>
        <h3 style={{ marginBottom: '8px' }}>Account Settings</h3>
        <p className="text-muted text-sm" style={{ marginBottom: '24px' }}>
          Your location is kept private and only shared with swap partners when an exchange is accepted.
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '520px' }}>
          <div className="form-group">
            <label className="form-label" htmlFor="profile-name">
              Display Name *
            </label>
            <input
              id="profile-name"
              className="form-input"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="profile-email">
              Email Address
            </label>
            <input
              id="profile-email"
              className="form-input"
              type="email"
              value={user?.email || ''}
              disabled
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="profile-bio">
              Reader Bio
            </label>
            <textarea
              id="profile-bio"
              className="form-textarea"
              placeholder="Tell nearby readers what genres or authors you enjoy..."
              value={bio}
              onChange={(e) => setBio(e.target.value)}
            />
          </div>

          <div className="form-group">
            <div className="flex justify-between items-center">
              <label className="form-label" htmlFor="profile-location">
                Exchange Location (City / Area)
              </label>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleDetectCity}
                disabled={detecting}
              >
                {detecting ? 'Detecting…' : '📍 Detect My City'}
              </button>
            </div>
            <input
              id="profile-location"
              className="form-input"
              type="text"
              placeholder="e.g. Brooklyn, NY"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Profile Avatar</label>
            <div className="flex gap-8 items-center" style={{ flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={() => document.getElementById('avatar-upload-input')?.click()}
              >
                📷 Upload Photo
              </button>
              <input
                id="avatar-upload-input"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleAvatarUpload(e.target.files[0])}
              />
              <input
                type="url"
                className="form-input"
                style={{ flex: 1, minWidth: '200px' }}
                placeholder="Or paste avatar URL (https://...)"
                value={avatarUrl.startsWith('data:') ? '' : avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
              />
              {avatarUrl && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAvatarUrl('')}>
                  Remove
                </button>
              )}
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: 'fit-content', marginTop: '8px' }} disabled={saving}>
            {saving ? 'Saving…' : 'Save Preferences'}
          </button>
        </form>
      </div>
    </main>
  );
}
