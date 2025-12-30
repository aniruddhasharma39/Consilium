// SessionChair.jsx
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./index.css";

/*
  Session Chair Console
  - Drop into frontend/src/SessionChair.jsx
  - Expects backend endpoints:
    GET  /api/session/:email          -> returns { success, track, participants, chair }
    PUT  /api/admin/events/:eventId   -> update event with modified participants/tracks
*/

const EMAIL_KEY = "care_user_email"; // change if your login stores email under another key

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
          <span className="text-sm text-gray-600">Conference Assessment and Review Engine</span>
        </div>

        <div className="relative">
          <button
          onClick={() => {
            setOpen(v => !v)
          }}
          >
            <div onClick={onProfileClick} className="w-10 h-10 bg-green-600 text-white flex items-center justify-center rounded-full font-semibold cursor-pointer">
              {user?.name ? user.name[0].toUpperCase() : "S"}
            </div>
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-sm font-semibold">{user?.name || "Session Chair"}</span>
              <span className="text-xs text-green-700">{user?.email || ""}</span>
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

function ProfileCard({ chair, onLogout }) {
  if (!chair) return null;
  return (
    <div className="w-full px-6 py-3 bg-white border-b border-green-100">
      <div className="flex items-center gap-4 bg-white/95 border border-green-100 rounded-2xl p-4">
        <div className="w-20 h-20 rounded-full bg-green-600 flex items-center justify-center text-white font-bold text-2xl">
          {chair.name ? chair.name[0].toUpperCase() : "S"}
        </div>
        <div className="flex-1">
          <div className="text-lg font-semibold text-gray-800">{chair.name}</div>
          <div className="text-sm text-gray-600">Role: Session Chair</div>
          <div className="text-sm text-gray-600">Email: {chair.email}</div>
          <div className="text-sm text-gray-600">Phone: {chair.phone || "—"}</div>
        </div>
        <div>
          <button onClick={onLogout} className="px-3 py-2 rounded-md border text-red-600 hover:bg-red-50">
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}

function TrackCard({
  track,
  chairs,
  participants,
  collapsed,
  onToggleCollapse,
  onStartAssessment,
  onReorderParticipant,
  onOpenParticipant,
}) {
  const totalSubs = participants?.length || 0;
  return (
    <div className="w-full mt-6 px-6">
      <div className="bg-white/95 border border-green-100 rounded-2xl p-4">
        <div className="flex items-start justify-between">
          <div className="flex-1 pr-6">
            <div className="text-xl font-semibold text-green-700">{track.id} — {track.title}</div>
            <div className="text-sm text-gray-600 mt-1">{track.description}</div>
            <div className="text-sm text-gray-500 mt-2">
              Chairs: {chairs.internal ? `${chairs.internal.name} (Internal)` : "—"}, {chairs.external ? `${chairs.external.name} (External)` : "—"}
            </div>
            <div className="text-sm text-gray-500 mt-1">Submissions: {totalSubs}</div>
          </div>

          <div className="flex items-center gap-2">
            <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleCollapse();
            }}>
              {collapsed ? "▶" : "▼"}
            </button>
            <button onClick={onStartAssessment} className="px-3 py-2 bg-green-600 text-white rounded-md">Start Assessment</button>
          </div>
        </div>

        {/* expanded content */}
        {!collapsed && (
          <div className="mt-4 border-t pt-4 space-y-3">
            {(!participants || participants.length === 0) ? (
              <div className="text-gray-600">No participants assigned yet.</div>
            ) : (
              <div className="space-y-2">
                {participants.map((p, idx) => (
                  <div key={p.participantId} className="flex items-center justify-between p-3 rounded-md bg-green-50/40 border border-green-50">
                    <div>
                      <div className="font-semibold text-green-700">{p.participantId} • {p.presenterName}</div>
                      <div className="text-sm text-gray-700">{p.paperTitle}</div>
                      <div className="text-sm text-gray-600">Mode: {p.mode} • Email: {p.email}</div>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex flex-col text-xs text-gray-600">
                        <button onClick={() => onReorderParticipant(idx, idx - 1)} className="px-2 py-1 rounded border">↑</button>
                        <button onClick={() => onReorderParticipant(idx, idx + 1)} className="px-2 py-1 rounded border mt-1">↓</button>
                      </div>
                      <button onClick={() => onOpenParticipant(idx)} className="px-3 py-2 bg-white border rounded-md text-sm">Assess</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function AssessmentModal({
  open,
  onClose,
  participants,
  currentIndex,
  onSaveAndNext,
  onScheduleToLast,
  onTogglePresence,
  onReorder,
  track,
}) {
  const [index, setIndex] = useState(currentIndex || 0);
  const [form, setForm] = useState({
    present: true,
    criteria: [0, 0, 0, 0, 0],
    notes: "",
  });

  useEffect(() => {
    setIndex(currentIndex || 0);
  }, [currentIndex]);

  useEffect(() => {
    if (!participants || participants.length === 0) return;
    const p = participants[index];
    // attempt to prefill if assessment exists on participant object
    setForm({
      present: p?.present !== undefined ? p.present : true,
      criteria: p?.assessment?.criteria ? [...p.assessment.criteria] : [0, 0, 0, 0, 0],
      notes: p?.assessment?.notes || "",
    });
  }, [participants, index]);

  if (!open) return null;
  if (!participants || participants.length === 0) return null;

  const p = participants[index];

  const setCriteria = (i, v) => {
    const arr = [...form.criteria];
    arr[i] = Math.max(0, Math.min(10, Number(v) || 0));
    setForm((f) => ({ ...f, criteria: arr }));
  };

  const total = form.criteria.reduce((a, b) => a + Number(b || 0), 0);

  const handleNext = async (action = "next") => {
    // save assessment into participant object
    await onSaveAndNext(index, {
      present: form.present,
      assessment: { criteria: form.criteria, total, notes: form.notes || "" },
    }, action);

    if (action === "next") {
      const next = Math.min(index + 1, participants.length - 1);
      setIndex(next);
    } else if (action === "exit") {
      onClose();
    } else if (action === "schedule") {
      // scheduling handled by onSaveAndNext
    }
  };

  return (
    <div className="fixed inset-0 z-60 flex items-center justify-center bg-green-100/60 backdrop-blur-sm px-4">
      <div className="w-full max-w-3xl bg-white/95 border border-green-200 rounded-2xl p-6 shadow-xl">
        <div className="flex items-start justify-between mb-4">
          <div>
            <div className="text-lg font-semibold text-gray-800">{p.participantId} — {p.presenterName}</div>
            <div className="text-sm text-gray-600">{p.paperTitle}</div>
            <div className="text-sm text-gray-500 mt-1">Mode: {p.mode} • Email: {p.email}</div>
          </div>
          <div className="text-sm text-gray-600">Track: {track?.title || "—"}</div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm text-gray-700">Presence</label>
            <div className="mt-2 flex items-center gap-4">
              <label className={`px-3 py-1 rounded-md border ${form.present ? "bg-green-100 border-green-300" : ""}`}>
                <input type="checkbox" checked={form.present} onChange={(e) => setForm({ ...form, present: e.target.checked })} /> Present
              </label>
              <button onClick={() => { onScheduleToLast(index); }} className="px-3 py-1 border rounded-md text-sm">Schedule to last</button>
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-700">Notes (optional)</label>
            <textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full border border-green-200 rounded-md px-3 py-2" rows={3} />
          </div>
        </div>

        <div className="mb-4">
          <div className="text-sm text-gray-700 mb-2">Scoring (each 0–10)</div>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {["Criteria 1","Criteria 2","Criteria 3","Criteria 4","Criteria 5"].map((label, i) => (
              <div key={i} className="flex flex-col items-center">
                <div className="text-sm text-gray-600 mb-1">{label}</div>
                <input type="number" min={0} max={10} value={form.criteria[i]} onChange={(e) => setCriteria(i, e.target.value)} className="w-20 text-center border border-green-200 rounded-md px-2 py-1" />
                <div className="text-xs text-gray-500 mt-1">/10</div>
              </div>
            ))}
          </div>
        </div>

        <div className="mb-4">
          <div className="text-sm text-gray-700">Total: <span className="font-semibold text-green-700">{total}</span> / 50</div>
        </div>

        <div className="flex justify-between items-center">
          <div className="text-sm text-gray-500">Participant {index + 1} of {participants.length}</div>
          <div className="flex gap-3">
            <button onClick={() => { handleNext("exit"); }} className="px-4 py-2 border rounded-md">Exit</button>
            <button onClick={() => { handleNext("schedule"); }} className="px-4 py-2 border rounded-md">Schedule to last</button>
            <button onClick={() => { handleNext("next"); }} className="px-4 py-2 bg-green-600 text-white rounded-md">Next Participant</button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SessionChairConsole() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [chair, setChair] = useState(null);
  const [track, setTrack] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [collapsed, setCollapsed] = useState(false);
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [assessmentOpen, setAssessmentOpen] = useState(false);
  const [assessmentIndex, setAssessmentIndex] = useState(0);
  const [error, setError] = useState(null);
  const [showProfile, setShowProfile] = useState(false);


  // find email from localStorage or prompt
  const storedEmail = localStorage.getItem(EMAIL_KEY) || null;

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      let email = storedEmail;
      if (!email) {
        email = window.prompt("Enter your session chair email to load your console:");
        if (!email) {
          setError("No email provided.");
          setLoading(false);
          return;
        }
        localStorage.setItem(EMAIL_KEY, email);
      }

      try {
        const res = await fetch(`http://localhost:5000/api/session/${encodeURIComponent(email)}`);
        const data = await res.json();
        if (!res.ok || !data.success) {
          setError(data.message || "Failed to load session data.");
          setLoading(false);
          return;
        }

        setChair(data.chair || {});
        setTrack(data.track || {});
        setParticipants(Array.isArray(data.participants) ? data.participants : []);
        setError(null);
      } catch (err) {
        console.error("Failed loading session data:", err);
        setError("Unable to reach server.");
      } finally {
        setLoading(false);
      }
    };

    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogout = () => {
    localStorage.removeItem(EMAIL_KEY);
    navigate("/login"); // assumes your login route is /login
  };

  const openAssessmentFromIndex = (i) => {
    setAssessmentIndex(i);
    setAssessmentOpen(true);
  };

  const startAssessment = () => {
    if (!participants || participants.length === 0) return alert("No participants to assess.");
    setAssessmentIndex(0);
    setAssessmentOpen(true);
  };

  const reorderParticipant = (from, to) => {
    if (to < 0 || to >= participants.length) return;
    const arr = [...participants];
    const [item] = arr.splice(from, 1);
    arr.splice(to, 0, item);
    setParticipants(arr);
  };

  const scheduleToLast = async (idx) => {
    const arr = [...participants];
    const [item] = arr.splice(idx, 1);
    arr.push(item);
    setParticipants(arr);

    // persist change to backend
    await persistParticipants(arr);
    // if assessment modal open and we scheduled the current, move to same index (which now points to next)
    setAssessmentIndex((cur) => Math.min(cur, arr.length - 1));
  };

  const persistParticipants = async (arr) => {
    // Save participants back to event object in backend by eventId in chair.eventId
    if (!chair || !chair.eventId) return;
    try {
      const eventId = chair.eventId;
      // fetch current event to modify tracks/participants cleanly
      const evRes = await fetch(`http://localhost:5000/api/events`);
      const evData = await evRes.json();
      const ev = evData.find(e => (e._id === eventId) || (e.id === eventId));
      if (!ev) {
        console.warn("Event not found while saving participants.");
        return;
      }
      // replace participants for this track id
      const newEv = {
        ...ev,
        participants: {
          ...(ev.participants || {}),
          [track.id]: arr.map(p => {
            // strip file objects before sending to backend (keep fileName)
            const cp = { ...p };
            if (cp.file) { cp.file = undefined; }
            return cp;
          }),
        },
      };
      // PUT updated event
      const putRes = await fetch(`http://localhost:5000/api/admin/events/${eventId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newEv),
      });
      if (!putRes.ok) {
        const data = await putRes.json();
        console.error("Failed saving participants:", data);
      } else {
        // refresh events in backend if needed (optional)
      }
    } catch (err) {
      console.error("Error persisting participants:", err);
    }
  };

  const saveAssessmentAndProceed = async (idx, assessmentObj, action = "next") => {
    // Merge assessment into participant object
    const arr = [...participants];
    arr[idx] = { ...arr[idx], present: assessmentObj.present, assessment: assessmentObj.assessment };
    setParticipants(arr);

    // If action === "schedule", move this participant to last
    if (action === "schedule") {
      const [item] = arr.splice(idx, 1);
      arr.push(item);
      setParticipants(arr);
    }

    // persist to backend
    await persistParticipants(arr);

    if (action === "exit") {
      setAssessmentOpen(false);
      return;
    }

    // move index forward if possible
    const nextIndex = Math.min(idx + 1, arr.length - 1);
    setAssessmentIndex(nextIndex);
    if (action === "next") setAssessmentOpen(true);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-green-50 via-green-100 to-green-200">
        <div className="p-6 bg-white/90 rounded-xl border border-green-100 shadow">Loading session chair console…</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-green-50 via-green-100 to-green-200">
        <div className="p-6 bg-white/90 rounded-xl border border-green-100 shadow">
          <div className="text-red-600 font-semibold mb-2">Error</div>
          <div className="text-gray-700 mb-4">{error}</div>
          <div className="flex gap-2">
            <button onClick={() => window.location.reload()} className="px-3 py-2 bg-green-600 text-white rounded">Retry</button>
            <button onClick={() => { localStorage.removeItem(EMAIL_KEY); navigate("/login"); }} className="px-3 py-2 border rounded text-red-600">Back to Login</button>
          </div>
        </div>
      </div>
    );
  }

  const chairs = {
    internal: (track && chair && chair.trackId === track.id) ? (track._internal || null) : null
  };
  // compute mapped chairs for display: derive from chair list if possible
  const chairsDisplay = {
    internal: null,
    external: null,
  };
  // try to find internal/external from chair object(s) if available on track context (server may not return these)
  if (track) {
    // if track has chairs info in different shape, try to derive
  }
  // fallback: use chairs from fetched chair list (server returned only one chair). We'll show both names if available from local participants or track, else show chair.name.
  chairsDisplay.internal = (chair && chair.type && chair.type.toLowerCase() === "internal") ? chair : null;
  // external will be null unless server provided; it's fine.

  return (
    <div className="min-h-screen bg-linear-to-br from-green-50 via-green-100 to-green-200 text-gray-800">
      <HeaderSC
        user={{ name: chair?.name || "Session Chair", email: chair?.email }}
        onLogout={handleLogout}
        onProfileClick={() => setShowProfile(v => !v)}
      />
      {showProfile && (
        <ProfileCard chair={chair} onLogout={handleLogout} />
      )}

      {/* Track Card */}
      <TrackCard
        track={track || { id: "—", title: "No Track", description: "—" }}
        chairs={{ internal: chairsDisplay.internal, external: chairsDisplay.external }}
        participants={participants}
        collapsed={collapsed}
        onToggleCollapse={() => {
          setCollapsed(!collapsed);
          setSidebarVisible(!collapsed); // show sidebar only when expanded
        }}
        onStartAssessment={() => {
          setCollapsed(false);
          setSidebarVisible(true);
          startAssessment();
        }}
        onReorderParticipant={reorderParticipant}
        onOpenParticipant={openAssessmentFromIndex}
      />

      {/* Sidebar (appear when expanded) */}
      {sidebarVisible && (
        <aside className="fixed left-4 top-40 w-44 bg-white/95 border border-green-100 rounded-lg p-3 shadow">
          <div className="flex flex-col gap-2">
            <div className="text-sm font-semibold text-gray-700">Actions</div>
            <button onClick={() => startAssessment()} className="px-2 py-2 bg-green-600 text-white rounded-md text-sm">Start Assessment</button>
            <button onClick={() => { alert("Future: Manage schedule"); }} className="px-2 py-2 border rounded-md text-sm">Manage Schedule</button>
            <button onClick={() => { alert("Future: Reports"); }} className="px-2 py-2 border rounded-md text-sm">Reports</button>
          </div>
        </aside>
      )}

      {/* Assessment Modal */}
      <AssessmentModal
        open={assessmentOpen}
        onClose={() => setAssessmentOpen(false)}
        participants={participants}
        currentIndex={assessmentIndex}
        onSaveAndNext={saveAssessmentAndProceed}
        onScheduleToLast={scheduleToLast}
        onTogglePresence={(idx) => {
          const arr = [...participants];
          arr[idx] = { ...arr[idx], present: !arr[idx].present };
          setParticipants(arr);
        }}
        onReorder={reorderParticipant}
        track={track}
      />
    </div>
  );
}
