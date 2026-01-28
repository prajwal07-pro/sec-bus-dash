import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getDatabase } from "firebase/database";

// Updated with your provided credentials
const firebaseConfig = {
  apiKey: "AIzaSyBoBmC_14gvNcD2ba4BOPmYRenzmsNqfAo",
  authDomain: "techsprint-edu.firebaseapp.com",
  projectId: "techsprint-edu",
  storageBucket: "techsprint-edu.firebasestorage.app",
  messagingSenderId: "66217903472",
  appId: "1:66217903472:web:e54fe320dd67b7fa16fbb5",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const rtdb = getDatabase(app);

export default app;