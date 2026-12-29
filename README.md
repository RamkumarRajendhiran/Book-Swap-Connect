# 📚 Book Swap Connect 3D — MERN Stack (MongoDB Online)

A privacy-first book exchange platform built with the **MERN Stack** (**MongoDB Atlas Online**, **Express.js**, **React 18**, **Node.js**) and interactive **Three.js 3D WebGL** bookshelves.

## ✨ Key Features

- **MongoDB Online (Atlas) Persistence**: All users, book collections, cover images, avatars, and swap lifecycles are stored directly in MongoDB Atlas via Mongoose schemas and indexes.
- **Interactive 3D Bookshelf & Inspector**: Powered by the bundled `three` ES module (`Three.js`), including custom cover textures and 360° drag/touch inspection.
- **Privacy-First Location Reveal**: City/area locations and partner emails remain hidden on public book browsing and pending requests — revealed exclusively between the two swap participants once accepted.
- **Complete Swap Workflow**: Incoming, Outgoing, Active, and History tabs with automatic book availability updates, competing request decline, GPS city-level detection (via OpenStreetMap Nominatim), and completion tracking.

---

## 🛠️ MongoDB Online (Atlas) Setup

1. Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. In **Database Access**, create a database user (username + password).
3. In **Network Access**, allow your IP address (or `0.0.0.0/0` for development).
4. Copy your SRV connection string (`Drivers → Node.js`) and create a `.env` file in the project root from `.env.example`:

```env
MONGO_URI=mongodb+srv://<username>:<password>@<cluster-url>.mongodb.net/bookswapconnect?retryWrites=true&w=majority&appName=BookSwapConnect
JWT_SECRET=your_long_random_secret_string
PORT=5000
NODE_ENV=development
```

---

## 🚀 Running the Project

```bash
# 1. Install dependencies (if not already installed)
npm install

# 2. (Optional) Seed sample readers and books into MongoDB Atlas
npm run seed

# 3. Run Express API + Vite React dev server concurrently
npm run dev
```

- Frontend (Vite React): `http://localhost:3000`
- Backend API (Express + MongoDB Atlas): `http://localhost:5000`
- Health Check: `http://localhost:5000/api/health`

### Production Build

```bash
npm run build
NODE_ENV=production npm start
```

### Deploying to Vercel (Frontend + Serverless Express API)

1. Push the repository to GitHub (includes [vercel.json](vercel.json) and [api/index.js](api/index.js)).
2. In **Vercel Project Settings → Environment Variables**, add:
   - `MONGO_URI` — your MongoDB Online connection string (with `/bookswapconnect` database path)
   - `JWT_SECRET` — a long random secret string
3. Ensure MongoDB Atlas **Network Access** allows `0.0.0.0/0` so Vercel serverless functions can connect.
4. Trigger a **Redeploy** on Vercel after saving Environment Variables.

---

## 📁 Project Structure

```text
Book-Swap-Connect/
├── .env.example
├── index.html
├── package.json
├── vite.config.js
├── server/
│   ├── config/db.js              # Strict MongoDB Atlas connection & status helper
│   ├── controllers/              # Pure Mongoose controllers (auth, books, swaps)
│   ├── middleware/               # JWT auth & ObjectId validation
│   ├── models/                   # Mongoose User, Book, and Swap schemas
│   ├── routes/                   # Express REST API routes
│   ├── seed.js                   # MongoDB Atlas sample seeder
│   └── server.js                 # Express app, dotenv loader, error handlers
└── src/
    ├── api/client.js             # Authenticated fetch wrapper
    ├── components/               # Navbar, Toast, Hero3DCanvas, Bookshelf3D, Book3DInspectorModal
    ├── context/AuthContext.jsx   # JWT session, profile state, swap badge & DB health status
    ├── pages/                    # HomePage, DashboardPage, LibraryPage, SwapsPage, ProfilePage
    ├── styles/style.css          # Dark glassmorphism design system
    ├── utils/                    # Three.js 3D engine & image/location helpers
    ├── App.jsx
    └── main.jsx
```
