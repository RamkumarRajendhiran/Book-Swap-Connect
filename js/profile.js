// ============================================================
// PROFILE.JS — User Profile Management (Supabase)
// ============================================================

let currentUser = null;

// ── Boot ──────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  requireAuth(async user => {
    currentUser = user;
    await loadNavbarUser();
    await loadProfile();
    initAvatarUpload();
    initProfileForm();
    await loadMyStats();
    initLogout();
  });
});

// ── Load Profile ──────────────────────────────────────────────
async function loadProfile() {
  const { data: profile, error } = await _supabase
    .from('profiles')
    .select('*')
    .eq('id', currentUser.id)
    .single();

  if (error) { showToast('Failed to load profile.', 'error'); return; }

  const name = (profile && profile.display_name) || '';
  const bio  = (profile && profile.bio)          || '';
  const avatarUrl = (profile && profile.avatar_url) || '';

  // Avatar
  const avatarImg  = document.getElementById('profile-avatar');
  const avatarPlch = document.getElementById('profile-avatar-placeholder');

  if (avatarUrl) {
    avatarImg.src            = avatarUrl;
    avatarImg.style.display  = 'block';
    avatarPlch.style.display = 'none';
  } else {
    avatarImg.style.display  = 'none';
    avatarPlch.textContent   = name.charAt(0).toUpperCase() || '?';
    avatarPlch.style.display = 'flex';
  }

  document.getElementById('profile-display-name').textContent = name  || 'No name set';
  document.getElementById('profile-email').textContent        = currentUser.email || '';
  document.getElementById('profile-bio-display').textContent  = bio   || 'No bio yet.';

  if (profile && profile.created_at) {
    const d = new Date(profile.created_at);
    document.getElementById('joined-date').textContent =
      'Joined ' + d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  }

  // Pre-fill form
  document.getElementById('edit-name').value = name;
  document.getElementById('edit-bio').value  = bio;
}

// ── Stats ─────────────────────────────────────────────────────
async function loadMyStats() {
  try {
    const [booksRes, swapsOwnerRes, swapsReqRes, reqRes] = await Promise.all([
      _supabase.from('books').select('*', { count: 'exact', head: true }).eq('owner_id', currentUser.id),
      _supabase.from('swaps').select('*', { count: 'exact', head: true }).eq('owner_id', currentUser.id).eq('status', 'accepted'),
      _supabase.from('swaps').select('*', { count: 'exact', head: true }).eq('requester_id', currentUser.id).eq('status', 'accepted'),
      _supabase.from('swaps').select('*', { count: 'exact', head: true }).eq('requester_id', currentUser.id)
    ]);

    const totalSwaps = (swapsOwnerRes.count || 0) + (swapsReqRes.count || 0);

    document.getElementById('stat-books').textContent    = booksRes.count ?? 0;
    document.getElementById('stat-swaps').textContent    = totalSwaps;
    document.getElementById('stat-requests').textContent = reqRes.count   ?? 0;
  } catch (e) {
    console.error('Failed to load stats:', e);
  }
}

// ── Avatar Upload ─────────────────────────────────────────────
function initAvatarUpload() {
  const fileInput = document.getElementById('avatar-file-input');
  const editBtn   = document.getElementById('avatar-edit-btn');

  editBtn.addEventListener('click', () => fileInput.click());

  fileInput.addEventListener('change', async () => {
    const file = fileInput.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { showToast('Please select an image file.', 'error'); return; }

    // Show instant preview
    const reader = new FileReader();
    reader.onload = e => {
      const avatarImg  = document.getElementById('profile-avatar');
      const avatarPlch = document.getElementById('profile-avatar-placeholder');
      avatarImg.src            = e.target.result;
      avatarImg.style.display  = 'block';
      avatarPlch.style.display = 'none';
    };
    reader.readAsDataURL(file);

    try {
      const ext  = file.name.split('.').pop();
      const path = `${currentUser.id}/avatar.${ext}`;

      const { error: uploadErr } = await _supabase.storage
        .from('avatars')
        .upload(path, file, { upsert: true });

      if (uploadErr) throw uploadErr;

      const { data: { publicUrl } } = _supabase.storage.from('avatars').getPublicUrl(path);

      await _supabase.from('profiles').update({ avatar_url: publicUrl }).eq('id', currentUser.id);
      showToast('Profile photo updated! ✨', 'success');
    } catch (err) {
      console.error(err);
      showToast('Failed to upload avatar.', 'error');
    }
  });
}

// ── Profile Form ──────────────────────────────────────────────
function initProfileForm() {
  const editSection = document.getElementById('edit-section');
  const viewSection = document.getElementById('view-section');
  const editBtn     = document.getElementById('edit-profile-btn');
  const cancelBtn   = document.getElementById('cancel-edit-btn');
  const form        = document.getElementById('profile-form');

  editBtn.addEventListener('click', () => {
    viewSection.style.display  = 'none';
    editSection.style.display  = 'flex';
    editBtn.style.display      = 'none';
  });

  cancelBtn.addEventListener('click', () => {
    editSection.style.display = 'none';
    viewSection.style.display = 'flex';
    editBtn.style.display     = 'inline-flex';
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const saveBtn = form.querySelector('[type="submit"]');
    saveBtn.disabled = true; saveBtn.textContent = 'Saving…';

    const name = document.getElementById('edit-name').value.trim();
    const bio  = document.getElementById('edit-bio').value.trim();

    const { error } = await _supabase
      .from('profiles')
      .update({ display_name: name, bio })
      .eq('id', currentUser.id);

    if (error) {
      showToast('Failed to save profile.', 'error');
    } else {
      // Sync display name to user's books & swaps tables
      try {
        await Promise.all([
          _supabase.from('books').update({ owner_name: name }).eq('owner_id', currentUser.id),
          _supabase.from('swaps').update({ requester_name: name }).eq('requester_id', currentUser.id)
        ]);
      } catch (sErr) {
        console.warn('Could not cascade profile name update:', sErr);
      }

      document.getElementById('profile-display-name').textContent = name || 'No name set';
      document.getElementById('profile-bio-display').textContent  = bio  || 'No bio yet.';
      editSection.style.display = 'none';
      viewSection.style.display = 'flex';
      editBtn.style.display     = 'inline-flex';
      showToast('Profile updated! 🎉', 'success');
    }

    saveBtn.disabled = false; saveBtn.textContent = 'Save Changes';
  });
}

// ── Logout ────────────────────────────────────────────────────
function initLogout() {
  const btn = document.getElementById('logout-btn');
  if (btn) btn.addEventListener('click', logoutUser);
}
