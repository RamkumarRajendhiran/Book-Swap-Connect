import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Hero3DCanvas from '../components/Hero3DCanvas';

export default function HomePage() {
  const [activeTab, setActiveTab] = useState('login');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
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
    if (regPassword !== regConfirm) {
      setErrorMsg('Passwords do not match');
      return;
    }
    setErrorMsg('');
    setLoading(true);
    try {
      await register(regName, regEmail, regPassword);
      navigate('/dashboard');
    } catch (err) {
      setErrorMsg(err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-hero">
        <div>
          <div className="navbar-brand brand-headline" style={{ marginBottom: '28px', fontSize: '1.4rem' }}>
            <div className="brand-icon">📚</div>
            Book Swap Connect 3D
          </div>

          <h1 style={{ marginBottom: '8px' }}>
            Share Books,<br />
            <span className="gradient-text">Connect Readers</span>
          </h1>

          <p className="hero-tagline">
            List your collection, discover books from readers near you, and exchange hardcovers — powered by modern 3D WebGL and MERN Stack architecture.
          </p>

          <div className="feature-pills">
            <div className="feature-pill">
              <div className="pill-icon" style={{ background: 'rgba(99,102,241,0.15)' }}>📚</div>
              <div className="pill-text">
                <strong>Personal 3D Library</strong>
                <span>Catalogue your books with custom 3D covers</span>
              </div>
            </div>
            <div className="feature-pill">
              <div className="pill-icon" style={{ background: 'rgba(168,85,247,0.15)' }}>🔄</div>
              <div className="pill-text">
                <strong>Easy Exchanges</strong>
                <span>Request swaps with a single click</span>
              </div>
            </div>
            <div className="feature-pill">
              <div className="pill-icon" style={{ background: 'rgba(16,185,129,0.15)' }}>🔒</div>
              <div className="pill-text">
                <strong>Private Locations</strong>
                <span>Location revealed only between accepted partners</span>
              </div>
            </div>
          </div>

          <Hero3DCanvas height="240px" />
        </div>
      </div>

      <div className="auth-panel">
        <div className="auth-form-container">
          <h2 style={{ marginBottom: '8px' }}>Welcome</h2>
          <p className="text-muted text-sm" style={{ marginBottom: '28px' }}>Sign in to your account or create a new one</p>

          {errorMsg && (
            <div style={{ padding: '10px 14px', background: 'rgba(244,63,94,0.15)', border: '1px solid var(--rose)', borderRadius: '10px', color: '#fda4af', fontSize: '0.88rem', marginBottom: '20px' }}>
              ⚠️ {errorMsg}
            </div>
          )}

          <div className="auth-tabs">
            <button
              className={`auth-tab ${activeTab === 'login' ? 'active' : ''}`}
              onClick={() => { setActiveTab('login'); setErrorMsg(''); }}
            >
              Sign In
            </button>
            <button
              className={`auth-tab ${activeTab === 'register' ? 'active' : ''}`}
              onClick={() => { setActiveTab('register'); setErrorMsg(''); }}
            >
              Register
            </button>
          </div>

          {activeTab === 'login' && (
            <form onSubmit={handleLogin} className="auth-form">
              <div className="form-group">
                <label className="form-label" htmlFor="login-email">Email Address</label>
                <input
                  className="form-input"
                  type="email"
                  id="login-email"
                  placeholder="you@example.com"
                  required
                  value={loginEmail}
                  onChange={e => setLoginEmail(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="login-password">Password</label>
                <input
                  className="form-input"
                  type="password"
                  id="login-password"
                  placeholder="Your password"
                  required
                  value={loginPassword}
                  onChange={e => setLoginPassword(e.target.value)}
                />
              </div>
              <button type="submit" className="btn btn-primary btn-lg w-full" disabled={loading}>
                {loading ? 'Signing In…' : 'Sign In →'}
              </button>
            </form>
          )}

          {activeTab === 'register' && (
            <form onSubmit={handleRegister} className="auth-form">
              <div className="form-group">
                <label className="form-label" htmlFor="reg-name">Full Name</label>
                <input
                  className="form-input"
                  type="text"
                  id="reg-name"
                  placeholder="Your name"
                  required
                  value={regName}
                  onChange={e => setRegName(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-email">Email Address</label>
                <input
                  className="form-input"
                  type="email"
                  id="reg-email"
                  placeholder="you@example.com"
                  required
                  value={regEmail}
                  onChange={e => setRegEmail(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-password">Password</label>
                <input
                  className="form-input"
                  type="password"
                  id="reg-password"
                  placeholder="At least 6 characters"
                  required
                  value={regPassword}
                  onChange={e => setRegPassword(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="reg-confirm">Confirm Password</label>
                <input
                  className="form-input"
                  type="password"
                  id="reg-confirm"
                  placeholder="Repeat your password"
                  required
                  value={regConfirm}
                  onChange={e => setRegConfirm(e.target.value)}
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
