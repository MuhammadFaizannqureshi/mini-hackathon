import React, { useState } from "react";
import { getAuth, signInWithEmailAndPassword } from "firebase/auth";
import { app } from "../../firebase";
import styles from "./login.module.css";
import { useNavigate } from "react-router-dom";
// import logo from "./logo.png"; // ✅ Add this import

const Login = () => {
  const auth = getAuth(app);
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      await signInWithEmailAndPassword(auth, email, password);
      alert("Login successful ✅");
      navigate("/dashboard");
    } catch (err) {
      setError("Invalid email or password!");
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        {/* ✅ Logo added */}
        <img src="./logo.png" alt="PitchCraft Logo" className={styles.logo} />

        {/* ✅ Gradient Heading */}
        <h2>Login</h2>

        <form onSubmit={handleLogin}>
          <input
            type="email"
            placeholder="Enter Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Enter Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <button type="submit">Login</button>
        </form>

        {error && <p className={styles.error}>{error}</p>}
        <br />
        <p>
          New user?{" "}
          <span onClick={() => navigate("/signup")}>Create Account</span>
        </p>
      </div>
    </div>
  );
};

export default Login;
