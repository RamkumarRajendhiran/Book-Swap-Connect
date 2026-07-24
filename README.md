# 📚 Book Swap Connect

A privacy-first book exchange platform built with **Supabase** (no billing required!).
List your books, discover readers near you, and arrange private swaps — your location is **only revealed to your swap partner**, never to anyone else.

---

## 🚀 Setup Guide (~10 minutes, completely free)

### Step 1 — Create a Supabase Project

1. Go to **[supabase.com](https://supabase.com)** and click **Start your project**
2. Sign up with GitHub (recommended) or email — **no billing info needed**
3. Click **"New project"**, fill in:
   - **Name**: `book-swap-connect` (or anything you like)
   - **Database Password**: set a strong password (save it!)
   - **Region**: pick the closest to you
4. Click **Create new project** and wait ~1 minute for it to initialize

---

### Step 2 — Create the Database Tables

1. In your Supabase project, go to **SQL Editor** (left sidebar)
2. Click **"+ New query"** and paste the entire SQL block below, then click **Run**:

```sql
-- Profiles table (one row per user)
create table profiles (
  id           uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  email        text,
  bio          text default '',
  avatar_url   text default '',
  created_at   timestamptz default now()
);

-- Books table
create table books (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid references profiles(id) on delete cascade not null,
  owner_name text,
  title      text not null,
  author     text default '',
  genre      text default 'other',
  cover_url  text default '',
  available  boolean default true,
  created_at timestamptz default now()
);

-- Swaps table
create table swaps (
  id                 uuid primary key default gen_random_uuid(),
  requester_id       uuid references profiles(id) on delete cascade not null,
  requester_name     text,
  book_id            uuid references books(id) on delete cascade not null,
  book_title         text,
  owner_id           uuid references profiles(id) on delete cascade not null,
  status             text default 'pending',   -- pending | accepted | declined
  owner_location     text,
  requester_location text,
  accepted_at        timestamptz,
  created_at         timestamptz default now()
);

-- Row Level Security (RLS) — important for privacy!
alter table profiles enable row level security;
alter table books    enable row level security;
alter table swaps    enable row level security;

-- Profiles: anyone logged in can read; only self can write
create policy "profiles_read"  on profiles for select using (auth.role() = 'authenticated');
create policy "profiles_write" on profiles for insert with check (auth.uid() = id);
create policy "profiles_update" on profiles for update using (auth.uid() = id);

-- Books: anyone logged in can read; only owner can write
create policy "books_read"   on books for select using (auth.role() = 'authenticated');
create policy "books_insert" on books for insert with check (auth.uid() = owner_id);
create policy "books_update" on books for update using (auth.uid() = owner_id);
create policy "books_delete" on books for delete using (auth.uid() = owner_id);

-- Swaps: only the two parties involved can read
create policy "swaps_read" on swaps for select
  using (auth.uid() = requester_id or auth.uid() = owner_id);
create policy "swaps_insert" on swaps for insert
  with check (auth.uid() = requester_id);
create policy "swaps_update" on swaps for update
  using (auth.uid() = requester_id or auth.uid() = owner_id);
create policy "swaps_delete" on swaps for delete
  using (auth.uid() = requester_id or auth.uid() = owner_id);
```

---

### Step 3 — Create Storage Buckets

1. In Supabase, go to **Storage** (left sidebar)
2. Click **"+ New bucket"**:
   - Name: `covers` — toggle **Public bucket** ON → Create
3. Click **"+ New bucket"** again:
   - Name: `avatars` — toggle **Public bucket** ON → Create

Then go to **Storage → Policies** and add policies for both buckets:

**For `covers` bucket:**
- `SELECT` (read): authenticated users
- `INSERT` (upload): `(auth.uid()::text) = (storage.foldername(name))[1]`

**For `avatars` bucket:**
- `SELECT` (read): authenticated users
- `INSERT`/`UPDATE` (upload): `(auth.uid()::text) = (storage.foldername(name))[1]`

> **Shortcut**: You can also paste the following SQL in the SQL Editor for storage policies:

```sql
-- Allow authenticated users to read covers
create policy "covers_read" on storage.objects for select
  using (bucket_id = 'covers' and auth.role() = 'authenticated');

-- Allow users to upload their own covers
create policy "covers_insert" on storage.objects for insert
  with check (bucket_id = 'covers' and auth.uid()::text = (storage.foldername(name))[1]);

-- Allow users to delete their own covers
create policy "covers_delete" on storage.objects for delete
  using (bucket_id = 'covers' and auth.uid()::text = (storage.foldername(name))[1]);

-- Avatar policies (same pattern)
create policy "avatars_read" on storage.objects for select
  using (bucket_id = 'avatars' and auth.role() = 'authenticated');

create policy "avatars_insert" on storage.objects for insert
  with check (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "avatars_update" on storage.objects for update
  using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
```

---

### Step 4 — Get Your API Keys

1. In Supabase, go to **Project Settings** → **API** (left sidebar)
2. Copy:
   - **Project URL** (looks like `https://xyzabc.supabase.co`)
   - **anon / public key** (long JWT string)

---

### Step 5 — Paste Config

Open `js/supabase-config.js` and replace the two placeholders:

```js
const SUPABASE_URL  = 'https://xyzabc.supabase.co';   // ← your Project URL
const SUPABASE_ANON = 'eyJhbGciOiJIUzI1NiIsInR...';  // ← your anon key
```

---

### Step 6 — Run the App

Open the project folder in a terminal and start a local server:

```bash
# Option A — Node.js
npx live-server .

# Option B — Python 3
python -m http.server 8080

# Option C — VS Code
Install the "Live Server" extension → right-click index.html → Open with Live Server
```

Then open **`http://localhost:8080`** in your browser.

---

## 📁 Project Structure

```
Book Swap Connect/
├── index.html              ← Login / Register
├── dashboard.html          ← Browse books from all users
├── library.html            ← Manage your book collection
├── swaps.html              ← Swap requests + location reveal
├── profile.html            ← Your profile & stats
├── css/
│   └── style.css           ← Complete design system (dark glassmorphism)
├── js/
│   ├── supabase-config.js  ← ⚠️ YOUR KEYS GO HERE
│   ├── auth.js             ← Auth logic
│   ├── dashboard.js        ← Browse & request swaps
│   ├── library.js          ← Book CRUD + image upload
│   ├── swaps.js            ← Swap management + location
│   └── profile.js          ← Profile management
└── README.md
```

---

## 🔒 Privacy Architecture

| Data | Who can see it |
|---|---|
| Book listings | All logged-in users |
| User profile (name, bio) | All logged-in users |
| Swap requests | **Only** the two parties involved (enforced by RLS) |
| Location (city/area) | **Only** the matched swap partner |

Location is obtained from the browser's Geolocation API and **reverse-geocoded to city/area level** using OpenStreetMap Nominatim (no API key required). Coordinates are never stored.

---

## ✨ Supabase Free Tier Limits

| Feature | Free Limit |
|---|---|
| Database rows | 500 MB |
| Auth users | Unlimited |
| Storage | 1 GB |
| Bandwidth | 5 GB/month |
| API requests | Unlimited |

More than enough for a personal or small community project — **no credit card needed**.
"# Book-Swap-Connect" 
"# Book-Swap-Connect" 
