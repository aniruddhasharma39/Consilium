// src/App.jsx
import React, { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useNavigate,
  useParams,
  useLocation,
  Navigate,
} from "react-router-dom";
import Login from "./Login";
import "./index.css";
const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

/* ----------------------------- Shared Header ----------------------------- */
function Header({ user, onLogout }) {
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
          <button
            onClick={() => setOpen((v) => !v)}
            className="flex items-center gap-2 rounded-full px-3 py-2 hover:bg-green-50"
            aria-haspopup="true"
            aria-expanded={open}
          >
            <div className="w-10 h-10 bg-green-600 text-white flex items-center justify-center rounded-full font-semibold">
              {user.name[0].toUpperCase()}
            </div>
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-sm font-semibold">{user.name}</span>
              <span className="text-xs text-green-700">{user.role}</span>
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

/* -------------------------------- Dashboard -------------------------------- */
function Dashboard({ events, refreshEvents }) {
  return (
    <main className="flex-1 px-6 py-6 w-full">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">Events</h2>
        <Link
          to="/create"
          className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md font-semibold"
        >
          Create Event
        </Link>
      </div>

      <div className="space-y-4">
        {!events || events.length === 0 ? (
          <div className="p-6 bg-white/80 border border-green-200 rounded-lg text-gray-600">
            No events yet. Click “Create Event” to start.
          </div>
        ) : (
          events.map((ev) => {
            const participantsCount = Object.values(
              ev.participants || {}
            ).reduce((acc, list) => acc + (list?.length || 0), 0);
            return (
              <div
                key={ev._id || ev.id}
                className="flex items-center justify-between bg-white/80 border border-green-200 rounded-2xl p-5 shadow-sm"
              >
                <div className="flex-1 pr-6">
                  <h3 className="font-semibold text-green-700 text-lg">
                    {ev.title}
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">
                    {ev.description || "No description"}
                  </p>
                  <p className="text-sm text-gray-500 mt-2">
                    Date: {ev.date || "—"}
                  </p>
                </div>

                <div className="flex items-center gap-8">
                  <div className="text-center">
                    <div className="text-sm text-gray-500">Tracks</div>
                    <div className="text-lg font-semibold text-gray-800">
                      {ev.tracks?.length || 0}
                    </div>
                  </div>

                  <div className="text-center">
                    <div className="text-sm text-gray-500">Chairs</div>
                    <div className="text-lg font-semibold text-gray-800">
                      {ev.sessionChairs?.length || 0}
                    </div>
                  </div>

                  <div className="text-center">
                    <div className="text-sm text-gray-500">Participants</div>
                    <div className="text-lg font-semibold text-gray-800">
                      {participantsCount}
                    </div>
                  </div>

                  <div>
                    <Link
                      to={`/event/${ev._id || ev.id}`}
                      className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md font-semibold"
                    >
                      View / Edit Details
                    </Link>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </main>
  );
}

/* --------------------------- Create Event Wizard -------------------------- */
/* This corresponds to the large wizard you previously had. I preserved behavior.
   It supports create and edit flows depending on props passed in. */

function CreateEvent({
  onEventSaved,
  events = [],
  isEdit = false,
  editEventId = null,
  setEvents,
}) {
  const navigate = useNavigate();

  // steps
  const stepDefs = [
    { id: 1, label: "Basic Details" },
    { id: 2, label: "Tracks" },
    { id: 3, label: "Session Chairs" },
    { id: 4, label: "Participants" },
  ];
  const [activeStep, setActiveStep] = useState(1);
  const [completed, setCompleted] = useState([]);

  // if editing an existing event, prefill
  const findEventToEdit = () => {
    if (!isEdit || !editEventId) return null;
    return (
      events.find((e) => e._id === editEventId || e.id === editEventId) || null
    );
  };

  useEffect(() => {
    const ev = findEventToEdit();
    if (ev) {
      setEvent({
        id: ev._id || ev.id,
        title: ev.title || "",
        description: ev.description || "",
        date: ev.date || "",
        tracks: (ev.tracks || []).map((t) => ({ ...t })),
        sessionChairs: (ev.sessionChairs || []).map((s) => ({ ...s })),
        participants: ev.participants || {},
      });
      // mark completed steps heuristically
      if (ev.title && ev.date)
        setCompleted((prev) => (prev.includes(1) ? prev : [...prev, 1]));
      if (ev.tracks && ev.tracks.length > 0)
        setCompleted((prev) => (prev.includes(2) ? prev : [...prev, 2]));
      if (ev.sessionChairs && ev.sessionChairs.length > 0)
        setCompleted((prev) => (prev.includes(3) ? prev : [...prev, 3]));
      if (ev.participants && Object.keys(ev.participants).length > 0)
        setCompleted((prev) => (prev.includes(4) ? prev : [...prev, 4]));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isEdit, editEventId]);

  // main event object (local while creating)
  const [event, setEvent] = useState({
    id: Date.now().toString(),
    title: "",
    description: "",
    date: "",
    tracks: [], // {id,title,description}
    sessionChairs: [], // {id,name,email,phone,type,password,trackId}
    participants: {}, // keyed by trackId -> array of participants
  });

  const [successMessage, setSuccessMessage] = useState("");

  /* ---------------------------- Step 1 (Basic) ---------------------------- */
  const step1Valid = event.title.trim() && event.date.trim();

  /* ---------------------------- Step 2 (Tracks) --------------------------- */
  const [tTitle, setTTitle] = useState("");
  const [tDesc, setTDesc] = useState("");
  const addTrack = () => {
    if (!tTitle.trim() || !tDesc.trim()) {
      alert("Track title and description are required.");
      return;
    }
    const id = (event.tracks.length + 1).toString().padStart(3, "0");
    const newTrack = {
      id,
      title: tTitle.trim(),
      description: tDesc.trim(),
      meetingLink: "",
    };
    setEvent((ev) => ({ ...ev, tracks: [...ev.tracks, newTrack] }));
    setTTitle("");
    setTDesc("");
  };
  const deleteTrack = (id) => {
    if (!confirm("Delete track and its participants/chairs?")) return;
    setEvent((ev) => ({
      ...ev,
      tracks: ev.tracks.filter((tr) => tr.id !== id),
      sessionChairs: ev.sessionChairs.filter((ch) => ch.trackId !== id),
      participants: Object.fromEntries(
        Object.entries(ev.participants || {}).filter(([k]) => k !== id)
      ),
    }));
  };
  const step2Valid = event.tracks.length > 0;

  /* -------------------------- Step 3 (Session Chairs) ---------------------- */
  const [chairForm, setChairForm] = useState({
    id: "",
    name: "",
    email: "",
    phone: "",
    type: "",
    password: "",
    trackId: "",
  });

  const emailValid = (em) => /\S+@\S+\.\S+/.test(em);
  const phoneValid = (ph) => /^\d{10}$/.test(ph);

  const genChairId = () =>
    `SCH${(event.sessionChairs.length + 1).toString().padStart(3, "0")}`;

  const genAutoPassword = (name) => {
    if (!name) return "";
    const first = name.trim().split(" ")[0].toLowerCase();
    return `${first}123`;
  };

  const addChair = () => {
    const { name, email, phone, type, password, trackId } = chairForm;
    if (!name.trim()) return alert("Name required");
    if (!emailValid(email)) return alert("Valid email required");
    if (!phoneValid(phone)) return alert("Valid 10-digit phone required");
    if (!type) return alert("Please select Internal or External");
    if (!trackId) return alert("Please assign a track");

    // auto-generate password if empty
    const realPass =
      password && password.trim() ? password.trim() : genAutoPassword(name);

    // ensure no duplicate same type per track
    const conflict = event.sessionChairs.find(
      (c) =>
        c.trackId === trackId && c.type.toLowerCase() === type.toLowerCase()
    );
    if (conflict) {
      return alert(
        `A ${type} chair is already assigned to this track (${conflict.name}).`
      );
    }

    const newChair = { ...chairForm, id: genChairId(), password: realPass };
    setEvent((ev) => ({
      ...ev,
      sessionChairs: [...ev.sessionChairs, newChair],
    }));
    setChairForm({
      id: "",
      name: "",
      email: "",
      phone: "",
      type: "",
      password: "",
      trackId: "",
    });
  };

  const editChair = (id) => {
    const c = event.sessionChairs.find((x) => x.id === id);
    if (!c) return;
    setChairForm({ ...c });
  };

  const updateChair = () => {
    const { id, name, email, phone, type, password, trackId } = chairForm;
    if (!id) return;
    if (!name.trim()) return alert("Name required");
    if (!emailValid(email)) return alert("Valid email required");
    if (!phoneValid(phone)) return alert("Valid 10-digit phone required");
    if (!type) return alert("Please select Internal or External");
    if (!trackId) return alert("Please assign a track");

    // check conflict excluding this id
    const conflict = event.sessionChairs.find(
      (c) =>
        c.trackId === trackId &&
        c.type.toLowerCase() === type.toLowerCase() &&
        c.id !== id
    );
    if (conflict) {
      return alert(
        `A ${type} chair is already assigned to this track (${conflict.name}).`
      );
    }

    setEvent((ev) => ({
      ...ev,
      sessionChairs: ev.sessionChairs.map((c) =>
        c.id === id ? { ...chairForm } : c
      ),
    }));
    setChairForm({
      id: "",
      name: "",
      email: "",
      phone: "",
      type: "",
      password: "",
      trackId: "",
    });
  };

  const deleteChair = (id) => {
    if (!confirm("Delete this chair?")) return;
    setEvent((ev) => ({
      ...ev,
      sessionChairs: ev.sessionChairs.filter((c) => c.id !== id),
    }));
  };

  const getTrackTitle = (trackId) => {
    const t = event.tracks.find((x) => x.id === trackId);
    return t ? t.title : "—";
  };

  // validation: each track must have exactly one internal + one external
  const step3Valid = (() => {
    if (event.tracks.length === 0) return false;
    if (event.sessionChairs.length === 0) return false;
    for (const tr of event.tracks) {
      const chairsForTrack = event.sessionChairs.filter(
        (c) => c.trackId === tr.id
      );
      const types = chairsForTrack.map((c) => c.type.toLowerCase());
      if (
        !(
          chairsForTrack.length === 2 &&
          types.includes("internal") &&
          types.includes("external")
        )
      ) {
        return false;
      }
    }
    return true;
  })();

  /* ------------------------- Step 4 Participants -------------------------- */
  // modal state
  const [participantModalOpen, setParticipantModalOpen] = useState(false);
  const [participantModalTrackId, setParticipantModalTrackId] = useState(null);

  // participant form inside modal
  const [pForm, setPForm] = useState({
    id: "",
    presenterName: "",
    paperTitle: "",
    file: null, // file object
    fileName: "",
    mode: "",
    email: "",
    phone: "",
  });

  const openParticipantModal = (trackId) => {
    setParticipantModalTrackId(trackId);
    setPForm({
      id: "",
      presenterName: "",
      paperTitle: "",
      file: null,
      fileName: "",
      mode: "",
      email: "",
      phone: "",
    });
    setParticipantModalOpen(true);
  };

  const genParticipantId = (trackId) => {
    const list = event.participants?.[trackId] || [];
    const idx = list.length + 1;
    return `${trackId}P${idx.toString().padStart(3, "0")}`; // e.g., 001P001
  };

  const fileIsValid = (file) => {
    if (!file) return false;
    const allowed = [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document", // .docx
    ];
    return allowed.includes(file.type);
  };

  const addParticipant = () => {
    const { presenterName, paperTitle, file, mode, email, phone } = pForm;
    if (!presenterName.trim()) return alert("Presenter name required");
    if (!paperTitle.trim()) return alert("Paper title required");
    if (!file) return alert("Please upload the research paper (.pdf or .docx)");
    if (!fileIsValid(file)) return alert("Invalid file type. Use PDF or DOCX.");
    if (!mode) return alert("Select presentation mode");
    if (!emailValid(email)) return alert("Valid email required");
    if (!phoneValid(phone)) return alert("Valid 10-digit phone required");

    const pid = genParticipantId(participantModalTrackId);
    const saved = {
      participantId: pid,
      presenterName: presenterName.trim(),
      paperTitle: paperTitle.trim(),
      fileName: pForm.fileName || file.name,
      file, // keep file object in state (local)
      mode,
      email,
      phone,
    };

    setEvent((ev) => {
      const current = { ...(ev.participants || {}) };
      if (!current[participantModalTrackId])
        current[participantModalTrackId] = [];
      current[participantModalTrackId] = [
        ...current[participantModalTrackId],
        saved,
      ];
      return { ...ev, participants: current };
    });

    setParticipantModalOpen(false);
    setPForm({
      id: "",
      presenterName: "",
      paperTitle: "",
      file: null,
      fileName: "",
      mode: "",
      email: "",
      phone: "",
    });
  };

  const deleteParticipant = (trackId, participantId) => {
    if (!confirm("Delete participant?")) return;
    setEvent((ev) => {
      const current = { ...(ev.participants || {}) };
      current[trackId] = (current[trackId] || []).filter(
        (p) => p.participantId !== participantId
      );
      return { ...ev, participants: current };
    });
  };

  const step4Valid = (() => {
    // each track must have at least 1 participant
    if (event.tracks.length === 0) return false;
    for (const tr of event.tracks) {
      const list = (event.participants || {})[tr.id] || [];
      if (!list || list.length === 0) return false;
    }
    return true;
  })();

  /* ---------------------------- Save & Next ------------------------------- */
  const markCompleted = (id) => {
    setCompleted((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const saveEventToBackend = async (evToSave) => {
    try {
      // For edit: use PUT (if evToSave.id looks like Mongo _id), else POST
      const existsId = evToSave.id || evToSave._id;
      if (isEdit && existsId) {
        // update the event on backend
        const url = `${API_BASE}/api/admin/events/${existsId}`;
        const res = await fetch(url, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(evToSave),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Failed to update event");
        // reflect update
        if (setEvents)
          setEvents((prev) =>
            prev.map((p) =>
              p._id === existsId || p.id === existsId ? data.event : p
            )
          );
        return { success: true, event: data.event };
      } else {
        const res = await fetch(`${API_BASE}/api/admin/events`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(evToSave),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || "Failed to create event");
        return { success: true, event: data.event };
      }
    } catch (err) {
      console.error("Error saving to backend:", err);
      return { success: false, error: err.message || "" };
    }
  };

  const saveAndNext = async () => {
    if (activeStep === 1) {
      if (!step1Valid) return alert("Please complete required Basic Details.");
      markCompleted(1);
      setActiveStep(2);
    } else if (activeStep === 2) {
      if (!step2Valid) return alert("Please add at least one Track.");
      markCompleted(2);
      setActiveStep(3);
    } else if (activeStep === 3) {
      if (!step3Valid)
        return alert(
          "Each track must have one Internal and one External chair."
        );
      markCompleted(3);
      setActiveStep(4);
    } else if (activeStep === 4) {
      if (!step4Valid)
        return alert("Please add at least one participant for every track.");
      markCompleted(4);

      // Save to backend: either edit or create depending on isEdit
      const payload = {
        ...event,
        // ensure id is consistent when saving
        id: event.id,
      };

      const result = await saveEventToBackend(payload);
      if (!result.success) {
        alert(
          "Error uploading event to backend: " + (result.error || "Unknown")
        );
        return;
      }

      if (isEdit) {
        setSuccessMessage("✅ Changes saved successfully!");
        setTimeout(() => {
          setSuccessMessage("");
          navigate("/");
        }, 1500);
      } else {
        setSuccessMessage(
          "✅ Participants added successfully! Event saved to dashboard."
        );
        // push to parent list if callback exists
        if (onEventSaved) onEventSaved(result.event || payload);
        // we may keep wizard open for more steps per your previous requirement
      }
    }
  };

  useEffect(() => {
    if (successMessage) {
      const t = setTimeout(() => setSuccessMessage(""), 3500);
      return () => clearTimeout(t);
    }
  }, [successMessage]);

  /* ------------------------------- UI Render ----------------------------- */
  return (
    <div className="flex-1 flex">
      {/* leftmost sidebar anchored to left */}
      <aside className="w-64 bg-white/80 border-r border-green-200 min-h-[calc(100vh-80px)] p-4">
        <div className="flex flex-col gap-3 sticky top-6">
          {stepDefs.map((s) => {
            const active = s.id === activeStep;
            const done = completed.includes(s.id);
            return (
              <button
                key={s.id}
                onClick={() => {
                  if (done || active) setActiveStep(s.id);
                }}
                className={`flex items-center gap-3 px-3 py-2 rounded-lg border font-medium text-left transition ${
                  active
                    ? "border-green-500 text-green-700 bg-green-50"
                    : done
                    ? "bg-green-600 text-white"
                    : "border-green-100 text-gray-600 hover:bg-green-50"
                }`}
              >
                <span
                  className={`w-6 h-6 flex items-center justify-center rounded-full font-semibold ${
                    done
                      ? "bg-green-500 text-white"
                      : active
                      ? "border-2 border-green-500 text-green-700"
                      : "border border-gray-300 text-gray-500"
                  }`}
                >
                  {s.id}
                </span>
                <div>
                  <div>{s.label}</div>
                </div>
              </button>
            );
          })}
          <div className="mt-4">
            <Link
              to="/"
              className="text-sm text-gray-600 hover:text-green-700 hover:underline"
            >
              ← Back to Dashboard
            </Link>
          </div>
        </div>
      </aside>

      {/* main content stretches to rightmost */}
      <section className="flex-1 p-6 overflow-auto relative w-full">
        {successMessage && (
          <div className="mb-4 p-3 rounded-md bg-green-50 border border-green-100 text-green-800">
            {successMessage}
          </div>
        )}

        {/* Step 1 */}
        {activeStep === 1 && (
          <div className="w-full max-w-5xl">
            <h2 className="text-xl font-semibold text-gray-800 mb-3">
              Basic Details
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Event Title *
                </label>
                <input
                  value={event.title}
                  onChange={(e) =>
                    setEvent({ ...event, title: e.target.value })
                  }
                  className="w-full border border-green-200 rounded-md px-3 py-2 focus:ring-2 focus:ring-green-300"
                  placeholder="Enter event title"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Description
                </label>
                <textarea
                  value={event.description}
                  onChange={(e) =>
                    setEvent({ ...event, description: e.target.value })
                  }
                  className="w-full border border-green-200 rounded-md px-3 py-2 focus:ring-2 focus:ring-green-300"
                  rows={4}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Event Date *
                </label>
                <input
                  type="date"
                  value={event.date}
                  onChange={(e) => setEvent({ ...event, date: e.target.value })}
                  className="w-full border border-green-200 rounded-md px-3 py-2 focus:ring-2 focus:ring-green-300"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 2 */}
        {activeStep === 2 && (
          <div className="max-w-4xl">
            <h2 className="text-xl font-semibold text-gray-800 mb-3">Tracks</h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Track Title *
                </label>
                <input
                  value={tTitle}
                  onChange={(e) => setTTitle(e.target.value)}
                  className="w-full border border-green-200 rounded-md px-3 py-2"
                  placeholder="e.g. AI & ML"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Description *
                </label>
                <textarea
                  value={tDesc}
                  onChange={(e) => setTDesc(e.target.value)}
                  className="w-full border border-green-200 rounded-md px-3 py-2"
                  rows={3}
                  placeholder="Track scope"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={addTrack}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                >
                  Add Track
                </button>
              </div>

              {event.tracks.length > 0 && (
                <div className="mt-4 space-y-2">
                  {event.tracks.map((tr) => (
                    <div
                      key={tr.id}
                      className="flex justify-between items-start border border-green-100 rounded-md p-3 bg-white"
                    >
                      <div>
                        <p className="font-semibold text-green-700">
                          {tr.id} — {tr.title}
                        </p>
                        <p className="text-sm text-gray-600">
                          {tr.description}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <button
                          onClick={() => deleteTrack(tr.id)}
                          className="text-sm text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Step 3 */}
        {activeStep === 3 && (
          <div className="max-w-4xl">
            <h2 className="text-xl font-semibold text-gray-800 mb-3">
              Session Chairs
            </h2>

            <div className="grid sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Name *
                </label>
                <input
                  value={chairForm.name}
                  onChange={(e) =>
                    setChairForm({ ...chairForm, name: e.target.value })
                  }
                  className="w-full border border-green-200 rounded-md px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Email *
                </label>
                <input
                  value={chairForm.email}
                  onChange={(e) =>
                    setChairForm({ ...chairForm, email: e.target.value })
                  }
                  className="w-full border border-green-200 rounded-md px-3 py-2"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Phone *
                </label>
                <input
                  value={chairForm.phone}
                  onChange={(e) =>
                    setChairForm({ ...chairForm, phone: e.target.value })
                  }
                  className="w-full border border-green-200 rounded-md px-3 py-2"
                  placeholder="10 digits"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Type *
                </label>
                <select
                  value={chairForm.type}
                  onChange={(e) =>
                    setChairForm({ ...chairForm, type: e.target.value })
                  }
                  className="w-full border border-green-200 rounded-md px-3 py-2"
                >
                  <option value="">Select</option>
                  <option>Internal</option>
                  <option>External</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Password (auto-generated if left empty)
                </label>
                <input
                  type="text"
                  value={chairForm.password}
                  onChange={(e) =>
                    setChairForm({ ...chairForm, password: e.target.value })
                  }
                  className="w-full border border-green-200 rounded-md px-3 py-2"
                  placeholder="Leave blank to auto-generate"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Assign Track *
                </label>
                <select
                  value={chairForm.trackId}
                  onChange={(e) =>
                    setChairForm({ ...chairForm, trackId: e.target.value })
                  }
                  className="w-full border border-green-200 rounded-md px-3 py-2"
                >
                  <option value="">Select Track</option>
                  {event.tracks.map((tr) => (
                    <option key={tr.id} value={tr.id}>
                      {tr.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-2 mb-4">
              {chairForm.id ? (
                <button
                  onClick={updateChair}
                  className="px-4 py-2 bg-yellow-500 text-white rounded-md"
                >
                  Update Chair
                </button>
              ) : (
                <button
                  onClick={addChair}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                >
                  Add Chair
                </button>
              )}
            </div>

            {!step3Valid && event.sessionChairs.length > 0 && (
              <div className="p-3 bg-red-50 border border-red-100 text-red-700 rounded-md mb-4">
                ⚠ Each track must have exactly one Internal and one External
                chair.
              </div>
            )}

            {event.sessionChairs.length > 0 && (
              <div className="space-y-2">
                {event.sessionChairs.map((c) => (
                  <div
                    key={c.id}
                    className="flex justify-between items-start border border-green-100 rounded-md p-3 bg-white"
                  >
                    <div>
                      <p className="font-semibold text-green-700">
                        {c.id} • {c.name}{" "}
                        <span className="text-sm text-gray-500">
                          ({c.type})
                        </span>
                      </p>
                      <p className="text-sm text-gray-600">
                        Email: {c.email} • Phone: {c.phone}
                      </p>
                      <p className="text-sm text-gray-500">
                        Track: {getTrackTitle(c.trackId)}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <div className="flex gap-2">
                        <button
                          onClick={() => editChair(c.id)}
                          className="text-sm text-blue-600 hover:underline"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteChair(c.id)}
                          className="text-sm text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                      <span className="text-xs text-green-600">
                        ✔ Invitation sent on save
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Step 4 Participants */}
        {activeStep === 4 && (
          <div className="max-w-5xl">
            <h2 className="text-xl font-semibold text-gray-800 mb-3">
              Participants
            </h2>

            {event.tracks.length === 0 && (
              <div className="p-4 bg-yellow-50 border border-yellow-100 rounded-md text-yellow-700">
                Add tracks first in Step 2.
              </div>
            )}

            <div className="space-y-3 mt-4">
              {event.tracks.map((tr) => {
                const participantsForTrack =
                  (event.participants || {})[tr.id] || [];
                const chairsForTrack = event.sessionChairs.filter(
                  (c) => c.trackId === tr.id
                );
                const internal = chairsForTrack.find(
                  (c) => c.type.toLowerCase() === "internal"
                );
                const external = chairsForTrack.find(
                  (c) => c.type.toLowerCase() === "external"
                );

                return (
                  <details
                    key={tr.id}
                    className="group border border-green-100 rounded-md bg-white"
                  >
                    <summary className="flex items-center justify-between px-4 py-3 cursor-pointer">
                      <div>
                        <div className="font-semibold text-green-700">
                          {tr.id} — {tr.title}
                        </div>
                        <div className="text-sm text-gray-600">
                          {tr.description}
                        </div>
                        <div className="text-sm text-gray-500 mt-1">
                          Chairs:{" "}
                          {internal ? internal.name + " (Internal)" : "—"},{" "}
                          {external ? external.name + " (External)" : "—"}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            openParticipantModal(tr.id);
                          }}
                          className="px-3 py-2 bg-green-600 text-white rounded-md text-sm hover:bg-green-700"
                        >
                          Add Participant
                        </button>
                      </div>
                    </summary>

                    <div className="px-4 pb-4">
                      {participantsForTrack.length === 0 ? (
                        <div className="py-4 text-gray-600">
                          No participants yet for this track.
                        </div>
                      ) : (
                        <div className="space-y-2 mt-3">
                          {participantsForTrack.map((p) => (
                            <div
                              key={p.participantId}
                              className="flex justify-between items-start border border-green-50 rounded-md p-3 bg-green-50/30"
                            >
                              <div>
                                <p className="font-semibold text-green-700">
                                  {p.participantId} • {p.presenterName}
                                </p>
                                <p className="text-sm text-gray-700">
                                  {p.paperTitle}
                                </p>
                                <p className="text-sm text-gray-600 mt-1">
                                  Mode: {p.mode} • Email: {p.email} • Phone:{" "}
                                  {p.phone}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                  File: {p.fileName}
                                </p>
                              </div>
                              <div className="flex flex-col items-end gap-2">
                                <div className="flex gap-2">
                                  <button
                                    onClick={() => {
                                      // populate modal with participant data for edit
                                      setParticipantModalTrackId(tr.id);
                                      setPForm({
                                        id: p.participantId,
                                        presenterName: p.presenterName,
                                        paperTitle: p.paperTitle,
                                        file: p.file,
                                        fileName: p.fileName,
                                        mode: p.mode,
                                        email: p.email,
                                        phone: p.phone,
                                      });
                                      setParticipantModalOpen(true);
                                    }}
                                    className="text-sm text-blue-600 hover:underline"
                                  >
                                    Edit
                                  </button>

                                  <button
                                    onClick={() =>
                                      deleteParticipant(tr.id, p.participantId)
                                    }
                                    className="text-sm text-red-600 hover:underline"
                                  >
                                    Delete
                                  </button>
                                </div>
                                <button
                                  onClick={() =>
                                    alert(
                                      "Preview not implemented - file stored in local state."
                                    )
                                  }
                                  className="text-sm bg-white px-3 py-1 rounded-md border border-green-100"
                                >
                                  Preview
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </details>
                );
              })}
            </div>
          </div>
        )}

        {/* Fixed Save & Next (bottom-right of viewport) */}
        <div className="fixed bottom-6 right-6 z-40">
          <button
            onClick={saveAndNext}
            className={`px-6 py-3 rounded-lg font-semibold shadow-md transition ${
              (activeStep === 1 && step1Valid) ||
              (activeStep === 2 && step2Valid) ||
              (activeStep === 3 && step3Valid) ||
              (activeStep === 4 && step4Valid)
                ? "bg-green-600 hover:bg-green-700 text-white"
                : "bg-gray-300 text-gray-500 cursor-not-allowed"
            }`}
          >
            Save & Next
          </button>
        </div>

        {/* Participant Modal */}
        {participantModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-green-100/60 backdrop-blur-sm px-4">
            <div className="relative w-full max-w-2xl bg-white/95 border border-green-200 rounded-2xl shadow-xl p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-3">
                Add Participant — Track {participantModalTrackId}
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Participant ID
                  </label>
                  <div className="mt-1 text-sm text-gray-800 font-semibold">
                    {pForm.id || genParticipantId(participantModalTrackId)}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Presenter Name *
                  </label>
                  <input
                    value={pForm.presenterName}
                    onChange={(e) =>
                      setPForm({ ...pForm, presenterName: e.target.value })
                    }
                    className="w-full border border-green-200 rounded-md px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Paper Title *
                  </label>
                  <input
                    value={pForm.paperTitle}
                    onChange={(e) =>
                      setPForm({ ...pForm, paperTitle: e.target.value })
                    }
                    className="w-full border border-green-200 rounded-md px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Research Paper (PDF / DOCX) *
                  </label>
                  <input
                    type="file"
                    accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setPForm({ ...pForm, file, fileName: file.name });
                      }
                    }}
                    className="w-full"
                  />
                  {pForm.fileName && (
                    <div className="text-xs text-gray-500 mt-1">
                      {pForm.fileName}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Presentation Mode *
                  </label>
                  <select
                    value={pForm.mode}
                    onChange={(e) =>
                      setPForm({ ...pForm, mode: e.target.value })
                    }
                    className="w-full border border-green-200 rounded-md px-3 py-2"
                  >
                    <option value="">Select</option>
                    <option>Online</option>
                    <option>Offline</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Presenter Email *
                  </label>
                  <input
                    value={pForm.email}
                    onChange={(e) =>
                      setPForm({ ...pForm, email: e.target.value })
                    }
                    className="w-full border border-green-200 rounded-md px-3 py-2"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700">
                    Presenter Phone *
                  </label>
                  <input
                    value={pForm.phone}
                    onChange={(e) =>
                      setPForm({ ...pForm, phone: e.target.value })
                    }
                    className="w-full border border-green-200 rounded-md px-3 py-2"
                    placeholder="10 digits"
                  />
                </div>
              </div>

              {/* modal footer: Save Participant bottom-right inside modal */}
              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() => {
                    setParticipantModalOpen(false);
                  }}
                  className="px-4 py-2 rounded-md border border-green-100"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    addParticipant();
                  }}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"
                >
                  Save Participant
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

/* -------------------------- Event Details Page -------------------------- */
function EventDetails({ events, setEvents }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [local, setLocal] = useState(null);
  const [meetingModalOpen, setMeetingModalOpen] = useState(false);
  const [meetingModalTrackId, setMeetingModalTrackId] = useState(null);
  const [meetingUrl, setMeetingUrl] = useState("");
  const [saveConfirmOpen, setSaveConfirmOpen] = useState(false);

  useEffect(() => {
    const ev = events.find((e) => e._id === id || e.id === id);
    if (ev) {
      setLocal({
        ...ev,
        participants: ev.participants || {},
        tracks: (ev.tracks || []).map((t) => ({
          ...t,
          meetingLink: t.meetingLink || "",
        })),
      });
    } else {
      // Attempt to fetch single event from backend (if the list wasn't complete)
      (async () => {
        try {
          const res = await fetch(
            `${API_BASE}/api/admin/events/${encodeURIComponent(id)}`
          );
          if (res.ok) {
            const data = await res.json();
            if (data.success) {
              setLocal({
                ...data.event,
                participants: data.event.participants || {},
                tracks: (data.event.tracks || []).map((t) => ({
                  ...t,
                  meetingLink: t.meetingLink || "",
                })),
              });
            }
          }
        } catch (err) {
          console.error("Fetching single event failed:", err);
        }
      })();
    }
  }, [events, id]);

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

  // Helpers
  const updateTrackMeeting = (trackId, url) => {
    setLocal((l) => ({
      ...l,
      tracks: l.tracks.map((t) =>
        t.id === trackId ? { ...t, meetingLink: url } : t
      ),
    }));
  };

  const openMeetingModal = (trackId) => {
    const tr = local.tracks.find((t) => t.id === trackId);
    setMeetingUrl(tr?.meetingLink || "");
    setMeetingModalTrackId(trackId);
    setMeetingModalOpen(true);
  };

  const saveMeetingFromModal = () => {
    updateTrackMeeting(meetingModalTrackId, meetingUrl.trim());
    setMeetingModalOpen(false);
    setMeetingModalTrackId(null);
    setMeetingUrl("");
  };

  const updateLocalToGlobal = async () => {
    // Validation: for any track, if any participant is online, meetingLink must be present
    for (const tr of local.tracks) {
      const parts = local.participants?.[tr.id] || [];
      const hasOnline = parts.some((p) => p.mode === "Online");
      if (hasOnline && (!tr.meetingLink || !tr.meetingLink.trim())) {
        alert(
          `Track ${tr.id} (${tr.title}) must have a meeting link because it has online participants.`
        );
        openMeetingModal(tr.id);
        return false;
      }
    }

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

  return (
    <div className="flex-1 p-6 overflow-auto">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="text-2xl font-semibold text-gray-800">
            {local.title}
          </h2>
          <p className="text-sm text-gray-600">{local.description}</p>
          <p className="text-sm text-gray-500 mt-1">Date: {local.date}</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigate("/")}
            className="px-4 py-2 rounded-md border"
          >
            Back to Dashboard
          </button>
          <button
            onClick={updateLocalToGlobal}
            className="px-4 py-2 bg-green-600 text-white rounded-md"
          >
            Save All Changes
          </button>
        </div>
      </div>

      {/* Tracks Section */}
      <div className="space-y-4">
        <section className="bg-white/95 border border-green-100 rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-lg text-gray-800">Tracks</h3>
          </div>

          <div className="space-y-3">
            {local.tracks.map((tr) => (
              <details
                key={tr.id}
                className="group border border-green-100 rounded-xl bg-gradient-to-r from-white to-green-50/40"
              >
                <summary className="flex items-center justify-between px-4 py-3 cursor-pointer">
                  <div>
                    <div className="font-semibold text-green-700">
                      {tr.id} — {tr.title}
                    </div>
                    <div className="text-sm text-gray-600">
                      {tr.description}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="text-sm text-gray-600">
                      {tr.meetingLink ? "Link set" : "No link"}
                    </div>
                    <button
                      onClick={(e) => {
                        e.preventDefault();
                        openMeetingModal(tr.id);
                      }}
                      className="px-3 py-1 bg-green-600 text-white rounded-md text-sm"
                    >
                      Add / Edit Meeting Link
                    </button>
                  </div>
                </summary>
                <div className="px-4 pb-4">
                  <div className="text-sm text-gray-700 mt-2">
                    Meeting Link:{" "}
                    {tr.meetingLink ? (
                      <a
                        href={tr.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="text-green-700 hover:underline"
                      >
                        {tr.meetingLink}
                      </a>
                    ) : (
                      <span className="text-gray-500">Not set</span>
                    )}
                  </div>
                </div>
              </details>
            ))}
          </div>
        </section>

        {/* Session Chairs grouped by track */}
        <section className="bg-white/95 border border-green-100 rounded-2xl p-4">
          <h3 className="font-semibold text-lg text-gray-800 mb-3">
            Session Chairs
          </h3>
          <div className="space-y-3">
            {local.tracks.map((tr) => {
              const chairs = (local.sessionChairs || []).filter(
                (c) => c.trackId === tr.id
              );
              return (
                <div
                  key={tr.id}
                  className="border border-green-50 rounded-md p-3 bg-white"
                >
                  <div className="font-semibold text-green-700">
                    {tr.id} — {tr.title}
                  </div>
                  <div className="mt-2 grid sm:grid-cols-2 gap-2">
                    {chairs.length === 0 ? (
                      <div className="text-sm text-gray-600">
                        No chairs assigned.
                      </div>
                    ) : (
                      chairs.map((c) => (
                        <div
                          key={c.id}
                          className="p-2 border border-green-100 rounded-md"
                        >
                          <div className="font-medium text-gray-800">
                            {c.name}{" "}
                            <span className="text-sm text-gray-500">
                              ({c.type})
                            </span>
                          </div>
                          <div className="text-sm text-gray-600">
                            Email: {c.email}
                          </div>
                          <div className="text-sm text-gray-600">
                            Phone: {c.phone}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Participants grouped by track */}
        <section className="bg-white/95 border border-green-100 rounded-2xl p-4">
          <h3 className="font-semibold text-lg text-gray-800 mb-3">
            Participants
          </h3>
          <div className="space-y-3">
            {local.tracks.map((tr) => {
              const parts = (local.participants || {})[tr.id] || [];
              return (
                <details
                  key={tr.id}
                  className="group border border-green-100 rounded-xl bg-white"
                >
                  <summary className="flex items-center justify-between px-4 py-3 cursor-pointer">
                    <div>
                      <div className="font-semibold text-green-700">
                        {tr.id} — {tr.title}
                      </div>
                      <div className="text-sm text-gray-600">
                        {tr.description}
                      </div>
                    </div>
                    <div className="text-sm text-gray-600">
                      {parts.length} participant(s)
                    </div>
                  </summary>

                  <div className="px-4 pb-4 space-y-2">
                    {parts.length === 0 ? (
                      <div className="py-3 text-gray-600">
                        No participants in this track.
                      </div>
                    ) : (
                      parts.map((p) => (
                        <div
                          key={p.participantId}
                          className="flex justify-between items-start border border-green-50 rounded-md p-3 bg-green-50/40"
                        >
                          <div>
                            <div className="font-semibold text-green-700">
                              {p.participantId} • {p.presenterName}
                            </div>
                            <div className="text-sm text-gray-700">
                              {p.paperTitle}
                            </div>
                            <div className="text-sm text-gray-600 mt-1">
                              Mode: {p.mode} • Email: {p.email} • Phone:{" "}
                              {p.phone}
                            </div>
                            <div className="text-xs text-gray-500 mt-1">
                              File: {p.fileName || "—"}
                            </div>
                            {p.mode === "Online" && (
                              <div className="mt-2 text-sm">
                                Meeting Link:{" "}
                                {tr.meetingLink ? (
                                  <a
                                    className="text-green-700 hover:underline"
                                    href={tr.meetingLink}
                                    target="_blank"
                                    rel="noreferrer"
                                  >
                                    {tr.meetingLink}
                                  </a>
                                ) : (
                                  <span className="text-red-600">Not set</span>
                                )}
                              </div>
                            )}
                          </div>

                          <div className="flex flex-col items-end gap-2">
                            <div className="flex gap-2">
                              <button
                                onClick={() =>
                                  alert(
                                    "Edit participant not implemented in details view"
                                  )
                                }
                                className="text-sm text-blue-600 hover:underline"
                              >
                                Edit
                              </button>
                              <button
                                onClick={() => {
                                  if (!confirm("Delete participant?")) return;
                                  setLocal((l) => {
                                    const current = {
                                      ...(l.participants || {}),
                                    };
                                    current[tr.id] = (
                                      current[tr.id] || []
                                    ).filter(
                                      (pp) =>
                                        pp.participantId !== p.participantId
                                    );
                                    return { ...l, participants: current };
                                  });
                                }}
                                className="text-sm text-red-600 hover:underline"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </details>
              );
            })}
          </div>
        </section>
      </div>

      {/* Meeting link modal */}
      {meetingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-green-100/60 backdrop-blur-sm px-4">
          <div className="w-full max-w-lg bg-white/95 border border-green-200 rounded-2xl p-6 shadow-xl">
            <h3 className="text-lg font-semibold mb-3">
              Meeting Link — Track {meetingModalTrackId}
            </h3>
            <input
              value={meetingUrl}
              onChange={(e) => setMeetingUrl(e.target.value)}
              placeholder="https://zoom.us/..."
              className="w-full border border-green-200 rounded-md px-3 py-2 mb-3"
            />
            <div className="flex justify-end gap-3">
              <button
                onClick={() => {
                  setMeetingModalOpen(false);
                  setMeetingModalTrackId(null);
                  setMeetingUrl("");
                }}
                className="px-4 py-2 rounded-md border"
              >
                Cancel
              </button>
              <button
                onClick={saveMeetingFromModal}
                className="px-4 py-2 bg-green-600 text-white rounded-md"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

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
        <button
          onClick={updateLocalToGlobal}
          className="px-6 py-3 bg-green-600 text-white rounded-lg font-semibold shadow-md"
        >
          Save All Changes
        </button>
      </div>
    </div>
  );
}

/* ------------------------ Session Chair Console ------------------------- */
/* Reused your full SessionChair.jsx logic (preserved). It expects backend route:
   GET /api/session/:email  => { success:true, chair, track, participants }
   PUT /api/admin/events/:eventId => update event participants/tracks
*/
function HeaderSC({ user, onLogout }) {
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
          <button
            onClick={() => setOpen((v) => !v)}
            className="flex items-center gap-2 rounded-full px-3 py-2 hover:bg-green-50"
            aria-haspopup="true"
            aria-expanded={open}
          >
            <div className="w-10 h-10 bg-green-600 text-white flex items-center justify-center rounded-full font-semibold">
              {user?.name ? user.name[0].toUpperCase() : "S"}
            </div>
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-sm font-semibold">
                {user?.name || "Session Chair"}
              </span>
              <span className="text-xs text-green-700">
                {user?.email || ""}
              </span>
              <span className="text-xs text-red-700">
                Session Chair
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

function ProfileCard({ chair, onLogout }) {
  if (!chair) return null;
  return (
    <div className="w-full mt-6 px-6">
      <div className="flex items-center gap-4 bg-white/95 border border-green-100 rounded-2xl p-4">
        <div className="w-20 h-20 rounded-full bg-green-600 flex items-center justify-center text-white font-bold text-2xl">
          {chair.name ? chair.name[0].toUpperCase() : "S"}
        </div>
        <div className="flex-1">
          <div className="text-lg font-semibold text-gray-800">
            {chair.name}
          </div>
          <div className="text-sm text-gray-600">Role: Session Chair</div>
          <div className="text-sm text-gray-600">Email: {chair.email}</div>
          <div className="text-sm text-gray-600">
            Phone: {chair.phone || "—"}
          </div>
        </div>
        <div>
          <button
            onClick={onLogout}
            className="px-3 py-2 rounded-md border text-red-600 hover:bg-red-50"
          >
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

  const totalAssessed = participants.filter(
    (p) => p.assessment && p.assessment._saved === true
  ).length;

  const progressPercent =
    totalSubs > 0 ? Math.round((totalAssessed / totalSubs) * 100) : 0;

  return (
    <div className="w-full mt-6 px-6">
      <div className="bg-white/95 border border-green-100 rounded-2xl p-4">

        {/* HEADER */}
        <div className="flex items-start justify-between">
          <div
            className="flex-1 pr-6 cursor-pointer"
            onClick={onToggleCollapse}
          >
            <div className="text-xl font-semibold text-green-700">
              {track.id} — {track.title}
            </div>

            <div className="text-sm text-gray-600 mt-1">
              {track.description}
            </div>

            <div className="text-sm text-gray-500 mt-2">
              Chairs:{" "}
              {chairs.internal ? `${chairs.internal.name} (Internal)` : "—"},{" "}
              {chairs.external ? `${chairs.external.name} (External)` : "—"}
            </div>

            <div className="text-sm text-gray-500 mt-1">
              Submissions: {totalSubs} • Assessed:{" "}
              <span className="font-semibold text-green-700">
                {totalAssessed}
              </span>
            </div>

            {/* Progress bar */}
            <div className="mt-2 w-full bg-gray-200 rounded h-2">
              <div
                className="bg-green-500 h-2 rounded"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={onToggleCollapse}
              className="px-3 py-2 border rounded-md text-sm text-green-700 hover:bg-green-50"
            >
              {collapsed ? "Expand" : "Collapse"}
            </button>

            <button
              onClick={onStartAssessment}
              className="px-3 py-2 bg-green-600 text-white rounded-md"
            >
              Start Assessment
            </button>
          </div>
        </div>

        {/* LEGEND */}
        {!collapsed && (
          <div className="mt-4 flex gap-4 text-xs text-gray-600">
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 bg-green-200 border"></span> Assessed
            </span>
            <span className="flex items-center gap-1">
              <span className="w-3 h-3 bg-white border"></span> Pending
            </span>
          </div>
        )}

        {/* PARTICIPANTS */}
        {!collapsed && (
          <div className="mt-4 border-t pt-4 space-y-3">
            {!participants || participants.length === 0 ? (
              <div className="text-gray-600">
                No participants assigned yet.
              </div>
            ) : (
              participants.map((p, idx) => {
                const isAssessed =
                  p.assessment &&
                  typeof p.assessment.total === "number" &&
                  p.assessment._saved === true;

                return (
                  <div
                    key={p.participantId}
                    className={`p-3 rounded-md border flex items-center justify-between ${
                      isAssessed
                        ? "bg-green-50 border-green-300"
                        : "bg-white border-gray-200"
                    }`}
                  >
                    {/* LEFT SIDE */}
                    <div className="flex items-start gap-3">
                      <div className="font-medium text-gray-500 w-6">
                        {idx + 1}.
                      </div>

                      <div>
                        <div className="font-semibold text-green-700">
                          {p.participantId} • {p.presenterName}
                        </div>

                        <div className="text-sm text-gray-700">
                          {p.paperTitle}
                        </div>

                        <div className="text-sm text-gray-600">
                          Mode: {p.mode} • Email: {p.email}
                        </div>

                        {isAssessed && (
                          <div className="text-xs font-semibold text-green-700 mt-1">
                            ✔ Assessed
                          </div>
                        )}
                      </div>
                    </div>

                    {/* RIGHT SIDE */}
                    <div className="flex items-center gap-2">
                      <div className="flex flex-col text-xs text-gray-600">
                        <button
                          onClick={() => onReorderParticipant(idx, idx - 1)}
                          disabled={isAssessed}
                          className={`px-2 py-1 rounded border ${
                            isAssessed
                              ? "opacity-40 cursor-not-allowed"
                              : ""
                          }`}
                        >
                          ↑
                        </button>
                        <button
                          onClick={() => onReorderParticipant(idx, idx + 1)}
                          disabled={isAssessed}
                          className={`px-2 py-1 rounded border mt-1 ${
                            isAssessed
                              ? "opacity-40 cursor-not-allowed"
                              : ""
                          }`}
                        >
                          ↓
                        </button>
                      </div>

                      <button
                        onClick={() => onOpenParticipant(idx)}
                        className="px-3 py-2 bg-white border rounded-md text-sm"
                      >
                        Assess
                      </button>
                    </div>
                  </div>
                );
              })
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
  track,
  isSaved, // ← comes from parent
  onNext,
  onInvalidateSave,
}) {
  const [savedMsg, setSavedMsg] = React.useState(false);

  const [assessmentMode, setAssessmentMode] = React.useState("criteria");
  const [isDirty, setIsDirty] = React.useState(false);

  const [form, setForm] = React.useState({
    present: true,
    criteria: [0, 0, 0, 0, 0],
    total: 0,
    notes: "",
  });

  /* ---------- LOAD PARTICIPANT ---------- */
  React.useEffect(() => {
    if (!participants?.length) return;

    const p = participants[currentIndex];
    if (!p) return;

    const criteria = p.assessment?.criteria ?? [0, 0, 0, 0, 0];
    const total =
      p.assessment?.mode === "direct"
        ? p.assessment?.total ?? 0
        : criteria.reduce((a, b) => a + Number(b || 0), 0);

    setForm({
      present: p.present ?? true,
      criteria,
      total,
      notes: p.assessment?.notes ?? "",
    });

    setAssessmentMode(
      p.assessment?.mode === "direct" ? "direct" : "criteria"
    );

    setIsDirty(false);

  }, [participants, currentIndex]);

  if (!open || !participants?.length) return null;

  const p = participants[currentIndex];
  const isLast = currentIndex === participants.length - 1;

  /* ---------- CRITERIA ---------- */
  const setCriteria = (i, value) => {
  if (assessmentMode !== "criteria") return;

  setIsDirty(true); // ✅ local only

  const arr = [...form.criteria];
  arr[i] = Math.max(0, Math.min(10, Number(value) || 0));
  const total = arr.reduce((a, b) => a + b, 0);

  setForm((f) => ({ ...f, criteria: arr, total }));
};


  /* ---------- DIRECT TOTAL ---------- */
  const setDirectTotal = (value) => {
  if (assessmentMode !== "direct") return;

  setIsDirty(true); // ✅ local only

  setForm((f) => ({
    ...f,
    total: Math.max(0, Math.min(50, Number(value) || 0)),
    criteria: [0, 0, 0, 0, 0],
  }));
};


  /* ---------- SAVE ---------- */
  const handleSaveMarks = () => {
    onSaveAndNext(currentIndex, {
      present: form.present,
      assessment: {
        criteria: form.criteria,
        total: form.total,
        notes: form.notes,
        mode: assessmentMode,
      },
    });
    setIsDirty(false); 
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 1200);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-green-100/60 backdrop-blur-sm px-4">
      <div className="w-full max-w-3xl bg-white rounded-2xl p-6 shadow-xl">

        {/* PARTICIPANT DETAILS */}
        <div className="mb-4">
          <div className="text-lg font-semibold">
            {p.presenterName} ({p.participantId})
          </div>
          <div className="text-sm text-gray-600">{p.paperTitle}</div>
          <div className="text-sm text-gray-500">
            Email: {p.email} • Mode: {p.mode}
          </div>
          <div className="text-sm text-gray-500">
            Track: {track?.title}
          </div>
        </div>

        {/* MODE */}
        <div className="flex gap-4 mb-4">
          <label>
            <input
              type="radio"
              checked={assessmentMode === "criteria"}
              onChange={() => setAssessmentMode("criteria")}
            />{" "}
            Criteria-wise
          </label>
          <label>
            <input
              type="radio"
              checked={assessmentMode === "direct"}
              onChange={() => setAssessmentMode("direct")}
            />{" "}
            Direct total
          </label>
        </div>

        {/* CRITERIA */}
        <div className="grid grid-cols-5 gap-3 mb-4">
          {form.criteria.map((val, i) => (
            <input
              key={i}
              type="number"
              min={0}
              max={10}
              disabled={assessmentMode !== "criteria"}
              value={val}
              onChange={(e) => setCriteria(i, e.target.value)}
              className="border rounded text-center py-2"
            />
          ))}
        </div>

        {/* TOTAL */}
        <div className="mb-4 flex items-center gap-2">
          <label>Total</label>
          <input
            type="number"
            min={0}
            max={50}
            value={form.total}
            readOnly={assessmentMode === "criteria"}
            onChange={(e) => setDirectTotal(e.target.value)}
            className="border rounded px-2 py-1 w-24"
          />
          / 50
        </div>

        {/* NOTES */}
        <textarea
          rows={2}
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          className="w-full border rounded p-2 mb-4"
        />

        {/* FOOTER */}
        <div className="flex justify-between items-center">
          <div className="min-h-[24px]">
            {savedMsg && (
              <span className="text-green-600 font-semibold">
                ✔ Marks saved
              </span>
            )}
          </div>

          <div className="flex gap-3">
            <button onClick={onClose} className="border px-4 py-2 rounded">
              Exit
            </button>

            <button
              onClick={handleSaveMarks}
              className="bg-green-600 text-white px-4 py-2 rounded"
            >
              Save Marks
            </button>

            {!isLast ? (
              <button
              onClick={() => {
                // if never saved OR modified after save
                if (!isSaved || isDirty) {
                  alert("Please save the marks before proceeding.");
                  return;
                }
                onNext();
              }}
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700"
            >
              Next
            </button>
            ) : (
              <button
              onClick={() => {
                // 🔒 Block if never saved OR modified after save
                if (!isSaved || isDirty) {
                  alert("Please save the marks before ending the assessment.");
                  return;
                }

                // ✅ Final confirmation
                if (
                  window.confirm(
                    "Are you sure you want to end the assessment? This will close the assessment window."
                  )
                ) {
                  onClose();
                }
              }}
              className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
            >
              End Assessment
            </button>

            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function AssessmentSummary({ participants, onClose }) {
  // sort by total marks (descending)
  const sorted = [...participants].sort((a, b) => {
    const ta = a.assessment?.total ?? 0;
    const tb = b.assessment?.total ?? 0;
    return tb - ta;
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center px-4">
      <div className="bg-white max-w-6xl w-full rounded-xl shadow-xl p-6 overflow-auto max-h-[90vh]">

        {/* HEADER */}
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold">
            Assessment Summary
          </h2>
          <button
            onClick={onClose}
            className="px-3 py-1 border rounded"
          >
            Close
          </button>
        </div>

        {/* TABLE */}
        <table className="w-full border border-gray-300 text-sm">
          <thead className="bg-gray-100">
            <tr>
              <th className="border px-2 py-1">S.No.</th>
              <th className="border px-2 py-1">Presenter Name</th>
              <th className="border px-2 py-1">Paper ID</th>
              <th className="border px-2 py-1">Title</th>
              <th className="border px-2 py-1">C1</th>
              <th className="border px-2 py-1">C2</th>
              <th className="border px-2 py-1">C3</th>
              <th className="border px-2 py-1">C4</th>
              <th className="border px-2 py-1">C5</th>
              <th className="border px-2 py-1">Total</th>
            </tr>
          </thead>

          <tbody>
            {sorted.map((p, idx) => {
              const assessment = p.assessment || {};
              const mode = assessment.mode || "criteria";
              const criteria = assessment.criteria || [0, 0, 0, 0, 0];

              return (
                <tr key={p.participantId}>
                  <td className="border px-2 py-1 text-center">
                    {idx + 1}
                  </td>
                  <td className="border px-2 py-1">
                    {p.presenterName}
                  </td>
                  <td className="border px-2 py-1">
                    {p.participantId}
                  </td>
                  <td className="border px-2 py-1">
                    {p.paperTitle}
                  </td>

                  {mode === "direct" ? (
                    <td
                      colSpan={5}
                      className="border px-2 py-1 text-center italic text-gray-600"
                    >
                      Direct marking
                    </td>
                  ) : (
                    criteria.map((c, i) => (
                      <td
                        key={i}
                        className="border px-2 py-1 text-center"
                      >
                        {c}
                      </td>
                    ))
                  )}

                  <td className="border px-2 py-1 text-center font-semibold">
                    {assessment.total ?? 0}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}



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
  const [isSubmitted, setIsSubmitted] = useState(false);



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
          `http://localhost:5000/api/session/${encodeURIComponent(storedEmail)}`
        );
        const data = await res.json();

        if (!res.ok || !data.success) {
          setError(data.message || "Failed to load session data.");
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
  }, []);

  /* ---------------- LOGOUT (FIXED) ---------------- */
  const handleLogout = () => {
    sessionStorage.clear();
    navigate("/login");
  };

  /* ---------------- ASSESSMENT HELPERS (UNCHANGED) ---------------- */
 const openAssessmentFromIndex = (i) => {
  if (isSubmitted) {
    alert("Assessment already submitted. Editing is locked.");
    return;
  }
  setAssessmentIndex(i);
  setAssessmentOpen(true);
};


  const startAssessment = () => {
  if (!participants || participants.length === 0) {
    alert("No participants to assess.");
    return;
  }
  if (isSubmitted) {
    alert("Assessment already submitted.");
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

  const persistParticipants = async (arr) => {
    if (!chair || !chair.eventId) return;
    try {
      await fetch(
        `http://localhost:5000/api/admin/events/${encodeURIComponent(
          chair.eventId
        )}`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            participants: {
              [track.id]: arr.map((p) => {
                const cp = { ...p };
                delete cp.file;
                return cp;
              }),
            },
          }),
        }
      );
    } catch (err) {
      console.error("Error persisting participants:", err);
    }
  };

const saveAssessmentAndProceed = async (idx, assessmentObj) => {
  const arr = [...participants];

  arr[idx] = {
    ...arr[idx],
    present: assessmentObj.present,
    assessment: {
      ...assessmentObj.assessment,
      _saved: true, // ✅ ADD THIS LINE
    },
  };

  setParticipants(arr);
  await persistParticipants(arr);
};

const handleFinalSubmit = () => {
  if (
    !window.confirm(
      "Final submission will lock all marks and cannot be undone. Continue?"
    )
  ) {
    return;
  }

  setIsSubmitted(true);
  alert("Marks have been final submitted to admin.");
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
      <HeaderSC
        user={{ name: chair?.name || "Session Chair", email: chair?.email }}
        onLogout={handleLogout}
        onProfileClick={() => setShowProfile((v) => !v)} // ✅ FIXED
      />

      {/* ✅ FIXED: profile visible only on click */}
      {showProfile && (
        <ProfileCard chair={chair} onLogout={handleLogout} />
      )}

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
        onNext={() => {
          if (assessmentIndex < participants.length - 1) {
            setAssessmentIndex((i) => i + 1);
          } else {
            setAssessmentOpen(false);
          }
        }}
        isSaved={participants?.[assessmentIndex]?.assessment?._saved === true}
        onInvalidateSave={() => {
          setParticipants((prev) => {
            const arr = [...prev];
            if (arr[assessmentIndex]?.assessment?._saved) {
              arr[assessmentIndex] = {
                ...arr[assessmentIndex],
                assessment: {
                  ...arr[assessmentIndex].assessment,
                  _saved: false, // 🔥 invalidate save
                },
              };
            }
            return arr;
          });
        }}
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
    disabled={isSubmitted}
    className={`px-4 py-2 rounded font-semibold ${
      isSubmitted
        ? "bg-gray-400 cursor-not-allowed"
        : "bg-red-600 hover:bg-red-700 text-white"
    }`}
  >
    {isSubmitted ? "Submitted" : "Final Submit"}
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
*/

function AppRoutes({ events, setEvents, refreshEvents }) {
  const location = useLocation();
  const hideHeader =
    location.pathname === "/login" || location.pathname.startsWith("/session");
  const [user, setUser] = useState({ name: "Admin", role: "admin" });

  const navigate = useNavigate();

  useEffect(() => {
    // Keep user info updated from local storage (after login)
    const role = localStorage.getItem("care_user_role");
    const email = localStorage.getItem("care_user_email");
    if (role === "sessionChair") {
      setUser({
        name: email?.split("@")?.[0] || "SessionChair",
        role: "sessionChair",
      });
    } else {
      setUser({ name: "Admin", role: "admin" });
    }
  }, [location]);

  const handleLogout = () => {
    localStorage.removeItem("care_user_role");
    localStorage.removeItem("care_user_email");
    // navigate to login
    navigate("/login");
  };

  function ProtectedRoute({ children, allowedRoles }) {
  const role = sessionStorage.getItem("care_role");

  if (!role) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to="/login" replace />;
  }

  return children;
}


  return (
    <div className="min-h-screen bg-linear-to-br from-green-50 via-green-100 to-green-200 text-gray-800 flex flex-col">
      {!hideHeader && <Header user={user} onLogout={handleLogout} />}

      <Routes>
  {/* ENTRY POINT */}
  <Route path="/" element={<Navigate to="/login" replace />} />

  {/* LOGIN */}
  <Route path="/login" element={<Login />} />

  {/* ADMIN ROUTES */}
  <Route
    path="/dashboard"
    element={
      <ProtectedRoute allowedRoles={["admin"]}>
        <Dashboard events={events} refreshEvents={refreshEvents} />
      </ProtectedRoute>
    }
  />

  <Route
    path="/create"
    element={
      <ProtectedRoute allowedRoles={["admin"]}>
        <CreateEvent
          onEventSaved={(ev) => setEvents((prev) => [ev, ...prev])}
          events={events}
          setEvents={setEvents}
        />
      </ProtectedRoute>
    }
  />

  <Route
    path="/event/:id"
    element={
      <ProtectedRoute allowedRoles={["admin"]}>
        <EventDetails events={events} setEvents={setEvents} />
      </ProtectedRoute>
    }
  />

  <Route
    path="/edit/:id"
    element={
      <ProtectedRoute allowedRoles={["admin"]}>
        <CreateEvent
          onEventSaved={() => {}}
          events={events}
          isEdit={true}
          setEvents={setEvents}
        />
      </ProtectedRoute>
    }
  />

  {/* SESSION CHAIR ROUTE */}
  <Route
    path="/session"
    element={
      <ProtectedRoute allowedRoles={["sessionChair"]}>
        <SessionChairConsole />
      </ProtectedRoute>
    }
  />

  {/* FALLBACK */}
  <Route path="*" element={<Navigate to="/login" replace />} />
</Routes>

    </div>
  );
}

/* ------------------------------- Root App ------------------------------- */
export default function App() {
  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);

  // fetch events from backend on load
  const fetchEventsFromBackend = async () => {
  try {
    const res = await fetch(`${API_BASE}/api/admin/events`);
    const data = await res.json();

    if (res.ok && data.success && Array.isArray(data.events)) {
      setEvents(data.events);
    } else {
      console.error("Unexpected response shape:", data);
      setEvents([]);
    }
  } catch (err) {
    console.error("Error fetching events:", err);
    setEvents([]);
  } finally {
    setLoadingEvents(false);
  }
};
  useEffect(() => {
    fetchEventsFromBackend();
  }, []);

  return (
    <BrowserRouter>
      <AppRoutes
        events={events}
        setEvents={setEvents}
        refreshEvents={fetchEventsFromBackend}
      />
    </BrowserRouter>
  );
}
