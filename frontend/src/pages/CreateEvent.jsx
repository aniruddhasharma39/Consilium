import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { API_BASE } from "../constants.js";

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
    { id: 4, label: "Student Coordinator" },
  ];
  const [activeStep, setActiveStep] = useState(1);
  const [completed, setCompleted] = useState([]);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [scByTrack, setScByTrack] = useState({});
const [scLoading, setScLoading] = useState(false);


  const markDirty = () => setIsDirty(true);




  // if editing an existing event, prefill
  const findEventToEdit = () => {
    if (!isEdit || !editEventId) return null;
    return (
      events.find((e) => e._id === editEventId || e.id === editEventId) || null
    );
  };

useEffect(() => {
  if (!isEdit || !editEventId || !Array.isArray(events)) return;

  const ev = events.find(
    (e) => e._id === editEventId || e.id === editEventId
  );

  if (!ev) return;

  setEvent({
    _id: ev._id,
    id: ev._id || ev.id,
    title: ev.title || "",
    description: ev.description || "",
    date: ev.date || "",
    tracks: Array.isArray(ev.tracks)
    ? ev.tracks.map((t, idx) => ({
        _id: t._id,
        id: t.id || String(idx + 1).padStart(3, "0"), // 🔥 ENSURE UI ID
        title: t.title,
        description: t.description,
      }))
    : [],

    sessionChairs: [],            // will be loaded at step 3
    studentCoordinators: [],      // will be loaded at step 4
    participants: ev.participants || {},
  });
}, [isEdit, editEventId, events]);


  // main event object (local while creating)
  const [event, setEvent] = useState({
    id: Date.now().toString(),
    title: "",
    description: "",
    date: "",
    tracks: [], // {id,title,description}
    sessionChairs: [], // {id,name,email,phone,type,password,trackId}
    participants: {}, // keyed by trackId -> array of participants
    studentCoordinators: [], // {id,name,email,phone,trackId,password}
  });

  

  const [successMessage, setSuccessMessage] = useState("");
  // 🔥 Auto-save helper for EDIT mode (prevents data loss on refresh)
const persistEditEvent = async (updatedEvent) => {
  if (!isEdit) return;
  if (!updatedEvent._id) return;
  if (activeStep !== 2) return;

  await fetch(`${API_BASE}/api/admin/events/${updatedEvent._id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      tracks: updatedEvent.tracks, // ✅ ONLY TRACKS
    }),
  });
};


const persistFullEditEvent = async (updatedEvent) => {
  if (!isEdit) return;
  if (!updatedEvent._id) return;

  console.log("🔵 FULL EDIT SAVE", updatedEvent._id);

  await fetch(`${API_BASE}/api/admin/events/${updatedEvent._id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      title: updatedEvent.title,
      description: updatedEvent.description,
      date: updatedEvent.date,
      tracks: updatedEvent.tracks,
      sessionChairs: updatedEvent.sessionChairs.map(c => ({
        _id: c._id || undefined, // 🔥 preserve existing DB id
        name: c.name,
        email: c.email,
        phone: c.phone,
        type: c.type,
        trackId: c.trackId,
      })),
      studentCoordinators: updatedEvent.studentCoordinators,
    }),
  });
};


  /* ---------------------------- Step 1 (Basic) ---------------------------- */
  const step1Valid = event.title.trim() && event.date.trim();

  /* ---------------------------- Step 2 (Tracks) --------------------------- */
  const [tTitle, setTTitle] = useState("");
  const [tDesc, setTDesc] = useState("");
  const [editingTrackId, setEditingTrackId] = useState(null);
  const getNextTrackId = () => {
  const existingIds = event.tracks
    .map((t) => parseInt(t.id, 10))
    .filter((n) => !isNaN(n));

  const next = existingIds.length > 0 ? Math.max(...existingIds) + 1 : 1;
  return next.toString().padStart(3, "0");
};



  const addTrack = () => {
    markDirty()
  if (!tTitle.trim() || !tDesc.trim()) {
    alert("Track title and description are required.");
    return;
  }

  const id = getNextTrackId();

  const newTrack = {
    id,
    title: tTitle.trim(),
    description: tDesc.trim(),
   
  };

  setEvent((ev) => {
    const updated = { ...ev, tracks: [...ev.tracks, newTrack] };
    persistEditEvent(updated); // auto-save in edit mode
    return updated;
  });

  setTTitle("");
  setTDesc("");
};

const editTrack = (track) => {
  setEditingTrackId(track.id);
  setTTitle(track.title);
  setTDesc(track.description);
};



  const deleteTrack = (id) => {
    markDirty()
    if (!confirm("Delete track and its participants/chairs?")) return;
    setEvent((ev) => {
  const updated = {
    ...ev,
    tracks: ev.tracks.filter((tr) => tr.id !== id),
    sessionChairs: ev.sessionChairs.filter((ch) => ch.trackId !== id),
    participants: Object.fromEntries(
      Object.entries(ev.participants || {}).filter(([k]) => k !== id)
    ),
  };


  persistEditEvent(updated);   // 🔥 SAVE IMMEDIATELY
  return updated;
});

  };

  const updateTrack = () => {
    markDirty()
  if (!editingTrackId) return;

  setEvent((ev) => ({
    ...ev,
    tracks: ev.tracks.map((t) =>
      t.id === editingTrackId
        ? {
            ...t,                     // ✅ preserves ID
            title: tTitle.trim(),
            description: tDesc.trim(),
          }
        : t
    ),
  }));

  setEditingTrackId(null);
  setTTitle("");
  setTDesc("");
};


  const step2Valid = event.tracks.length > 0;

  /* -------------------------- Step 3 (Session Chairs) ---------------------- */
// 🔥 STEP 4 – Load Student Coordinators in EDIT mode
useEffect(() => {
  if (!isEdit || !event._id || activeStep !== 4) return;

  fetch(`${API_BASE}/api/admin/events/${event._id}`)
    .then(res => res.json())
    .then(data => {
      if (!data?.event?.studentCoordinators) return;

      setEvent(ev => ({
        ...ev,
        studentCoordinators: data.event.studentCoordinators.map(sc => {
          const uiTrack = ev.tracks.find(
            tr => String(tr._id) === String(sc.trackId)
          );

          return {
            _id: sc._id,
            id: sc._id,
            name: sc.name,
            email: sc.email,
            phone: sc.phone,
            password: "",
            trackId: uiTrack ? uiTrack.id : null, // ✅ now valid
          };
        }),
      }));
    });
}, [isEdit, event._id, activeStep]);


useEffect(() => {
  if (!isEdit || activeStep !== 4 || !event._id) return;

  const load = async () => {
    setScLoading(true);
    const map = {};

    for (const tr of event.tracks) {
      try {
        const res = await fetch(
          `${API_BASE}/api/admin/student-coordinator?eventId=${event._id}&trackId=${tr.id}`
        );
        const data = await res.json();

        map[tr.id] = data.coordinator; // may be null
      } catch (err) {
        console.error("SC fetch failed:", tr.id, err);
        map[tr.id] = null;
      }
    }

    setScByTrack(map);
    setScLoading(false);
  };

  load();
}, [isEdit, activeStep, event._id, event.tracks]);

  useEffect(() => {
  if (!isEdit || !event._id || activeStep !== 3) return;

  fetch(`${API_BASE}/api/admin/session-chairs/${event._id}`)
    .then(res => res.json())
    .then(data => {
      if (Array.isArray(data.chairs)) {
        setEvent(ev => ({
          ...ev,
          sessionChairs: data.chairs.map(ch => ({
          _id: ch._id,        // DB id
          id: ch._id,         // keep for UI consistency
          name: ch.name,
          email: ch.email,
          phone: ch.phone,
          type: ch.type,
          trackId: ch.trackId,
          password: "",
        }))
        }));
      }
    });
}, [isEdit, event._id, activeStep]);

  const [chairForm, setChairForm] = useState({
    id: "",
    name: "",
    email: "",
    phone: "",
    type: "",
    password: "",
    trackId: "",
  });

  const [studentForm, setStudentForm] = useState({
  id: "",
  name: "",
  email: "",
  phone: "",
  password: "",
  trackId: "",
});

const genStudentId = () =>
  `SC${(event.studentCoordinators.length + 1)
    .toString()
    .padStart(3, "0")}`;

const genStudentPassword = (name) => {
  if (!name) return "";
  return name.split(" ")[0].toLowerCase() + "123";
};


  const emailValid = (em) => /\S+@\S+\.\S+/.test(em);
  const phoneValid = (ph) => /^\d{10}$/.test(ph);

  const genChairId = () => {
  const nums = event.sessionChairs
    .map(c => parseInt(c.id?.replace("SCH", ""), 10))
    .filter(n => !isNaN(n));

  const next = nums.length > 0 ? Math.max(...nums) + 1 : 1;
  return `SCH${next.toString().padStart(3, "0")}`;
};


  const genAutoPassword = (name) => {
    if (!name) return "";
    const first = name.trim().split(" ")[0].toLowerCase();
    return `${first}123`;
  };

  const addChair = () => {
    markDirty()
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
    markDirty()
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
    markDirty()
    if (!confirm("Delete this chair?")) return;
    setEvent((ev) => ({
      ...ev,
      sessionChairs: ev.sessionChairs.filter((c) => c.id !== id),
    }));
  };

const addStudentCoordinator = async () => {
  const { name, email, phone, password, trackId } = studentForm;

  if (!name || !email || !phone || !trackId) {
    alert("All fields required");
    return;
  }

  const res = await fetch(`${API_BASE}/api/admin/student-coordinator`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    name,
    email,
    phone,
    password,
    eventId: event._id,
    trackId,
  }),
});

const data = await res.json();

if (!res.ok || !data.success) {
  alert(data.message || "Failed to add student coordinator");
  return;
}

  setScByTrack(prev => ({
    ...prev,
    [trackId]: data.coordinator,
  }));

  setStudentForm({
    id: "",
    name: "",
    email: "",
    phone: "",
    password: "",
    trackId: "",
  });
};


const editStudent = (id) => {
  const s = event.studentCoordinators.find((x) => x.id === id);
  if (s) setStudentForm({ ...s });
};

const updateStudent = async () => {
  const { id, name, email, phone, password, trackId } = studentForm;

  if (!id) return alert("Invalid student");

  await fetch(`${API_BASE}/api/admin/student-coordinator`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      id,
      name,
      email,
      phone,
      password: password || undefined, // 🔐 update only if provided
      eventId: event._id,
      trackId,
    }),
  });

  // 🔄 refetch this track only
  const res = await fetch(
    `${API_BASE}/api/admin/student-coordinator?eventId=${event._id}&trackId=${trackId}`
  );
  const data = await res.json();

  setScByTrack(prev => ({
    ...prev,
    [trackId]: data.coordinator,
  }));

  setStudentForm({
    id: "",
    name: "",
    email: "",
    phone: "",
    password: "",
    trackId: "",
  });
};




const deleteStudent = (id) => {
  markDirty()
  if (!confirm("Delete student coordinator?")) return;
  setEvent((ev) => ({
    ...ev,
    studentCoordinators: ev.studentCoordinators.filter((s) => s.id !== id),
  }));
};


  const getTrackTitle = (trackId) => {
    const t = event.tracks.find((x) => x.id === trackId);
    return t ? t.title : "—";
  };

  // validation: each track must have exactly one internal + one external
  const step3Valid = (() => {
    if (event.tracks.length === 0) return false;
    if (!Array.isArray(event.sessionChairs) || event.sessionChairs.length === 0)
    return false;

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
      paperId: pid,              // ✅ FIX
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
      (p) => p.paperId !== participantId
    );
    return { ...ev, participants: current };
  });
};

const step4Valid =
  Array.isArray(event.tracks) &&
  event.tracks.length > 0 &&
  event.tracks.every((tr) => scByTrack[tr.id] !== null);





  /* ---------------------------- Save & Next ------------------------------- */
  const markCompleted = (id) => {
    setCompleted((prev) => (prev.includes(id) ? prev : [...prev, id]));
  };

  const saveEventToBackend = async (evToSave) => {
    console.log("SAVE EVENT CALLED", {
      isEdit,
      eventId: evToSave._id,
      payload: evToSave,
    });

    try {
      // For edit: use PUT (if evToSave.id looks like Mongo _id), else POST
      const existsId = evToSave._id;
      if (isEdit && existsId) {
        // update the event on backend
        const url = `${API_BASE}/api/admin/events/${existsId}`;
        const res = await fetch(url, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: evToSave.title,
            description: evToSave.description,
            date: evToSave.date,
            tracks: evToSave.tracks,
            sessionChairs: evToSave.sessionChairs,
            studentCoordinators: evToSave.studentCoordinators,
          }),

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
          body: JSON.stringify({
            title: evToSave.title,
            description: evToSave.description,
            date: evToSave.date,
            tracks: evToSave.tracks,
          }),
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
  // 🔥 ALWAYS persist when editing
  if (isEdit && activeStep === 4) {
  setSaving(true);
  try {
    await persistFullEditEvent(event);
  } finally {
    setSaving(false);
  }
}


  if (activeStep === 1) {
    if (!step1Valid) return alert("Complete Step 1");
    markCompleted(1);
    setActiveStep(2);
  } 
  else if (activeStep === 2) {
    if (!step2Valid) return alert("Add at least one track");
    markCompleted(2);
    setActiveStep(3);
  } 
  else if (activeStep === 3) {
    if (!step3Valid) return alert("Fix session chairs");
    markCompleted(3);
    setActiveStep(4);
  } 
  else if (activeStep === 4) {
    if (!step4Valid) return alert("Fix student coordinators");

    markCompleted(4);

    if (!isEdit) {
      // CREATE MODE ONLY
      const result = await saveEventToBackend(event);
      if (!result.success) {
        alert("Save failed");
        return;
      }
    }

    setSuccessMessage(
      isEdit
        ? "✅ Event updated successfully"
        : "✅ Event created successfully"
    );
    return;
  }
};


  useEffect(() => {
    if (successMessage) {
      const t = setTimeout(() => setSuccessMessage(""), 3500);
      return () => clearTimeout(t);
    }
  }, [successMessage]);

  if (isEdit && !event.tracks) {
  return (
    <div className="p-6 text-gray-600">
      Loading event data...
    </div>
  );
}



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
          <button
  onClick={() => {
    if (isDirty && !successMessage) {
      const ok = confirm(
        "You have unsaved changes. If you leave now, they will be lost. Continue?"
      );
      if (!ok) return;
    }
    navigate("/dashboard");
  }}
  className="text-sm text-gray-600 hover:text-green-700 hover:underline"
>
  ← Back to Dashboard
</button>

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
              {editingTrackId ? (
  <>
    <button
      onClick={updateTrack}
      className="px-4 py-2 bg-yellow-500 text-white rounded"
    >
      Update Track
    </button>
    <button
      onClick={() => {
        setEditingTrackId(null);
        setTTitle("");
        setTDesc("");
      }}
      className="px-4 py-2 border rounded"
    >
      Cancel
    </button>
  </>
) : (
  <button
    onClick={addTrack}
    className="px-4 py-2 bg-green-600 text-white rounded"
  >
    Add Track
  </button>
)}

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
  <div className="flex gap-3">
    <button
  onClick={() => editTrack(tr)}
  className="text-blue-600 text-sm"
>
  Edit
</button>

<button
  onClick={() => deleteTrack(tr.id)}
  className="text-red-600 text-sm"
>
  Delete
</button>

  </div>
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
                {event.tracks.map(tr => {
  const chairs = event.sessionChairs.filter(
    c => c.trackId === tr.id
  );

  if (chairs.length === 0) return null;

  return (
    <div
      key={tr.id}
      className="border border-green-200 rounded-lg p-4 mb-4 bg-green-50"
    >
      <h3 className="font-semibold text-green-800 mb-2">
        Track: {tr.title}
      </h3>

      <div className="space-y-2">
        {chairs.map(c => (
          <div
            key={c.id}
            className="flex justify-between items-start border rounded-md p-3 bg-white"
          >
            <div>
              <p className="font-semibold">
                {c.name}
                <span
                  className={`ml-2 text-xs px-2 py-0.5 rounded ${
                    c.type === "Internal"
                      ? "bg-blue-100 text-blue-700"
                      : "bg-purple-100 text-purple-700"
                  }`}
                >
                  {c.type}
                </span>
              </p>
              <p className="text-sm text-gray-600">
                {c.email} • {c.phone}
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => editChair(c.id)}
                className="text-blue-600 text-sm"
              >
                Edit
              </button>
              <button
                onClick={() => deleteChair(c.id)}
                className="text-red-600 text-sm"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
})}

              </div>
            )}
          </div>
        )}

        {/* Step 4 Participants */}
        {activeStep === 4 && (
  <div className="max-w-4xl">
  <h2 className="text-xl font-semibold mb-4">
    Student Coordinator
  </h2>

  {/* ---- FORM ---- */}
  <div className="grid sm:grid-cols-2 gap-4">
    <input
      placeholder="Name"
      value={studentForm.name}
      onChange={(e) =>
        setStudentForm({ ...studentForm, name: e.target.value })
      }
      className="border px-3 py-2 rounded"
    />

    <input
      placeholder="Email"
      value={studentForm.email}
      onChange={(e) =>
        setStudentForm({ ...studentForm, email: e.target.value })
      }
      className="border px-3 py-2 rounded"
    />

    <input
      placeholder="Phone"
      value={studentForm.phone}
      onChange={(e) =>
        setStudentForm({ ...studentForm, phone: e.target.value })
      }
      className="border px-3 py-2 rounded"
    />

    <input
      placeholder="Password (auto if empty)"
      value={studentForm.password}
      onChange={(e) =>
        setStudentForm({ ...studentForm, password: e.target.value })
      }
      className="border px-3 py-2 rounded"
    />

    <select
      value={studentForm.trackId}
      onChange={(e) =>
        setStudentForm({ ...studentForm, trackId: e.target.value })
      }
      className="border px-3 py-2 rounded sm:col-span-2"
    >
      <option value="">Assign Track</option>
      {event.tracks.map((tr) => (
        <option key={tr.id} value={tr.id}>
          {tr.title}
        </option>
      ))}
    </select>
  </div>

  {/* ---- ACTION BUTTON ---- */}
  <div className="mt-4">
    {studentForm.id ? (
      <button
        onClick={updateStudent}
        className="px-4 py-2 bg-yellow-500 text-white rounded"
      >
        Update Student
      </button>
    ) : (
      <button
        onClick={addStudentCoordinator}
        className="px-4 py-2 bg-green-600 text-white rounded"
      >
        Add Student Coordinator
      </button>
    )}
  </div>

  {/* ---- LIST BY TRACK ---- */}
  <div className="mt-6 space-y-4">
    {event.tracks.map((tr) => {
      const coordinator = scByTrack[tr.id];

      return (
        <div
          key={tr.id}
          className="border border-green-200 rounded-lg p-4 bg-green-50"
        >
          <h3 className="font-semibold text-green-800 mb-2">
            Track: {tr.title}
          </h3>

          {coordinator ? (
            <div className="flex justify-between items-start border rounded-md p-4 bg-white">
              <div className="space-y-1">
                <p className="font-semibold text-gray-800">
                  {coordinator.name}
                </p>

                <p className="text-sm text-gray-600">
                  📧 {coordinator.email}
                </p>

                <p className="text-sm text-gray-600">
                  📞 {coordinator.phone}
                </p>

                <p className="text-sm text-gray-500 italic">
                  🔐 Password: •••••••• (hidden)
                </p>

                <p className="text-sm text-gray-700">
                  🧭 Track:{" "}
                  <span className="font-medium">{tr.title}</span>
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() =>
                    setStudentForm({
                      id: coordinator._id,
                      name: coordinator.name,
                      email: coordinator.email,
                      phone: coordinator.phone,
                      password: "",
                      trackId: tr.id,
                    })
                  }
                  className="text-blue-600 text-sm font-medium"
                >
                  Edit
                </button>

                <button
                  onClick={async () => {
                    if (!confirm("Delete student coordinator?")) return;

                    await fetch(
                      `${API_BASE}/api/admin/student-coordinator`,
                      {
                        method: "DELETE",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          eventId: event._id,
                          trackId: tr.id,
                        }),
                      }
                    );

                    setScByTrack((prev) => ({
                      ...prev,
                      [tr.id]: null,
                    }));
                  }}
                  className="text-red-600 text-sm font-medium"
                >
                  Delete
                </button>
              </div>
            </div>
          ) : (
            <div className="text-sm text-gray-500 italic">
              No student coordinator assigned for this track
            </div>
          )}
        </div>
      );
    })}
  </div>
</div>

)}


        {/* Fixed Save & Next (bottom-right of viewport) */}
        <div className="fixed bottom-6 right-6 z-40">
        <button
  onClick={saveAndNext}
  disabled={saving}
  className={`px-6 py-3 rounded-lg font-semibold shadow-md transition ${
    saving
      ? "bg-gray-400 text-white cursor-not-allowed"
      : (activeStep === 1 && step1Valid) ||
        (activeStep === 2 && step2Valid) ||
        (activeStep === 3 && step3Valid) ||
        (activeStep === 4 && step4Valid)
      ? "bg-green-600 hover:bg-green-700 text-white"
      : "bg-gray-300 text-gray-500 cursor-not-allowed"
  }`}
>
  {saving
    ? "Saving..."
    : activeStep === 4
    ? isEdit
      ? "Save Changes"
      : "Create Event"
    : "Save & Next"}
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
