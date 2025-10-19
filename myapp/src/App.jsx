import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
// import Signup from "./components/Signup";
// import Login from "./components/Login";
// import Dashboard from "./components/Dashboard";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { app } from "./firebase";
import { useEffect, useState } from "react";
import Signup from "./pages/signup/signup";
import Login from "./pages/login/login";
import Dashboard from "./pages/dashboard/dashboard";

const App = () => {
  const auth = getAuth(app);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // 🔐 Check if user is logged in
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div style={{ 
        display: "flex", 
        height: "100vh", 
        alignItems: "center", 
        justifyContent: "center", 
        background: "linear-gradient(135deg, #4b6cb7, #182848)", 
        color: "white", 
        fontSize: "1.5rem"
      }}>
        Loading PitchCraft... ⚡
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        {/* 🧭 Default route: if user logged in -> Dashboard else -> Login */}
        <Route path="/" element={user ? <Navigate to="/dashboard" /> : <Navigate to="/login" />} />
        
        {/* 🔑 Authentication Routes */}
        <Route path="/signup" element={!user ? <Signup /> : <Navigate to="/dashboard" />} />
        <Route path="/login" element={!user ? <Login /> : <Navigate to="/dashboard" />} />

        {/* 🧠 Protected Dashboard */}
        <Route path="/dashboard" element={user ? <Dashboard /> : <Navigate to="/login" />} />

        {/* 🌐 Fallback (404-like route) */}
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
};

export default App;
