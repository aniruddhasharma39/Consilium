import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { API_BASE, ASSESSMENT_CRITERIA } from "../constants.js";
import Header from "../components/Header.jsx";
import TrackCard from "../components/TrackCard.jsx";
import AssessmentModal from "../components/AssessmentModal.jsx";
import AssessmentSummary from "../components/AssessmentSummary.jsx";

function SessionChairConsole() {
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
  const [showSummary, setShowSummary] = useState(false);
 const normalizeParticipants = (list) =>
  list.map((p) => ({
    ...p,
    _id: p._id,                 // Mongo ID (ONLY identity)
    paperId: p.paperId,         // display only
   assessment: p.assessment || null,

  }));



  // ✅ ADDED: profile visibility control
  const [showProfile, setShowProfile] = useState(false);

  const storedEmail = sessionStorage.getItem("care_email");

  /* ---------------- LOAD SESSION DATA (UNCHANGED LOGIC) ---------------- */
  useEffect(() => {
    if (!storedEmail) {
      setError("Session expired. Please login again.");
      setLoading(false);
      return;
    }

    const load = async () => {
      try {
        const res = await fetch(
          `${API_BASE}/api/session/${encodeURIComponent(storedEmail)}`
        );
        const data = await res.json();

        if (!res.ok || !data.success) {
          setError(data.message || "Failed to load session data.");
          return;
        }

        setChair(data.chair || {});
        setTrack(data.track || {});

        const pRes = await fetch(
          `${API_BASE}/api/student/participants?eventId=${data.chair.eventId}&trackId=${data.chair.trackId}`
        );

        const pData = await pRes.json();
        setParticipants(normalizeParticipants(pData.participants || []));
        setError(null);
      } catch (err) {
        console.error("Failed loading session data:", err);
        setError("Unable to reach server.");
      } finally {
        setLoading(false);
      }
    };

    load();
    
  }, []);

  useEffect(() => {
    if (!chair?.eventId || !chair?.trackId) return;

    refreshTrackLock();
    const i = setInterval(refreshTrackLock, 10000);

    return () => clearInterval(i);
  }, [chair]);


  /* ---------------- LOGOUT (FIXED) ---------------- */
  const handleLogout = () => {
    sessionStorage.clear();
    navigate("/login");
  };

  /* ---------------- ASSESSMENT HELPERS (UNCHANGED) ---------------- */
const openAssessmentFromIndex = async (i) => {
  const locked = await refreshTrackLock();

  if (locked) {
    alert("Assessment is locked by admin.");
    return;
  }

  setAssessmentIndex(i);
  setAssessmentOpen(true);
};




  const startAssessment = async () => {
  const locked = await refreshTrackLock();

  if (locked) {
    alert("Assessment is locked by admin.");
    return;
  }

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

const refreshTrackLock = async () => {
  try {
    const res = await fetch(
      `${API_BASE}/api/session/track-status?eventId=${chair.eventId}&trackId=${chair.trackId}`
    );

    if (!res.ok) {
      console.error("Track lock fetch failed");
      return false; // ✅ NEVER assume locked
    }

    const data = await res.json();

    if (data.success) {
      setTrack((prev) => ({
        ...prev,
        assessmentLocked: data.assessmentLocked,
      }));
      return data.assessmentLocked;
    }

    return false;
  } catch (err) {
    console.error("Track lock fetch error:", err);
    return false;
  }
};



const persistParticipants = async ({ participantId, present, assessment }) => {
  const res = await fetch(
    `${API_BASE}/api/session/participants/${participantId}/assessment`,
    {
      method: "PATCH", // ✅ MUST MATCH BACKEND
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ present, assessment }),
    }
  );

  if (res.status === 403) {
    return { locked: true };
  }

  const data = await res.json();

  if (!res.ok || !data.success) {
    console.error("Assessment save failed:", data);
    return { success: false };
  }

  return { success: true, participant: data.participant };
};



const saveAssessmentAndProceed = async (idx, assessmentObj) => {
  if (track.assessmentLocked) {
    alert("Assessment is locked by admin.");
    return;
  }

  const result = await persistParticipants({
  participantId: participants[idx]._id, // Mongo _id ONLY
  present: assessmentObj.present,
  assessment: assessmentObj.assessment,
});


  if (result?.locked) {
    alert("Assessment is locked by admin.");
    return;
  }

  if (result?.success && result.participant) {
  setParticipants((prev) =>
    prev.map((p) =>
      p._id === result.participant._id
        ? result.participant   // ✅ backend is truth
        : p
    )
  );
}

};


const handleFinalSubmit = async () => {
  if (
    !window.confirm(
      "Final submission will lock assessment permanently. Continue?"
    )
  ) {
    return;
  }

  const res = await fetch(
    `${API_BASE}/api/admin/tracks/${chair.eventId}/${chair.trackId}/lock`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ locked: true }),
    }
  );

  const data = await res.json();

  if (data.success) {
  alert("Assessment submitted and locked.");

  // 🔒 HARD LOCK LOCALLY (instant UI update)
  setTrack((prev) => ({
    ...prev,
    assessmentLocked: true,
  }));

  await refreshTrackLock(); // backend confirmation
}else {
    alert("Failed to lock assessment");
  }
};


const handlePrev = () => {
  setAssessmentIndex((i) => Math.max(0, i - 1));
};

const handleNext = () => {
  setAssessmentIndex((i) =>
    Math.min(participants.length - 1, i + 1)
  );
};

 const handleScheduleToLast = (idx) => {
  setParticipants((prev) => {
    const arr = [...prev];
    const [moved] = arr.splice(idx, 1);
    arr.push(moved);
    return arr;
  });

  // keep index valid
  setAssessmentIndex((i) =>
    i >= participants.length - 1 ? participants.length - 2 : i
  );
};



  /* ---------------- LOADING / ERROR UI (UNCHANGED) ---------------- */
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
          <div className="text-red-600 mb-3">{error}</div>
          <button
            onClick={() => {
              sessionStorage.clear();
              navigate("/login");
            }}
            className="px-4 py-2 border rounded"
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  /* ---------------- RENDER ---------------- */
  return (
    <div className="min-h-screen bg-linear-to-br from-green-50 via-green-100 to-green-200 text-gray-800">
      <Header
  user={{
    name: chair?.name || "Session Chair",
    role: "sessionChair",
  }}
  onLogout={handleLogout}
        onProfileClick={() => setShowProfile((v) => !v)} // ✅ FIXED
      />
      <TrackCard
        track={track || { id: "—", title: "No Track", description: "—" }}
        chairs={{
            internal: chair || null,
            external: null,
        }}
        participants={participants}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((v) => !v)} // ✅ FIXED: arrow only
        onStartAssessment={startAssessment}
        onReorderParticipant={reorderParticipant}
        onOpenParticipant={openAssessmentFromIndex}
      />

      <AssessmentModal
        open={assessmentOpen}
        onClose={() => setAssessmentOpen(false)}
        participants={participants}
        currentIndex={assessmentIndex}
        onSaveAndNext={saveAssessmentAndProceed}
        track={track}
        persistParticipants={persistParticipants}
        onNext={() => {
          if (assessmentIndex < participants.length - 1) {
            setAssessmentIndex((i) => i + 1);
          } else {
            setAssessmentOpen(false);
          }
        }}
        onPrev={handlePrev}
        onScheduleToLast={handleScheduleToLast}
      />


      <div className="mt-6 flex justify-between items-center px-6 py-4 bg-white border-t shadow-sm">
  <button
    onClick={() => setShowSummary(true)}
    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded font-medium"
  >
    View Summary
  </button>

<button
  onClick={handleFinalSubmit}
  disabled={track.assessmentLocked}
  className={`px-4 py-2 rounded font-semibold ${
    track.assessmentLocked
      ? "bg-gray-400 cursor-not-allowed"
      : "bg-red-600 hover:bg-red-700 text-white"
  }`}
>
  {track.assessmentLocked ? "Assessment Locked" : "Final Submit"}
</button>


</div>

    {showSummary && (
      <AssessmentSummary
        participants={participants}
        onClose={() => setShowSummary(false)}
      />
    )}


    </div>
  );
}


/* ----------------------------- App Routes ------------------------------ */
/* IMPORTANT: useLocation() must be used inside BrowserRouter context, so
   we create AppRoutes which uses that hook and is rendered inside BrowserRouter.