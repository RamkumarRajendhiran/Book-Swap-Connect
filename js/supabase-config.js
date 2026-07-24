// ============================================================
// SUPABASE CONFIGURATION — Book Swap Connect
// ============================================================
// SETUP: Replace the two placeholder values below with your
// Supabase project URL and anon key (see README.md Step 1).
// No billing required — Supabase is completely free to start.

const SUPABASE_URL  = 'https://czsuaddpejvchwejiobx.supabase.co';
const SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN6c3VhZGRwZWp2Y2h3ZWppb2J4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ4NjIzMTAsImV4cCI6MjA3OTIxOTEzNn0.lO5cdIS7PS3d_RdEwB8RSiX6DD4W2cJmu5mP5OV8RDg';


// Cross-tab real-time broadcast channel for Mock mode
const syncChannel = (typeof BroadcastChannel !== 'undefined')
  ? new BroadcastChannel('book_swap_connect_sync')
  : null;

const syncListeners = new Set();

function notifySync(table, action = 'change') {
  const eventData = { table, action, timestamp: Date.now() };
  if (syncChannel) {
    try { syncChannel.postMessage(eventData); } catch (e) { /* fallback */ }
  }
  // Local storage trigger for cross-window fallback
  try {
    localStorage.setItem('mock_last_sync_event', JSON.stringify(eventData));
  } catch (e) {}
  
  // Notify internal listeners in the current tab
  syncListeners.forEach(cb => {
    try { cb(eventData); } catch (err) { console.error('Sync listener error:', err); }
  });
}

if (syncChannel) {
  syncChannel.onmessage = (event) => {
    syncListeners.forEach(cb => {
      try { cb(event.data); } catch (err) { console.error('Sync listener error:', err); }
    });
  };
}

window.addEventListener('storage', (e) => {
  if (e.key === 'mock_last_sync_event' && e.newValue) {
    try {
      const data = JSON.parse(e.newValue);
      syncListeners.forEach(cb => cb(data));
    } catch (err) {}
  }
});

// ============================================================
// MOCK CLIENT FALLBACK (Multi-tab & Multi-user compatible)
// ============================================================
class MockSupabaseClient {
  constructor() {
    this.storage = {
      from: (bucket) => ({
        upload: async (filePath, file) => {
          console.log(`[Mock Storage] Uploading file to bucket '${bucket}': ${filePath}`);
          return new Promise((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              try {
                localStorage.setItem(`mock_storage_${bucket}_${filePath}`, reader.result);
              } catch (e) {
                console.warn('[Mock Storage] Storage limit reached, using fallback preview.');
              }
              resolve({ data: { path: filePath }, error: null });
            };
            reader.readAsDataURL(file);
          });
        },
        remove: async (paths) => {
          console.log(`[Mock Storage] Removing files from bucket '${bucket}':`, paths);
          paths.forEach(p => localStorage.removeItem(`mock_storage_${bucket}_${p}`));
          return { error: null };
        },
        getPublicUrl: (filePath) => {
          const stored = localStorage.getItem(`mock_storage_${bucket}_${filePath}`);
          return { data: { publicUrl: stored || 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=150' } };
        }
      })
    };

    this.auth = {
      onAuthStateChangeCallbacks: [],
      
      getSession: async () => {
        // Tab-isolated session via sessionStorage first, fallback to localStorage
        let sessionUser = JSON.parse(sessionStorage.getItem('mock_session_user') || 'null');
        if (!sessionUser) {
          sessionUser = JSON.parse(localStorage.getItem('mock_session_user') || 'null');
          if (sessionUser) {
            sessionStorage.setItem('mock_session_user', JSON.stringify(sessionUser));
          }
        }
        return { data: { session: sessionUser ? { user: sessionUser } : null }, error: null };
      },
      
      signUp: async ({ email, password, options }) => {
        const users = JSON.parse(localStorage.getItem('mock_users') || '[]');
        if (users.some(u => u.email === email)) {
          return { data: { user: null }, error: { message: 'already registered' } };
        }
        const newUser = {
          id: 'user_' + Math.random().toString(36).substr(2, 9),
          email,
          user_metadata: options?.data || {}
        };
        users.push({ ...newUser, password });
        localStorage.setItem('mock_users', JSON.stringify(users));
        
        // Save session per tab & update localStorage for fallback
        sessionStorage.setItem('mock_session_user', JSON.stringify(newUser));
        localStorage.setItem('mock_session_user', JSON.stringify(newUser));
        
        // Notify callbacks
        this.auth.onAuthStateChangeCallbacks.forEach(cb => cb('SIGNED_IN', { user: newUser }));
        return { data: { user: newUser }, error: null };
      },

      signInWithPassword: async ({ email, password }) => {
        const users = JSON.parse(localStorage.getItem('mock_users') || '[]');
        const user = users.find(u => u.email === email && u.password === password);
        if (!user) {
          return { data: { session: null }, error: { message: 'Invalid login credentials' } };
        }
        const sessionUser = { id: user.id, email: user.email, user_metadata: user.user_metadata };
        sessionStorage.setItem('mock_session_user', JSON.stringify(sessionUser));
        localStorage.setItem('mock_session_user', JSON.stringify(sessionUser));
        
        // Notify callbacks
        this.auth.onAuthStateChangeCallbacks.forEach(cb => cb('SIGNED_IN', { user: sessionUser }));
        return { data: { session: { user: sessionUser } }, error: null };
      },

      signOut: async () => {
        sessionStorage.removeItem('mock_session_user');
        localStorage.removeItem('mock_session_user');
        this.auth.onAuthStateChangeCallbacks.forEach(cb => cb('SIGNED_OUT', null));
        return { error: null };
      },

      onAuthStateChange: (callback) => {
        this.auth.onAuthStateChangeCallbacks.push(callback);
        let sessionUser = JSON.parse(sessionStorage.getItem('mock_session_user') || 'null');
        if (!sessionUser) {
          sessionUser = JSON.parse(localStorage.getItem('mock_session_user') || 'null');
        }
        callback(sessionUser ? 'SIGNED_IN' : 'SIGNED_OUT', sessionUser ? { user: sessionUser } : null);
        return { data: { subscription: { unsubscribe: () => {
          this.auth.onAuthStateChangeCallbacks = this.auth.onAuthStateChangeCallbacks.filter(cb => cb !== callback);
        } } } };
      }
    };
  }

  from(table) {
    return new MockQueryBuilder(table);
  }

  // Helper method to subscribe to real-time changes
  onSync(callback) {
    syncListeners.add(callback);
    return () => syncListeners.delete(callback);
  }

  channel(name) {
    return {
      on: (event, filter, callback) => {
        this.onSync((data) => {
          if (!filter.table || data.table === filter.table || filter.table === '*') {
            callback(data);
          }
        });
        return this;
      },
      subscribe: () => this
    };
  }
}

class MockQueryBuilder {
  constructor(table) {
    this.table = table;
    this.filters = [];
    this.sorts = [];
    this.isSingle = false;
    this.limitVal = null;
    this.countOnly = false;
    this.headOnly = false;
  }

  _getData() {
    let data = JSON.parse(localStorage.getItem(`mock_table_${this.table}`) || '[]');
    
    // Seed initial books if empty
    if (this.table === 'books' && data.length === 0) {
      data = [
        {
          id: 'book_1',
          owner_id: 'user_dummy1',
          owner_name: 'Sarah Jenkins',
          title: 'The Midnight Library',
          author: 'Matt Haig',
          genre: 'fiction',
          cover_url: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400',
          available: true,
          created_at: new Date(Date.now() - 3600000 * 24 * 2).toISOString()
        },
        {
          id: 'book_2',
          owner_id: 'user_dummy2',
          owner_name: 'Alex Martinez',
          title: 'Atomic Habits',
          author: 'James Clear',
          genre: 'self-help',
          cover_url: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?w=400',
          available: true,
          created_at: new Date(Date.now() - 3600000 * 12).toISOString()
        },
        {
          id: 'book_3',
          owner_id: 'user_dummy3',
          owner_name: 'Emily Watson',
          title: 'Educated',
          author: 'Tara Westover',
          genre: 'biography',
          cover_url: 'https://images.unsplash.com/photo-1531988042231-d39a9cc12a9a?w=400',
          available: true,
          created_at: new Date(Date.now() - 3600000 * 2).toISOString()
        }
      ];
      localStorage.setItem(`mock_table_${this.table}`, JSON.stringify(data));
    }

    // Seed dummy profiles if empty
    if (this.table === 'profiles' && data.length === 0) {
      data = [
        { id: 'user_dummy1', display_name: 'Sarah Jenkins', email: 'sarah@example.com', bio: 'Avid fiction reader and book collector.', avatar_url: '', created_at: new Date().toISOString() },
        { id: 'user_dummy2', display_name: 'Alex Martinez', email: 'alex@example.com', bio: 'Lover of non-fiction and science books.', avatar_url: '', created_at: new Date().toISOString() },
        { id: 'user_dummy3', display_name: 'Emily Watson', email: 'emily@example.com', bio: 'Biographies, memoirs, and mystery fan.', avatar_url: '', created_at: new Date().toISOString() }
      ];
      localStorage.setItem(`mock_table_${this.table}`, JSON.stringify(data));
    }

    return data;
  }

  _saveData(data) {
    localStorage.setItem(`mock_table_${this.table}`, JSON.stringify(data));
    notifySync(this.table);
  }

  select(columns = '*', options = {}) {
    if (options.count) this.countOnly = true;
    if (options.head)  this.headOnly  = true;
    return this;
  }

  insert(rows) {
    const data = this._getData();
    const rowsArray = Array.isArray(rows) ? rows : [rows];
    const inserted = [];
    for (const r of rowsArray) {
      const newRow = {
        id: r.id || 'id_' + Math.random().toString(36).substr(2, 9),
        created_at: new Date().toISOString(),
        ...r
      };
      data.push(newRow);
      inserted.push(newRow);
    }
    this._saveData(data);
    
    const result = { data: Array.isArray(rows) ? inserted : inserted[0], error: null };
    return Promise.resolve(result);
  }

  update(values) {
    this.executeAction = () => {
      let currentData = this._getData();
      let updatedRows = [];
      currentData = currentData.map(row => {
        let match = true;
        for (const filter of this.filters) {
          if (filter.type === 'neq') {
            if (row[filter.column] === filter.value) match = false;
          } else {
            if (row[filter.column] !== filter.value) match = false;
          }
        }
        if (match) {
          const updated = { ...row, ...values };
          updatedRows.push(updated);
          return updated;
        }
        return row;
      });
      this._saveData(currentData);
      return { data: this.isSingle ? (updatedRows[0] || null) : updatedRows, error: null };
    };
    return this;
  }

  delete() {
    this.executeAction = () => {
      let currentData = this._getData();
      let remaining = [];
      let deleted = [];
      for (const row of currentData) {
        let match = true;
        for (const filter of this.filters) {
          if (filter.type === 'neq') {
            if (row[filter.column] === filter.value) match = false;
          } else {
            if (row[filter.column] !== filter.value) match = false;
          }
        }
        if (match) {
          deleted.push(row);
        } else {
          remaining.push(row);
        }
      }
      this._saveData(remaining);
      return { data: deleted, error: null };
    };
    return this;
  }

  eq(column, value) {
    this.filters.push({ column, value });
    return this;
  }

  neq(column, value) {
    this.filters.push({ column, value, type: 'neq' });
    return this;
  }

  order(column, options = {}) {
    this.sorts.push({ column, ascending: options.ascending !== false });
    return this;
  }

  single() {
    this.isSingle = true;
    return this;
  }

  limit(val) {
    this.limitVal = val;
    return this;
  }

  async then(onfulfilled, onrejected) {
    try {
      let result;
      if (this.executeAction) {
        result = this.executeAction();
      } else {
        let data = this._getData();

        // Apply filters
        for (const filter of this.filters) {
          if (filter.type === 'neq') {
            data = data.filter(row => row[filter.column] !== filter.value);
          } else {
            data = data.filter(row => row[filter.column] === filter.value);
          }
        }

        // Apply sorts
        for (const sort of this.sorts) {
          data.sort((a, b) => {
            let valA = a[sort.column];
            let valB = b[sort.column];
            if (valA === undefined || valB === undefined) return 0;
            
            // Try parsing dates if ISO string
            const dateA = Date.parse(valA);
            const dateB = Date.parse(valB);
            if (!isNaN(dateA) && !isNaN(dateB)) {
              return sort.ascending ? dateA - dateB : dateB - dateA;
            }

            if (typeof valA === 'string') {
              return sort.ascending ? valA.localeCompare(valB) : valB.localeCompare(valA);
            }
            return sort.ascending ? valA - valB : valB - valA;
          });
        }

        const count = data.length;

        if (this.isSingle) {
          data = data.length > 0 ? data[0] : null;
        } else if (this.limitVal !== null) {
          data = data.slice(0, this.limitVal);
        }

        result = {
          data: (this.countOnly && this.headOnly) ? null : data,
          error: null,
          count: count
        };
      }

      return onfulfilled ? onfulfilled(result) : result;
    } catch (err) {
      if (onrejected) return onrejected(err);
      throw err;
    }
  }
}

// ── Smart Client Wrapper (Auto-fallback on Network / Fetch Errors) ─
class SmartSupabaseClient {
  constructor(realClient, mockClient) {
    this.realClient = realClient;
    this.mockClient = mockClient;
    this.useMock = false;
    this.realChannel = null;
    this.realListeners = new Set();

    this.auth = {
      getSession: async () => {
        if (this.useMock) return this.mockClient.auth.getSession();
        try {
          const res = await this.realClient.auth.getSession();
          if (res && res.data && res.data.session) return res;

          // Backup check from sessionStorage if localStorage was isolated (e.g. file:// protocol)
          try {
            const backupSession = JSON.parse(sessionStorage.getItem('sb_active_session') || 'null');
            if (backupSession && backupSession.user) {
              return { data: { session: backupSession }, error: null };
            }
          } catch (e) {}

          if (res && res.error && this._isNetworkError(res.error)) {
            this._enableMockFallback();
            return this.mockClient.auth.getSession();
          }
          return res;
        } catch (e) {
          if (this._isNetworkError(e)) {
            this._enableMockFallback();
            return this.mockClient.auth.getSession();
          }
          return { data: { session: null }, error: e };
        }
      },
      signUp: async (args) => {
        if (this.useMock) return this.mockClient.auth.signUp(args);
        try {
          const res = await this.realClient.auth.signUp(args);
          if (res && res.data && res.data.session) {
            try { sessionStorage.setItem('sb_active_session', JSON.stringify(res.data.session)); } catch (e) {}
          }
          if (res && res.error && this._isNetworkError(res.error)) {
            this._enableMockFallback();
            return this.mockClient.auth.signUp(args);
          }
          return res;
        } catch (e) {
          if (this._isNetworkError(e)) {
            this._enableMockFallback();
            return this.mockClient.auth.signUp(args);
          }
          return { data: { user: null }, error: e };
        }
      },
      signInWithPassword: async (args) => {
        if (this.useMock) return this.mockClient.auth.signInWithPassword(args);
        try {
          const res = await this.realClient.auth.signInWithPassword(args);
          if (res && res.data && res.data.session) {
            try { sessionStorage.setItem('sb_active_session', JSON.stringify(res.data.session)); } catch (e) {}
          }
          if (res && res.error && this._isNetworkError(res.error)) {
            this._enableMockFallback();
            return this.mockClient.auth.signInWithPassword(args);
          }
          return res;
        } catch (e) {
          if (this._isNetworkError(e)) {
            this._enableMockFallback();
            return this.mockClient.auth.signInWithPassword(args);
          }
          return { data: { session: null }, error: e };
        }
      },
      signOut: async () => {
        try { sessionStorage.removeItem('sb_active_session'); } catch (e) {}
        if (this.useMock) return this.mockClient.auth.signOut();
        try {
          return await this.realClient.auth.signOut();
        } catch (e) {
          return this.mockClient.auth.signOut();
        }
      },
      onAuthStateChange: (cb) => {
        if (this.useMock) return this.mockClient.auth.onAuthStateChange(cb);
        try {
          return this.realClient.auth.onAuthStateChange(cb);
        } catch (e) {
          return this.mockClient.auth.onAuthStateChange(cb);
        }
      }
    };

    this.storage = {
      from: (bucket) => {
        if (this.useMock) return this.mockClient.storage.from(bucket);
        return this.realClient.storage.from(bucket);
      }
    };
  }

  _isNetworkError(err) {
    if (!err) return false;
    const msg = (err.message || String(err)).toLowerCase();
    return msg.includes('failed to fetch') || msg.includes('network') || msg.includes('fetch failed') || msg.includes('load failed');
  }

  _enableMockFallback() {
    if (!this.useMock) {
      console.warn("⚠️ Cloud database network request failed (unreachable project URL). Falling back to Local Mock Mode.");
      this.useMock = true;
    }
  }

  from(table) {
    if (this.useMock) return this.mockClient.from(table);
    let query;
    try {
      query = this.realClient.from(table);
    } catch (e) {
      this._enableMockFallback();
      return this.mockClient.from(table);
    }
    const originalThen = query.then.bind(query);
    query.then = (onfulfilled, onrejected) => {
      return originalThen(
        (res) => {
          if (res && res.error && this._isNetworkError(res.error)) {
            this._enableMockFallback();
            return this.mockClient.from(table).then(onfulfilled, onrejected);
          }
          return onfulfilled ? onfulfilled(res) : res;
        },
        (err) => {
          if (this._isNetworkError(err)) {
            this._enableMockFallback();
            return this.mockClient.from(table).then(onfulfilled, onrejected);
          }
          if (onrejected) return onrejected(err);
          throw err;
        }
      );
    };
    return query;
  }

  onSync(cb) {
    if (this.useMock) return this.mockClient.onSync(cb);

    this.realListeners.add(cb);
    if (!this.realChannel) {
      try {
        this.realChannel = this.realClient.channel('public:db-sync')
          .on('postgres_changes', { event: '*', schema: 'public' }, (payload) => {
            const eventData = { table: payload.table, action: payload.eventType, payload };
            this.realListeners.forEach(listener => {
              try { listener(eventData); } catch (err) { console.error('Sync listener error:', err); }
            });
          })
          .subscribe();
      } catch (err) {
        console.warn('Realtime channel subscription failed, falling back to mock sync:', err);
      }
    }
    return () => {
      this.realListeners.delete(cb);
    };
  }

  channel(name) {
    if (this.useMock) return this.mockClient.channel(name);
    try {
      return this.realClient.channel(name);
    } catch (e) {
      return this.mockClient.channel(name);
    }
  }
}

// ── Client Initialization / Fallback ────────────────────────────────
let _supabase;
const mockClient = new MockSupabaseClient();
const isPlaceholder = !SUPABASE_URL || 
                      SUPABASE_URL === 'YOUR_SUPABASE_URL' || 
                      !SUPABASE_ANON || 
                      SUPABASE_ANON === 'YOUR_SUPABASE_ANON_KEY';

if (isPlaceholder) {
  console.warn("⚠️ Using Mock/LocalStorage Mode with cross-tab sync. Configure your active Supabase keys in js/supabase-config.js to link a real cloud database.");
  _supabase = mockClient;
} else {
  try {
    const realClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON);
    _supabase = new SmartSupabaseClient(realClient, mockClient);
  } catch (e) {
    console.error("Failed to initialize Supabase. Falling back to Mock client.", e);
    _supabase = mockClient;
  }
}



