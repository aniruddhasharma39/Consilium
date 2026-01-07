// src/Login.jsx
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./index.css";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState("password"); // password | otp
  const [otp, setOtp] = useState(["", "", "", ""]);
  const [otpVerified, setOtpVerified] = useState(false);
const normalizeEmail = (email) => email.trim().toLowerCase();

  const sendOtp = async () => {
  if (!email) {
    alert("Please enter your email first.");
    return;
  }
  try {
    const res = await fetch("http://localhost:5000/api/auth/send-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
     

body: JSON.stringify({
  email: normalizeEmail(email),
}),


    });

    const data = await res.json();

    // ❌ EMAIL NOT FOUND OR ADMIN RESTRICTION
    if (!res.ok || !data.success) {
      alert(data.message || "No user found with this email.");
      return; // ⛔ STOP HERE
    }

    // ✅ OTP SENT
    alert("OTP sent to your registered email.");
  } catch (err) {
    console.error("Send OTP error:", err);
    alert("Server error while sending OTP.");
  }
};




  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    const normalizedEmail = normalizeEmail(email);
    try {
      const res = await fetch("http://localhost:5000/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        


body: JSON.stringify({
  email: normalizedEmail,
  password,
}),


      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        alert(`❌ ${data.message || "Invalid credentials"}`);
        setLoading(false);
        return;
      }

    if (data.role === "admin") {
      sessionStorage.setItem("care_role", "admin");
      navigate("/dashboard");
    }

    if (data.role === "sessionChair") {
      sessionStorage.setItem("care_role", "sessionChair");
      sessionStorage.setItem("care_email", normalizedEmail);

      navigate("/session");
    }

    if (data.role === "studentCoordinator") {
      sessionStorage.setItem("care_role", "studentCoordinator");
      sessionStorage.setItem("care_email", normalizedEmail);

      navigate("/student");

    }



    } catch (err) {
      console.error("Login error:", err);
      alert("⚠️ Server connection failed");
    } finally {
      setLoading(false);
    }
  };
  const verifyOtp = async (otpValue) => {
  try {
    const res = await fetch("http://localhost:5000/api/auth/verify-otp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      

body: JSON.stringify({
  email: normalizeEmail(email),

  otp: otpValue,
}),

    });

    const data = await res.json();

    if (!data.success) {
      return false;
    }

    // success
    setOtpVerified(true);
    sessionStorage.setItem("care_role", data.role);
    sessionStorage.setItem("care_email", normalizeEmail(email));


    setTimeout(() => {
      if (data.role === "admin") {
        navigate("/dashboard");
      } else if (data.role === "sessionChair") {
        navigate("/session");
      } else if (data.role === "studentCoordinator") {
        navigate("/student");
      }
    }, 700);


    return true;
  } catch (err) {
    console.error("Verify OTP error:", err);
    return false;
  }
};

const handleOtpChange = async (e, index) => {
  const val = e.target.value.replace(/\D/, "");
  if (!val) return;

  const newOtp = [...otp];
  newOtp[index] = val;
  setOtp(newOtp);

  // move to next box
  if (e.target.nextSibling) {
    e.target.nextSibling.focus();
  }

  const otpValue = newOtp.join("");
  if (otpValue.length === 4) {
    const ok = await verifyOtp(otpValue);
    if (!ok) {
      alert("❌ Invalid OTP");
      setOtp(["", "", "", ""]);
    }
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
          {mode === "password" && (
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

            {/* FORGOT PASSWORD LINK — EXACT POSITION */}
            <div className="mt-2 text-right text-sm">
              <button
                type="button"
                onClick={() => setMode("otp")}
                className="text-green-600 hover:underline"
              >
                Forgot password?
              </button>
            </div>
          </div>
        )}


      {mode === "password" && (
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
    )}

    {mode === "otp" && (
      <>
        {/* SEND OTP BUTTON */}
        <button
          type="button"
          onClick={sendOtp}   // function you already know
          className="w-full py-3 rounded-lg font-bold text-white bg-green-600 hover:bg-green-700"
        >
          Send OTP
        </button>

        {/* OTP INPUTS — SAME CARD, NO SIZE CHANGE */}
        <div className="flex justify-between gap-3 mt-6">
          {otp.map((digit, i) => (
            <input
              key={i}
              maxLength={1}
              value={digit}
              onChange={(e) => handleOtpChange(e, i)}
              className={`w-14 h-14 text-center text-xl font-semibold rounded-lg border-2 transition-all
                ${otpVerified ? "border-green-500" : "border-gray-300"}
              `}
            />
          ))}
        </div>
      </>
    )}


        </form>

        {/* Footer */}
        <div className="mt-8 text-center text-sm text-gray-500">
          © 2025 CARE — Towards Sustainable Research Evaluation 🌱
        </div>
      </div>
    </div>
  );
}
