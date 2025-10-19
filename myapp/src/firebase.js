import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDWYlQ3qjn3HCL0uWNE0c-sKllzTa1DyPA",
  authDomain: "hackathon-1c97a.firebaseapp.com",
  projectId: "hackathon-1c97a",
  storageBucket: "hackathon-1c97a.firebasestorage.app",
  messagingSenderId: "573039619617",
  appId: "1:573039619617:web:c0028633a4b8d57ccf3d60"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

export { app, db };
