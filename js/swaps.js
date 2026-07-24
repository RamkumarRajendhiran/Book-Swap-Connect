// ============================================================
// SWAPS.JS — Swap Requests & Private Location Reveal (Supabase Realtime)
// ============================================================

let currentUser = null;
let activeTab   = 'incoming';

// ── Boot ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  requireAuth(async user => {
    currentUser = user;
    await loadNavbarUser();
    initTabs();
    await loadIncoming();
    initLogout();

    // Cross-tab real-time sync listener
    setupDataSync((event) => {
      if (!event.table || event.table === 'swaps' || event.table === 'books') {
        loadTab(activeTab);
      }
    });
  });
});

// ── Tabs ──────────────────────────────────────────────────────
function initTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeTab = btn.dataset.tab;
      await loadTab(activeTab);
    });
  });
}

async function loadTab(tab) {
  switch (tab) {
    case 'incoming': await loadIncoming(); break;
    case 'outgoing': await loadOutgoing(); break;
    case 'accepted': await loadAccepted(); break;
  }
}

// ── Incoming Requests ─────────────────────────────────────────
async function loadIncoming() {
  const container = document.getElementById('swaps-container');
  if (!container) return;

  const { data: swaps, error } = await _supabase
    .from('swaps')
    .select('*')
    .eq('owner_id', currentUser.id)
    .eq('status', 'pending')
    .order('created_at', { ascending: false });

  if (error) { container.innerHTML = emptyState('⚠️','Error','Could not load swaps.'); return; }

  if (!swaps || swaps.length === 0) {
    container.innerHTML = emptyState('📬','No Incoming Requests',
      'When someone wants one of your books, their request will appear here.');
    return;
  }

  container.innerHTML = '';
  swaps.forEach(s => container.appendChild(createIncomingCard(s)));
}

function createIncomingCard(swap) {
  const card = document.createElement('div');
  card.className = 'swap-card';
  card.id = `swap-${swap.id}`;
  const timeStr = swap.created_at ? timeAgo(new Date(swap.created_at)) : '';

  card.innerHTML = `
    <div class="swap-card-header">
      <div>
        <div style="font-weight:600;margin-bottom:4px">📖 ${escapeHtml(swap.book_title)}</div>
        <div class="text-sm text-muted">Requested by <strong>${escapeHtml(swap.requester_name)}</strong> · ${timeStr}</div>
      </div>
      <span class="badge badge-pending">Pending</span>
    </div>
    <div class="swap-actions">
      <button class="btn btn-success btn-sm" onclick="acceptSwap('${swap.id}')">✓ Accept</button>
      <button class="btn btn-danger btn-sm"  onclick="declineSwap('${swap.id}')">✕ Decline</button>
    </div>`;

  return card;
}

// ── Accept Swap → trigger location reveal ─────────────────────
async function acceptSwap(swapId) {
  const btn = document.querySelector(`#swap-${swapId} .btn-success`);
  if (btn) { btn.disabled = true; btn.textContent = 'Sharing location…'; }

  try {
    let ownerLocation = 'Local Reader Area';
    try {
      ownerLocation = await getApproxLocation();
    } catch (locErr) {
      console.warn('Geolocation failed/denied, offering prompt fallback:', locErr);
      const manual = prompt('Enter your city or area to share with your swap partner:', 'Local Reader Area');
      if (manual && manual.trim()) ownerLocation = manual.trim();
    }

    const { data: swapData, error: fetchErr } = await _supabase
      .from('swaps').select('book_id').eq('id', swapId).single();

    if (fetchErr) throw fetchErr;

    // Update swap status + owner location
    const { error } = await _supabase.from('swaps').update({
      status:         'accepted',
      owner_location: ownerLocation,
      accepted_at:    new Date().toISOString()
    }).eq('id', swapId);

    if (error) throw error;

    // Mark book unavailable & auto-decline other pending requests for this book
    if (swapData && swapData.book_id) {
      await _supabase.from('books').update({ available: false }).eq('id', swapData.book_id);
      
      try {
        await _supabase.from('swaps')
          .update({ status: 'declined' })
          .eq('book_id', swapData.book_id)
          .eq('status', 'pending')
          .neq('id', swapId);
      } catch (dErr) {
        console.warn('Could not auto-decline secondary pending swaps:', dErr);
      }
    }

    showToast('Swap accepted! Your location shared with the requester. 📍', 'success');
    await loadIncoming();
  } catch (err) {
    console.error(err);
    showToast('Failed to accept swap. Please try again.', 'error');
    if (btn) { btn.disabled = false; btn.textContent = '✓ Accept'; }
  }
}

// ── Decline Swap ──────────────────────────────────────────────
async function declineSwap(swapId) {
  if (!confirm('Decline this swap request?')) return;
  const { error } = await _supabase.from('swaps').update({ status: 'declined' }).eq('id', swapId);
  if (error) { showToast('Failed to decline.', 'error'); return; }
  showToast('Swap request declined.', 'info');
  await loadIncoming();
}

// ── Outgoing Requests ─────────────────────────────────────────
async function loadOutgoing() {
  const container = document.getElementById('swaps-container');
  if (!container) return;

  const { data: swaps, error } = await _supabase
    .from('swaps')
    .select('*')
    .eq('requester_id', currentUser.id)
    .eq('status', 'pending')
    .order('created_at', { ascending: false });

  if (error) { container.innerHTML = emptyState('⚠️','Error','Could not load swaps.'); return; }

  if (!swaps || swaps.length === 0) {
    container.innerHTML = emptyState('📮','No Outgoing Requests','Your pending swap requests will appear here.');
    return;
  }

  container.innerHTML = '';
  swaps.forEach(s => container.appendChild(createOutgoingCard(s)));
}

function createOutgoingCard(swap) {
  const card = document.createElement('div');
  card.className = 'swap-card';
  card.id = `swap-${swap.id}`;
  const timeStr = swap.created_at ? timeAgo(new Date(swap.created_at)) : '';

  card.innerHTML = `
    <div class="swap-card-header">
      <div>
        <div style="font-weight:600;margin-bottom:4px">📖 ${escapeHtml(swap.book_title)}</div>
        <div class="text-sm text-muted">Sent to book owner · ${timeStr}</div>
      </div>
      <span class="badge badge-pending">Awaiting Response</span>
    </div>
    <div class="swap-actions">
      <button class="btn btn-ghost btn-sm" onclick="cancelSwap('${swap.id}')">✕ Cancel Request</button>
    </div>`;

  return card;
}

async function cancelSwap(swapId) {
  if (!confirm('Cancel this swap request?')) return;
  const { error } = await _supabase.from('swaps').delete().eq('id', swapId).eq('requester_id', currentUser.id);
  if (error) { showToast('Failed to cancel.', 'error'); return; }
  showToast('Request cancelled.', 'info');
  await loadOutgoing();
}

// ── Accepted Swaps (location reveal) ─────────────────────────
async function loadAccepted() {
  const container = document.getElementById('swaps-container');
  if (!container) return;

  // Fetch swaps where user is owner OR requester
  const [ownerResult, requesterResult] = await Promise.all([
    _supabase.from('swaps').select('*').eq('owner_id', currentUser.id).eq('status', 'accepted').order('accepted_at', { ascending: false }),
    _supabase.from('swaps').select('*').eq('requester_id', currentUser.id).eq('status', 'accepted').order('accepted_at', { ascending: false })
  ]);

  const all = [
    ...(ownerResult.data || []),
    ...(requesterResult.data || [])
  ].sort((a, b) => new Date(b.accepted_at || 0) - new Date(a.accepted_at || 0));

  if (all.length === 0) {
    container.innerHTML = emptyState('🤝','No Accepted Swaps Yet','Accepted swap requests with location details will appear here.');
    return;
  }

  container.innerHTML = '';
  all.forEach(swap => {
    const isOwner = swap.owner_id === currentUser.id;
    container.appendChild(createAcceptedCard(swap, isOwner));
  });
}

function createAcceptedCard(swap, isOwner) {
  const card = document.createElement('div');
  card.className = 'swap-card';

  const myLocation    = isOwner ? swap.owner_location     : swap.requester_location;
  const theirLocation = isOwner ? swap.requester_location : swap.owner_location;
  const theirName     = isOwner ? swap.requester_name     : 'Book Owner';
  const timeStr       = swap.accepted_at ? timeAgo(new Date(swap.accepted_at)) : '';

  // Show location-share prompt if requester hasn't shared yet
  const locationPrompt = (!swap.requester_location && !isOwner)
    ? `<button class="btn btn-amber btn-sm" onclick="shareMyLocation('${swap.id}')">📍 Share My Location to Connect</button>`
    : '';

  card.innerHTML = `
    <div class="swap-card-header">
      <div>
        <div style="font-weight:600;margin-bottom:4px">📖 ${escapeHtml(swap.book_title)}</div>
        <div class="text-sm text-muted">
          ${isOwner ? 'Requested by' : 'Offered by'}
          <strong>${escapeHtml(theirName)}</strong> · Accepted ${timeStr}
        </div>
      </div>
      <span class="badge badge-accepted">✓ Accepted</span>
    </div>

    <div class="location-reveal-card">
      <div style="font-size:0.78rem;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:var(--emerald);margin-bottom:8px">
        📍 Exchange Locations
      </div>

      <div class="location-item">
        <div class="location-icon">🏠</div>
        <div>
          <div class="text-xs text-muted">Your Area</div>
          <div style="font-weight:500">${myLocation || '—'}</div>
        </div>
      </div>

      <div class="location-item">
        <div class="location-icon" style="background:rgba(99,102,241,0.2);color:var(--indigo-light)">📌</div>
        <div>
          <div class="text-xs text-muted">${escapeHtml(theirName)}'s Area</div>
          <div style="font-weight:500">${theirLocation || 'Waiting for them to share…'}</div>
        </div>
      </div>

      ${locationPrompt}

      <div style="font-size:0.72rem;color:var(--text-muted);margin-top:8px;padding-top:8px;border-top:1px solid var(--glass-border)">
        🔒 Only visible to you and ${escapeHtml(theirName)} — no other users can see this.
      </div>
    </div>`;

  return card;
}

// ── Requester shares location after acceptance ────────────────
async function shareMyLocation(swapId) {
  const btn = document.querySelector(`button[onclick="shareMyLocation('${swapId}')"]`);
  if (btn) { btn.disabled = true; btn.textContent = 'Getting location…'; }

  try {
    let location = 'Local Reader Area';
    try {
      location = await getApproxLocation();
    } catch (locErr) {
      console.warn('Geolocation failed/denied, offering prompt fallback:', locErr);
      const manual = prompt('Enter your city or area to share:', 'Local Reader Area');
      if (manual && manual.trim()) location = manual.trim();
    }

    const { error } = await _supabase.from('swaps').update({ requester_location: location }).eq('id', swapId);
    if (error) throw error;
    showToast('Your location has been shared! 📍', 'success');
    await loadAccepted();
  } catch (err) {
    console.error(err);
    showToast('Could not share location. Try again.', 'error');
    if (btn) { btn.disabled = false; btn.textContent = '📍 Share My Location to Connect'; }
  }
}

// ── City-Level Geolocation ────────────────────────────────────
function getApproxLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation not supported.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async pos => {
        const { latitude, longitude } = pos.coords;
        try {
          const res  = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&zoom=10`,
            { headers: { 'Accept-Language': 'en' } }
          );
          const data = await res.json();
          const a    = data.address || {};
          const city = a.city || a.town || a.village || a.county || 'Unknown area';
          const state   = a.state || '';
          const country = a.country_code ? a.country_code.toUpperCase() : '';
          resolve(`${city}${state ? ', ' + state : ''}${country ? ' (' + country + ')' : ''}`);
        } catch {
          resolve(`~${latitude.toFixed(1)}°N, ${longitude.toFixed(1)}°E`);
        }
      },
      err => {
        const e = new Error(err.message);
        e.code = 'LOCATION_DENIED';
        reject(e);
      },
      { timeout: 10000, maximumAge: 300000 }
    );
  });
}

// ── Helpers ───────────────────────────────────────────────────
function emptyState(icon, title, desc) {
  return `<div class="empty-state"><div class="empty-icon">${icon}</div><h3>${title}</h3><p class="text-muted mt-8">${desc}</p></div>`;
}

function timeAgo(date) {
  const diff = (Date.now() - date.getTime()) / 1000;
  if (diff < 60)    return 'just now';
  if (diff < 3600)  return `${Math.floor(diff/60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff/3600)}h ago`;
  return `${Math.floor(diff/86400)}d ago`;
}

function initLogout() {
  document.querySelectorAll('#logout-btn, #mobile-logout-btn').forEach(btn => {
    btn.addEventListener('click', logoutUser);
  });
}
