// src/Login.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./index.css";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("http://localhost:5000/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        alert(`❌ ${data.message || "Invalid credentials"}`);
        setLoading(false);
        return;
      }

      if (data.role === "admin") {
        localStorage.setItem("care_user_role", "admin");
        alert("✅ Logged in as Admin");
        navigate("/dashboard");
      } else if (data.role === "sessionChair") {
        localStorage.setItem("care_user_role", "sessionChair");
        localStorage.setItem("care_user_email", email);
        alert("✅ Logged in as Session Chair");
        navigate("/session");
      }
    } catch (err) {
      console.error("Login error:", err);
      alert("⚠️ Server connection failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-green-50 via-green-100 to-green-200 px-4">
      <div className="w-full max-w-xl bg-white/90 backdrop-blur-md border border-green-200 rounded-2xl shadow-xl p-10">
        {/* Logo */}
        <div className="text-center mb-8">
          <h1 className="text-5xl font-extrabold mb-2 select-none">
            <span className="text-green-700">C</span>
            <span className="text-green-600">A</span>
            <span className="text-green-500">R</span>
            <span className="text-green-400">E</span>
          </h1>
          <p className="text-gray-600 font-medium">
            Conference Assessment and Review Engine
          </p>
        </div>

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-gray-700 font-semibold mb-2">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2 border border-green-300 rounded-lg focus:ring-2 focus:ring-green-400 focus:outline-none"
              placeholder="Enter your email"
            />
          </div>

          <div>
            <label className="block text-gray-700 font-semibold mb-2">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-2 border border-green-300 rounded-lg focus:ring-2 focus:ring-green-400 focus:outline-none"
              placeholder="Enter your password"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3 rounded-lg font-bold text-white transition ${
              loading
                ? "bg-green-400 cursor-not-allowed"
                : "bg-green-600 hover:bg-green-700"
            }`}
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-gray-500">
          © 2025 CARE — Towards Sustainable Research Evaluation 🌱
        </div>
      </div>
    </div>
  );
}
