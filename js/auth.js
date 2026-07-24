// ============================================================
// AUTH.JS — Authentication Logic & Multi-Device Sync (Supabase)
// ============================================================

// ── Toast ─────────────────────────────────────────────────────
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  const icons = { success: '✓', error: '✕', info: 'ℹ', warning: '⚠' };
  toast.innerHTML = `<span>${icons[type] || 'ℹ'}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('removing');
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// ── Guard: redirect unauthenticated users ─────────────────────
async function requireAuth(callback) {
  const { data: { session } } = await _supabase.auth.getSession();
  if (!session) {
    window.location.href = 'index.html';
    return;
  }
  if (callback) callback(session.user);

  // Keep listening for sign-out
  _supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') window.location.href = 'index.html';
  });
}

// ── Guard: redirect already-logged-in users ───────────────────
async function redirectIfLoggedIn() {
  const { data: { session } } = await _supabase.auth.getSession();
  if (session) window.location.href = 'dashboard.html';
}

// ── Register ──────────────────────────────────────────────────
async function registerUser(name, email, password) {
  const { data, error } = await _supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: name } }
  });

  if (error) { showToast(friendlyError(error.message), 'error'); throw error; }

  const user = data.user;
  const session = data.session;

  if (user) {
    // Create or update profile row (upsert)
    try {
      await _supabase.from('profiles').upsert({
        id:           user.id,
        display_name: name,
        email:        email,
        bio:          '',
        avatar_url:   ''
      }, { onConflict: 'id' });
    } catch (pErr) {
      console.warn('Profile creation warning:', pErr);
    }
  }

  if (!session) {
    showToast('Account created! 📧 Check your email inbox to confirm, or turn off "Confirm Email" in Supabase settings to log in instantly.', 'info');
    return;
  }

  showToast(`Welcome, ${name}! 🎉`, 'success');
  setTimeout(() => { window.location.href = 'dashboard.html'; }, 1000);
}

// ── Login ─────────────────────────────────────────────────────
async function loginUser(email, password) {
  const { data, error } = await _supabase.auth.signInWithPassword({ email, password });
  if (error) {
    console.error('Sign in error:', error);
    showToast(friendlyError(error.message), 'error');
    throw error;
  }
  showToast('Welcome back! 📚', 'success');
  setTimeout(() => { window.location.href = 'dashboard.html'; }, 800);
}

// ── Logout ────────────────────────────────────────────────────
async function logoutUser() {
  await _supabase.auth.signOut();
  window.location.href = 'index.html';
}

// ── Friendly error messages ───────────────────────────────────
function friendlyError(msg = '') {
  if (msg.includes('already registered'))  return 'That email is already registered. Try logging in.';
  if (msg.includes('Invalid login'))       return 'Incorrect email or password, or email is not confirmed.';
  if (msg.includes('Password should'))     return 'Password must be at least 6 characters.';
  if (msg.includes('User not found'))      return 'No account found with that email.';
  if (msg.includes('Email not confirmed')) return 'Email not confirmed yet. Check your inbox or turn off "Confirm Email" in Supabase settings.';
  if (msg.toLowerCase().includes('failed to fetch') || msg.toLowerCase().includes('network')) {
    return 'Cloud database connection failed. Please check network.';
  }
  return msg || 'Something went wrong. Please try again.';
}


// ── Load navbar user info (Desktop + Mobile) ─────────────────
async function loadNavbarUser() {
  const { data: { session } } = await _supabase.auth.getSession();
  if (!session) return;

  const desktopAvatar = document.getElementById('nav-avatar');
  const mobileAvatar  = document.getElementById('mobile-nav-avatar');

  const { data: profile } = await _supabase
    .from('profiles')
    .select('display_name, avatar_url')
    .eq('id', session.user.id)
    .single();

  const name = (profile && profile.display_name) || session.user.email || 'U';

  const avatarContent = (profile && profile.avatar_url)
    ? `<img src="${profile.avatar_url}" class="avatar" alt="${escapeHtml(name)}">`
    : `<div class="avatar-placeholder">${name.charAt(0).toUpperCase()}</div>`;

  if (desktopAvatar) desktopAvatar.innerHTML = avatarContent;
  if (mobileAvatar)  mobileAvatar.innerHTML  = avatarContent;

  // Update Swap Badge counts
  await updateSwapBadge(session.user.id);
  
  // Set up periodic refresh for badge
  if (!window._swapBadgeInterval) {
    window._swapBadgeInterval = setInterval(() => updateSwapBadge(session.user.id), 15000);
  }
}

async function updateSwapBadge(userId) {
  if (!userId) return;
  const { count } = await _supabase
    .from('swaps')
    .select('*', { count: 'exact', head: true })
    .eq('owner_id', userId)
    .eq('status', 'pending');

  const badges = [
    document.getElementById('swap-badge'),
    document.getElementById('mobile-swap-badge')
  ];

  badges.forEach(badge => {
    if (badge) {
      badge.textContent = count || 0;
      badge.style.display = (count && count > 0) ? 'inline-flex' : 'none';
    }
  });
}

// ── Subscribe to real-time / cross-tab data changes ──────────
function setupDataSync(onDataChange) {
  if (_supabase && typeof _supabase.onSync === 'function') {
    _supabase.onSync((event) => {
      onDataChange(event);
      // Auto-refresh badge on sync
      _supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) updateSwapBadge(session.user.id);
      });
    });
  } else if (_supabase && typeof _supabase.channel === 'function') {
    // Real Supabase channel fallback
    const channel = _supabase.channel('public:db-sync');
    channel.on('postgres_changes', { event: '*', schema: 'public' }, (payload) => {
      onDataChange(payload);
      _supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) updateSwapBadge(session.user.id);
      });
    }).subscribe();
  }
}

// ── Escape HTML helper (shared) ───────────────────────────────
function escapeHtml(str = '') {
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ── DOM: Auth Page ────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  const loginForm    = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  if (!loginForm && !registerForm) return;

  redirectIfLoggedIn();

  // Tab switching
  document.querySelectorAll('.auth-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      document.querySelectorAll('.auth-tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.auth-form-section').forEach(s => s.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(`${target}-section`).classList.add('active');
    });
  });

  // Login submit
  if (loginForm) {
    loginForm.addEventListener('submit', async e => {
      e.preventDefault();
      const btn = loginForm.querySelector('[type="submit"]');
      btn.disabled = true; btn.textContent = 'Signing in…';
      try {
        await loginUser(
          document.getElementById('login-email').value.trim(),
          document.getElementById('login-password').value
        );
      } finally { btn.disabled = false; btn.textContent = 'Sign In →'; }
    });
  }

  // Register submit
  if (registerForm) {
    registerForm.addEventListener('submit', async e => {
      e.preventDefault();
      const btn = registerForm.querySelector('[type="submit"]');
      const password = document.getElementById('register-password').value;
      const confirm  = document.getElementById('register-confirm').value;

      if (password !== confirm) { showToast('Passwords do not match.', 'error'); return; }

      btn.disabled = true; btn.textContent = 'Creating account…';
      try {
        await registerUser(
          document.getElementById('register-name').value.trim(),
          document.getElementById('register-email').value.trim(),
          password
        );
      } finally { btn.disabled = false; btn.textContent = 'Create Account →'; }
    });
  }
});
