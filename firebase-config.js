// Firebase config & exports
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export const firebaseApp = initializeApp({
  apiKey: "AIzaSyDRBOmKJB-1cWoVq0YNNYIZmNp-n-5F41U",
  authDomain: "blue-wallett.firebaseapp.com",
  projectId: "blue-wallett",
  storageBucket: "blue-wallett.firebasestorage.app",
  messagingSenderId: "875602212422",
  appId: "1:875602212422:web:933622b360c190e5567c47"
});

export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);

// App constants
export const DAILY_LIMIT = 15;
export const REWARD_PER_TASK = 50;
export const MIN_WITHDRAW = 1000;

// Paystack public key (frontend-safe)
export const PAYSTACK_PUBLIC_KEY = "pk_live_7f804e8c13455b4275be09b42c875f3d0e8d1332";