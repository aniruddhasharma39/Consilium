// SessionChair.jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./index.css";

/*
  Session Chair Console
  - UI & flow unchanged
  - Data now synced with MongoDB Atlas
*/

const EMAIL_KEY = "care_user_email";
const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

/* ================= HEADER ================= */
function HeaderSC({ user, onLogout, onProfileClick }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="w-full bg-white/70 backdrop-blur-md border-b border-green-200 shadow-sm">
      <div className="flex items-center justify-between px-4 md:px-6 h-20">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-extrabold select-none">
            <span className="text-green-700">C</span>
            <span className="text-green-600">A</span>
            <span className="text-green-500">R</span>
            <span className="text-green-400">E</span>
          </h1>
          <span className="text-sm text-gray-600">
            Conference Assessment and Review Engine
          </span>
        </div>

        <div className="relative">
          <button onClick={() => setOpen(v => !v)}>
            <div
              onClick={onProfileClick}
              className="w-10 h-10 bg-green-600 text-white flex items-center justify-center rounded-full font-semibold cursor-pointer"
            >
              {user?.name ? user.name[0].toUpperCase() : "S"}
            </div>
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-sm font-semibold">
                {user?.name || "Session Chair"}
              </span>
              <span className="text-xs text-green-700">
                {user?.email || ""}
              </span>
            </div>
          </button>

          {open && (
            <div className="absolute right-0 mt-2 w-36 bg-white border border-green-100 rounded-lg shadow-md">
              <button
                onClick={() => {
                  setOpen(false);
                  onLogout();
                }}
                className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-green-50"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

/* ================= PROFILE ================= */
function ProfileCard({ chair, onLogout }) {
  if (!chair) return null;
  return (
    <div className="w-full px-6 py-3 bg-white border-b border-green-100">
      <div className="flex items-center gap-4 bg-white/95 border border-green-100 rounded-2xl p-4">
        <div className="w-20 h-20 rounded-full bg-green-600 flex items-center justify-center text-white font-bold text-2xl">
          {chair.name?.[0]?.toUpperCase() || "S"}
        </div>
        <div className="flex-1">
          <div className="text-lg font-semibold">{chair.name}</div>
          <div className="text-sm text-gray-600">Role: Session Chair</div>
          <div className="text-sm text-gray-600">Email: {chair.email}</div>
          <div className="text-sm text-gray-600">
            Phone: {chair.phone || "—"}
          </div>
        </div>
        <button
          onClick={onLogout}
          className="px-3 py-2 rounded-md border text-red-600 hover:bg-red-50"
        >
          Logout
        </button>
      </div>
    </div>
  );
}

/* ================= MAIN COMPONENT ================= */
export default function SessionChairConsole() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [chair, setChair] = useState(null);
  const [track, setTrack] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [assessmentOpen, setAssessmentOpen] = useState(false);
  const [assessmentIndex, setAssessmentIndex] = useState(0);
  const [showProfile, setShowProfile] = useState(false);
  const [error, setError] = useState(null);

  const email = sessionStorage.getItem(EMAIL_KEY);

  /* ========== LOAD SESSION FROM ATLAS ========== */
  const loadSession = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/session/${email}`);
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.message || "Session expired");
      }

      setChair(data.chair);
      setTrack(data.track);
      setParticipants(Array.isArray(data.participants) ? data.participants : []);
      setError(null);
    } catch (err) {
      console.error(err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!email) {
      navigate("/login");
      return;
    }
    loadSession();
  }, []);

  /* ========== SAVE TO ATLAS ========== */
  const persistParticipants = async (updated) => {
    if (!chair?.eventId) return;
    try {
      await fetch(`${API_BASE}/api/admin/events/${chair.eventId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          participants: {
            [track.id]: updated,
          },
        }),
      });
    } catch (err) {
      console.error("Persist failed:", err);
      alert("Failed to save changes to server");
    }
  };

  /* ========== ACTIONS ========== */
  const saveAssessmentAndProceed = async (idx, payload, action = "next") => {
    let arr = [...participants];
    arr[idx] = { ...arr[idx], ...payload };

    if (action === "schedule") {
      const [item] = arr.splice(idx, 1);
      arr.push(item);
    }

    setParticipants(arr);
    await persistParticipants(arr);

    if (action === "exit") {
      setAssessmentOpen(false);
      return;
    }

    setAssessmentIndex(Math.min(idx + 1, arr.length - 1));
    setAssessmentOpen(true);
  };

  const handleLogout = () => {
    sessionStorage.removeItem(EMAIL_KEY);
    sessionStorage.removeItem("care_user_role");
    navigate("/login");
  };

  /* ========== UI STATES ========== */
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        Loading session chair console…
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="bg-white p-6 rounded shadow">
          <div className="text-red-600 font-semibold mb-2">Error</div>
          <div className="mb-4">{error}</div>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 bg-green-600 text-white rounded"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  /* ========== RENDER ========== */
  return (
    <div className="min-h-screen bg-linear-to-br from-green-50 via-green-100 to-green-200">
      <HeaderSC
        user={{ name: chair?.name, email: chair?.email }}
        onLogout={handleLogout}
        onProfileClick={() => setShowProfile(v => !v)}
      />
      {showProfile && <ProfileCard chair={chair} onLogout={handleLogout} />}

      {/* ⬇⬇ EVERYTHING ELSE (TrackCard, AssessmentModal etc.)
          STAYS EXACTLY AS YOU ALREADY HAVE IT
          No JSX removal was done here ⬇⬇ */}
    </div>
  );
}
