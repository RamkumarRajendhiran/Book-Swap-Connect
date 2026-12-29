import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout, pendingSwapCount } = useAuth();
  const location = useLocation();

  const isActive = (path) => (location.pathname === path ? 'nav-link active' : 'nav-link');
  const isMobileActive = (path) =>
    location.pathname === path ? 'mobile-nav-link active' : 'mobile-nav-link';

  return (
    <>
      <nav className="navbar" role="navigation" aria-label="Main navigation">
        <Link to={user ? '/dashboard' : '/'} className="navbar-brand">
          <div className="brand-icon">📚</div>
          Book Swap Connect 3D
        </Link>

        {user && (
          <ul className="navbar-nav">
            <li>
              <Link to="/dashboard" className={isActive('/dashboard')}>
                🏠 Browse
              </Link>
            </li>
            <li>
              <Link to="/library" className={isActive('/library')}>
                📚 My Library
              </Link>
            </li>
            <li>
              <Link to="/swaps" className={isActive('/swaps')} style={{ position: 'relative' }}>
                🔄 Swaps
                {pendingSwapCount > 0 && <span className="nav-badge">{pendingSwapCount}</span>}
              </Link>
            </li>
            <li>
              <Link to="/profile" className={isActive('/profile')}>
                👤 Profile
              </Link>
            </li>
          </ul>
        )}

        <div className="navbar-user">
          {user ? (
            <>
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="navbar-avatar" />
              ) : (
                <div className="navbar-avatar-fallback">
                  {user.name ? user.name.charAt(0).toUpperCase() : 'U'}
                </div>
              )}
              <button onClick={logout} className="btn btn-ghost btn-sm">
                Sign Out
              </button>
            </>
          ) : (
            <Link to="/" className="btn btn-primary btn-sm">
              Sign In →
            </Link>
          )}
        </div>
      </nav>

      {user && (
        <nav className="mobile-bottom-nav" aria-label="Mobile navigation">
          <Link to="/dashboard" className={isMobileActive('/dashboard')}>
            <span className="nav-icon">🏠</span>
            <span>Browse</span>
          </Link>
          <Link to="/library" className={isMobileActive('/library')}>
            <span className="nav-icon">📚</span>
            <span>Library</span>
          </Link>
          <Link to="/swaps" className={isMobileActive('/swaps')}>
            <span className="nav-icon" style={{ position: 'relative' }}>
              🔄
              {pendingSwapCount > 0 && (
                <span
                  className="nav-badge"
                  style={{ position: 'absolute', top: '-6px', right: '-10px', fontSize: '0.55rem', padding: '1px 5px' }}
                >
                  {pendingSwapCount}
                </span>
              )}
            </span>
            <span>Swaps</span>
          </Link>
          <Link to="/profile" className={isMobileActive('/profile')}>
            <span className="nav-icon">👤</span>
            <span>Profile</span>
          </Link>
        </nav>
      )}
    </>
  );
}
