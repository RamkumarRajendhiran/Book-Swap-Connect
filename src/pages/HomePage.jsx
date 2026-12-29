import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Hero3DCanvas from '../components/Hero3DCanvas';
import SpaceBackdrop from '../components/SpaceBackdrop';
import { SPACE_BACKGROUNDS } from '../utils/spaceBackgrounds';

export default function HomePage() {
  const [activeTab, setActiveTab] = useState('login');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regLocation, setRegLocation] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirm, setRegConfirm] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      await login(loginEmail, loginPassword);
      navigate('/dashboard');
    } catch (err) {
      setErrorMsg(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    if (regPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters');
      return;
    }
    if (regPassword !== regConfirm) {
      setErrorMsg('Passwords do not match');
      return;
    }
    setErrorMsg('');
    setLoading(true);
    try {
      await register(regName, regEmail, regPassword, regLocation);
      navigate('/dashboard');
    } catch (err) {
      setErrorMsg(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <SpaceBackdrop
        image={activeTab === 'login' ? SPACE_BACKGROUNDS.login : SPACE_BACKGROUNDS.register}
        tint={activeTab === 'login' ? 'rgba(7, 7, 26, 0.72)' : 'rgba(12, 10, 28, 0.74)'}
      />
      <div className="auth-hero">
        <div>
          <div className="navbar-brand" style={{ marginBottom: '24px', fontSize: '1.4rem' }}>
            <div className="brand-icon">📚</div>
            Book Swap Connect 3D
          </div>

          <h1 style={{ marginBottom: '8px', fontSize: '2.6rem', lineHeight: 1.15 }}>
            Share Books,<br />
            <span className="gradient-text">Connect Readers</span>
          </h1>

          <p className="hero-tagline">
            List your collection, discover books from readers near you, and exchange hardcovers —
            powered by MongoDB Online, Express, React, Node.js, and Three.js 3D WebGL.
          </p>

          <div className="feature-pills">
            <div className="feature-pill">
              <div className="pill-icon" style={{ background: 'rgba(99,102,241,0.15)' }}>📚</div>
              <div className="pill-text">
                <strong>Personal 3D Library</strong>
                <span>Catalogue your books with custom covers and 3D inspection</span>
              </div>
            </div>
            <div className="feature-pill">
              <div className="pill-icon" style={{ background: 'rgba(168,85,247,0.15)' }}>🔄</div>
              <div className="pill-text">
                <strong>Easy Exchanges</strong>
                <span>Request, accept, and complete swaps in one place</span>
              </div>
            </div>
            <div className="feature-pill">
              <div className="pill-icon" style={{ background: 'rgba(16,185,129,0.15)' }}>🔒</div>
              <div className="pill-text">
                <strong>Private Locations</strong>
                <span>City-level area revealed only between accepted partners</span>
              </div>
            </div>
          </div>

          <Hero3DCanvas height="240px" />
        </div>
      </div>

      <div className="auth-panel">
        <div className="auth-form-container">
          <h2 style={{ marginBottom: '8px' }}>Welcome</h2>
          <p className="text-muted text-sm" style={{ marginBottom: '24px' }}>
            Sign in to your account or create a new reader profile
          </p>

          {errorMsg && (
            <div
              style={{
                padding: '10px 14px',
                background: 'rgba(244,63,94,0.15)',
                border: '1px solid var(--rose)',
                borderRadius: '10px',
                color: '#fda4af',
                fontSize: '0.88rem',
                marginBottom: '20px'
              }}
            >
              ⚠️ {errorMsg}
            </div>
          )}

          <div className="auth-tabs">
            <button
              type="button"
              className={`auth-tab ${activeTab === 'login' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('login');
                setErrorMsg('');
              }}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`auth-tab ${activeTab === 'register' ? 'active' : ''}`}
              onClick={() => {
                setActiveTab('register');
                setErrorMsg('');
              }}
            >
              Register
            </button>
          </div>

          {activeTab === 'login' && (
            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="login-email">
                  Email Address
                </label>
                <input
                  className="form-input"
                  type="email"
                  id="login-email"
                  placeholder="you@example.com"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="login-password">
                  Password
                </label>
                <input
                  className="form-input"
                  type="password"
                  id="login-password"
                  placeholder="Your password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary btn-lg w-full" disabled={loading}>
                {loading ? 'Signing In…' : 'Sign In →'}
              </button>
            </form>
          )}

          {activeTab === 'register' && (
            <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-name">
                  Full Name
                </label>
                <input
                  className="form-input"
                  type="text"
                  id="reg-name"
                  placeholder="Your name"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-email">
                  Email Address
                </label>
                <input
                  className="form-input"
                  type="email"
                  id="reg-email"
                  placeholder="you@example.com"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-location">
                  City / Area (Private until swap accepted)
                </label>
                <input
                  className="form-input"
                  type="text"
                  id="reg-location"
                  placeholder="e.g. Brooklyn, NY"
                  value={regLocation}
                  onChange={(e) => setRegLocation(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-password">
                  Password
                </label>
                <input
                  className="form-input"
                  type="password"
                  id="reg-password"
                  placeholder="At least 6 characters"
                  required
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-confirm">
                  Confirm Password
                </label>
                <input
                  className="form-input"
                  type="password"
                  id="reg-confirm"
                  placeholder="Repeat your password"
                  required
                  value={regConfirm}
                  onChange={(e) => setRegConfirm(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary btn-lg w-full" disabled={loading}>
                {loading ? 'Creating Account…' : 'Create Account →'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
