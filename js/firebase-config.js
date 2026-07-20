// ============================================================
// FIREBASE CONFIGURATION — Book Swap Connect
// ============================================================
// SETUP: Replace the placeholder values below with your actual
// Firebase project credentials (see README.md for instructions)

const firebaseConfig = {
  apiKey:            "YOUR_API_KEY",
  authDomain:        "YOUR_PROJECT_ID.firebaseapp.com",
  projectId:         "YOUR_PROJECT_ID",
  storageBucket:     "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId:             "YOUR_APP_ID"
};

// Initialize Firebase (compat mode — works in plain HTML/JS)
firebase.initializeApp(firebaseConfig);

// Export service references
const auth      = firebase.auth();
const db        = firebase.firestore();
const storage   = firebase.storage();
