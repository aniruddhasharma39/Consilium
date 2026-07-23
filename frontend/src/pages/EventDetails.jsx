import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { API_BASE } from "../constants.js";
import TrackDetails from "./TrackDetails.jsx";

function EventDetails({ events, setEvents }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [local, setLocal] = useState(null);
  const [saveConfirmOpen, setSaveConfirmOpen] = useState(false);
const [selectedTrackId, setSelectedTrackId] = useState(null);
const [sessionChairs, setSessionChairs] = useState([]);
const [studentCoordinator, setStudentCoordinator] = useState(null);
const [trackStats, setTrackStats] = useState({});
const [isSidebarOpen, setIsSidebarOpen] = useState(false);


useEffect(() => {
  if (!local || !Array.isArray(local.tracks)) return;
  if (selectedTrackId) return;
  
  const firstTrack = local.tracks[0];
  if (firstTrack?.id) {
    setSelectedTrackId(firstTrack.id);
  }
}, [local, selectedTrackId]);

useEffect(() => {
  if (!local?._id) return;

  fetch(`${API_BASE}/api/admin/session-chairs/${local._id}`)
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        setSessionChairs(data.chairs || []);
      }
    });
}, [local]);

useEffect(() => {
  if (!local?._id || !selectedTrackId) return;

  // 🔥 RESET before fetch
  setStudentCoordinator(null);

  fetch(
    `${API_BASE}/api/admin/student-coordinator?eventId=${local._id}&trackId=${selectedTrackId}`
  )
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        setStudentCoordinator(data.coordinator);
      }
    });
}, [local, selectedTrackId]);



useEffect(() => {
  let cancelled = false;

  const loadEvent = async () => {
    // 1️⃣ First try from already-loaded events list
    if (Array.isArray(events) && events.length > 0) {
      const ev = events.find((e) => e._id === id || e.id === id);

      if (ev) {
        if (cancelled) return;

        setLocal({
          _id: ev._id,
          id: ev._id || ev.id,
          title: ev.title || "",
          description: ev.description || "",
          date: ev.date || "",
          tracks: Array.isArray(ev.tracks) ? ev.tracks : [],
          participants: ev.participants || {},
          studentCoordinators: Array.isArray(ev.studentCoordinators)
            ? ev.studentCoordinators.map((s) => ({
                ...s,
                trackId:
                  typeof s.trackId === "object"
                    ? s.trackId._id || s.trackId.id
                    : s.trackId,
              }))
            : [],
          sessionChairs: [], // loaded separately if needed
        });

        return;
      }
    }

    // 2️⃣ Fallback: fetch single event from backend
    try {
      const res = await fetch(
        `${API_BASE}/api/admin/events/${encodeURIComponent(id)}`
      );

      if (!res.ok) return;

      const data = await res.json();

      if (!data?.event || cancelled) return;

      setLocal({
        _id: data.event._id,
        id: data.event._id,
        title: data.event.title || "",
        description: data.event.description || "",
        date: data.event.date || "",
        tracks: Array.isArray(data.event.tracks)
          ? data.event.tracks
          : [],
        participants: data.event.participants || {},
        studentCoordinators: Array.isArray(data.event.studentCoordinators)
          ? data.event.studentCoordinators.map((s) => ({
              ...s,
              trackId:
                typeof s.trackId === "object"
                  ? s.trackId._id || s.trackId.id
                  : s.trackId,
            }))
          : [],
        sessionChairs: [],
      });
    } catch (err) {
      console.error("Fetching single event failed:", err);
    }
  };

  loadEvent();

  return () => {
    cancelled = true;
  };
}, [events, id]);

  useEffect(() => {
  if (!local?._id) return;

  fetch(`${API_BASE}/api/admin/participants/stats?eventId=${local._id}`)
    .then(res => res.json())
    .then(data => {
      if (data.success) {
        setTrackStats(data.stats || {});
      }
    });
}, [local]);
const getProgressColor = (assessed, total) => {
  if (!total || total === 0) return "bg-gray-300";

  const percent = (assessed / total) * 100;

  if (percent <= 20) return "bg-red-500";
  if (percent <= 40) return "bg-orange-500";
  if (percent <= 60) return "bg-yellow-500";
  if (percent <= 80) return "bg-lime-500";
  return "bg-green-600";
};


  if (!local) {
    return (
      <div className="flex-1 p-6">
        <div className="w-full mt-6 px-6">
          <div className="p-6 bg-white/80 border border-green-200 rounded-lg">
            <p className="text-gray-600">Event not found.</p>
            <div className="mt-3">
              <button
                onClick={() => navigate("/")}
                className="px-4 py-2 bg-green-600 text-white rounded-md"
              >
                Back to Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const updateTrackField = (trackId, field, value) => {
  setLocal((prev) => ({
    ...prev,
    tracks: prev.tracks.map((t) =>
      t.id === trackId ? { ...t, [field]: value } : t
    ),
  }));
};

  const updateLocalToGlobal = async () => {

    try {
      // Save to backend (PUT)
      const idToSave = local._id || local.id;
      const res = await fetch(
        `${API_BASE}/api/admin/events/${encodeURIComponent(idToSave)}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(local),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        alert("Save failed: " + (data.message || "Server error"));
        return false;
      }
      // update parent list
      setEvents((prev) =>
        prev.map((e) =>
          e._id === idToSave || e.id === idToSave ? data.event : e
        )
      );
      setSaveConfirmOpen(true);
      setTimeout(() => setSaveConfirmOpen(false), 1800);
      return true;
    } catch (err) {
      console.error("Error saving event:", err);
      alert("Unable to save event to server.");
      return false;
    }
  };

  const getTrackTitle = (trackId) => {
    const t = local.tracks.find((x) => x.id === trackId);
    return t ? t.title : "—";
  };

  const toggleAssessmentLock = async (trackId) => {
  const track = local.tracks.find((t) => t.id === trackId);
  if (!track) return;

  const res = await fetch(
    `${API_BASE}/api/admin/tracks/${local._id}/${trackId}/lock`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locked: !track.assessmentLocked }),
    }
  );

  const data = await res.json();
  if (!data.success) {
    alert("Failed to update lock");
    return;
  }

  // ✅ RE-FETCH EVENT FROM BACKEND (single source of truth)
  const refreshed = await fetch(
    `${API_BASE}/api/admin/events/${local._id}`
  ).then((r) => r.json());

  if (refreshed.success) {
    setLocal((prev) => ({
      ...prev,
      tracks: refreshed.event.tracks,
    }));
  }
};



  return (
    <div className="flex-1 p-6 overflow-auto width-full">
      <div className="flex items-start justify-between mb-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm w-full">
  <h2 className="text-2xl font-semibold text-gray-800">
    {local.title}
  </h2>

  <p className="text-sm text-gray-600 text-justify mt-0">
    {local.description}
  </p>
<div className="mt-3 flex items-center justify-between">
  <p className="text-sm text-gray-500 mt-2">
    Date: {local.date}
  </p>

  
    <div className="flex items-center gap-3">
    {sessionStorage.getItem("care_role") === "admin" && (
      <button
        onClick={() => navigate(`/edit/${id}`)}
        className="px-3 py-1.5 text-sm font-semibold
                   bg-green-600 text-white rounded-md
                   hover:bg-green-700"
      >
        ✏️ Edit Event
      </button>
    )}

    <button
      onClick={() => navigate("/dashboard")}
      className="text-sm font-medium text-green-700 hover:underline"
    >
      ← Back to Dashboard
    </button>
  </div>
</div>


</div>


      </div>


<div className="flex h-[calc(100vh-180px)] border rounded-xl overflow-hidden relative">

  {/* 🟢 LEFT SIDEBAR */}
  {/* 🟢 LEFT SIDEBAR */}
<aside
  className={`
    fixed inset-y-0 left-0
    z-50
    w-72 bg-white border-r border-green-100
    flex flex-col
    transform transition-transform duration-300
    md:static md:translate-x-0 md:z-auto
    ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}
  `}
>
  {/* Sidebar Header */}
  <div className="relative px-5 py-4 border-b bg-gradient-to-r from-green-50 to-white">
    <h3 className="text-lg font-bold text-green-700 tracking-wide">
      Tracks
    </h3>
    <p className="text-xs text-gray-500 mt-1">
      Select a track to view details
    </p>

    {/* ❌ Close button (mobile only) */}
    <button
      onClick={() => setIsSidebarOpen(false)}
      className="absolute top-4 right-4 text-gray-500 md:hidden"
    >
      ✕
    </button>
  </div>


  {/* Track List */}
  <div className="flex-1 overflow-y-auto">
    
    {local.tracks.map((tr) => {
      const active = selectedTrackId === tr.id;

      return (
        <button
  key={tr.id}
  onClick={() => {
    setSelectedTrackId(tr.id);
    setIsSidebarOpen(false); // 👈 auto-close sidebar
  }}
  className={`relative w-full px-5 py-4 text-left transition group ${
    active ? "bg-green-50" : "hover:bg-gray-50"
  }`}
>

          {/* Active indicator */}
          {active && (
            <span className="absolute left-0 top-0 h-full w-1 bg-green-600 rounded-r" />
          )}

          <div className="flex flex-col gap-0.5">

  {/* ✅ Track ID */}
  <span className="text-[11px] uppercase tracking-wide text-gray-400">
    Track ID: {tr.id}
  </span>

  {/* ✅ Track Title */}
  <span
    className={`text-sm font-semibold ${
      active ? "text-green-700" : "text-gray-800"
    }`}
  >
    {tr.title}
  </span>

  {/* ✅ Assessment count */}
  <span className="text-xs text-gray-500 mt-1">
    Assessed:{" "}
    <span className="font-semibold text-green-700">
      {trackStats[tr.id]?.assessed ?? 0}
    </span>
    {" / "}
    {trackStats[tr.id]?.total ?? 0}
  </span>

  {/* ✅ Progress bar (UNCHANGED) */}
  {trackStats[tr.id] && (
    <div className="mt-1 w-full bg-gray-200 rounded h-1">
      <div
  className={`${getProgressColor(
    trackStats[tr.id]?.assessed ?? 0,
    trackStats[tr.id]?.total ?? 0
  )} h-1 rounded transition-all duration-500`}
        style={{
          width: `${
            trackStats[tr.id].total === 0
              ? 0
              : (trackStats[tr.id].assessed /
                 trackStats[tr.id].total) * 100
          }%`
        }}
      />
    </div>
  )}
          </div>
        </button>
      );
    })}
  </div>

</aside>
{isSidebarOpen && (
  <div
    onClick={() => setIsSidebarOpen(false)}
    className="fixed inset-0 bg-black/40 z-40 md:hidden"
  />
)}


  {/* 🟢 RIGHT CONTENT */}
  {/* 🟢 RIGHT CONTENT */}
<section className="flex-1 p-4 md:p-6 overflow-auto bg-green-50/40">

  {/* 📱 MOBILE: Track selector button */}
  <div className="mb-4 md:hidden">
    <button
      onClick={() => setIsSidebarOpen(true)}
      className="
        w-full flex items-center justify-between
        px-4 py-2 rounded-lg
        bg-white border border-green-200
        text-green-700 font-semibold
      "
    >
      {selectedTrackId
        ? `Track ${selectedTrackId}`
        : "Select Track"}
      <span className="text-lg">☰</span>
    </button>
  </div>

  {/* 🟢 MAIN CONTENT */}
  {selectedTrackId ? (
    <TrackDetails
      eventId={local._id}
      trackId={selectedTrackId}
      local={local}
      studentCoordinator={studentCoordinator}
      sessionChairs={sessionChairs}
      onToggleAssessmentLock={toggleAssessmentLock}
    />
  ) : (
    <div className="text-gray-600">
      Select a track to view details
    </div>
  )}

</section>


</div>




  
      

      {/* Save confirmation modal */}
      {saveConfirmOpen && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-green-100/60 backdrop-blur-sm px-4">
          <div className="bg-white/95 border border-green-200 rounded-xl p-6 shadow-xl">
            <div className="text-green-700 font-semibold text-lg">
              ✅ Changes saved successfully!
            </div>
          </div>
        </div>
      )}

      {/* Fixed Save All (bottom-right) */}
      <div className="fixed bottom-6 right-6 z-50">
      </div>
    </div>
  );
  
}