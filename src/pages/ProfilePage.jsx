import React from 'react';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user } = useAuth();

  return (
    <main className="page-container">
      <div className="profile-hero" style={{ background: 'var(--glass-bg)', padding: '40px', borderRadius: '28px', border: '1px solid var(--glass-border)', display: 'flex', alignItems: 'center', gap: '32px', marginBottom: '32px' }}>
        <div style={{ width: '90px', height: '90px', borderRadius: '50%', background: 'var(--indigo)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2.5rem', fontWeight: 'bold' }}>
          {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
        </div>

        <div>
          <h1 style={{ fontSize: '1.8rem', color: 'var(--text-primary)', marginBottom: '4px' }}>
            {user?.name || 'User Profile'}
          </h1>
          <p className="text-muted text-sm">{user?.email || 'user@example.com'}</p>
          <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
            <span className="badge badge-pending">📍 {user?.location || 'Greenwich, NY'}</span>
            <span className="badge badge-available">MERN 3D Active</span>
          </div>
        </div>
      </div>

      <div className="card" style={{ padding: '32px' }}>
        <h3 style={{ marginBottom: '16px' }}>Account Settings</h3>
        <p className="text-muted text-sm" style={{ marginBottom: '24px' }}>
          Your location is kept private and only shared with swap partners when a mutual exchange is accepted.
        </p>

        <form style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '480px' }}>
          <div className="form-group">
            <label className="form-label">Display Name</label>
            <input className="form-input" type="text" defaultValue={user?.name || ''} readOnly />
          </div>
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input className="form-input" type="email" defaultValue={user?.email || ''} readOnly />
          </div>
          <div className="form-group">
            <label className="form-label">Exchange Location</label>
            <input className="form-input" type="text" defaultValue={user?.location || 'Brooklyn, NY'} />
          </div>
          <button type="button" className="btn btn-primary" style={{ width: 'fit-content', marginTop: '8px' }}>
            Save Preferences
          </button>
        </form>
      </div>
    </main>
  );
}
