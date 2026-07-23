import React, { useState, useEffect, useRef } from "react";
import { API_BASE, ASSESSMENT_CRITERIA } from "../constants.js";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";

function TrackDetails({
  eventId,          // ✅ ADD THIS
  trackId,
  local,
  studentCoordinator,
  sessionChairs,
  onToggleAssessmentLock,
}) {



  const tracks = Array.isArray(local?.tracks) ? local.tracks : [];
  const track = tracks.find((t) => t.id === trackId);
  const [participants, setParticipants] = useState([]);
  const [loadingParticipants, setLoadingParticipants] = useState(true);
  const [selectedParticipant, setSelectedParticipant] = useState(null);
  const [sortBy, setSortBy] = useState("");
  const [sortOrder, setSortOrder] = useState("asc");

  const [filterInstitute, setFilterInstitute] = useState("");
  const [filterBranch, setFilterBranch] = useState("");
  const [filterMode, setFilterMode] = useState("");
  const [marksRange, setMarksRange] = useState([0, 50]);
  const [topLimit, setTopLimit] = useState(0); // 0 = no limit
  const [meetingLink, setMeetingLink] = useState(track.meetingLink || "");
  const [isEditingMeetingLink, setIsEditingMeetingLink] = useState(false);
const [editingAssessment, setEditingAssessment] = useState(false);
const isAdmin = sessionStorage.getItem("care_role") === "admin";
const [assessmentMode, setAssessmentMode] = useState("criteria"); 
// "criteria" | "total"

const [adminAssessmentForm, setAdminAssessmentForm] = useState({
  criteria: [],
  total: 0,
  notes: "",
});



const handleAdminSaveMarks = async () => {
  const isCriteriaMode =
    selectedParticipant.assessment?.criteria?.length > 0;

  const payload = isCriteriaMode
    ? {
        assessment: {
          criteria: adminAssessmentForm.criteria,
          total: adminAssessmentForm.criteria.reduce(
            (s, v) => s + Number(v || 0),
            0
          ),
        },
      }
    : {
        assessment: {
          total: adminAssessmentForm.total,
        },
      };

  await fetch(
  `${API_BASE}/api/admin/participants/${selectedParticipant._id}`,
  {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }
);


  setEditingAssessment(false);
};




  if (!track) return null;

  const chairs = (sessionChairs || []).filter(
    (c) => String(c.trackId) === String(trackId)
  );
  const trackSessionChairs = sessionChairs.filter(
  (c) => String(c.trackId) === String(trackId)
);

useEffect(() => {
  if (!selectedParticipant) return;

  const a = selectedParticipant.assessment || {};
  const isCriteriaMode =
    Array.isArray(a.criteria) && a.criteria.length > 0;

  setAssessmentMode(isCriteriaMode ? "criteria" : "total");

  setAdminAssessmentForm({
    criteria: isCriteriaMode ? [...a.criteria] : [],
    total: a.total ?? 0,
    notes: a.notes || "",
  });

  setEditingAssessment(false);
}, [selectedParticipant]);


  useEffect(() => {
  if (!eventId || !trackId) return;

  const fetchParticipants = async () => {
    try {
      const res = await fetch(
        `${API_BASE}/api/admin/participants?eventId=${eventId}&trackId=${trackId}`
      );

      const data = await res.json();

      if (data.success) {
        setParticipants(data.participants);
      } else {
        setParticipants([]);
      }
    } catch (err) {
      console.error("Failed to fetch participants", err);
      setParticipants([]);
    }
  };

  fetchParticipants();
}, [eventId, trackId]);


const saveMeetingLink = async () => {
  const cleaned =
    meetingLink.startsWith("http")
      ? meetingLink
      : `https://${meetingLink}`;

  await fetch(
    `${API_BASE}/api/event/${eventId}/track/${track.id}/meeting-link`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ meetingLink: cleaned }),
    }
  );

  setMeetingLink(cleaned); // ✅ ADD THIS
};



const filteredParticipants = participants
  .filter((p) => {
    const instituteMatch =
      !filterInstitute ||
      p.institute?.toLowerCase().includes(filterInstitute.toLowerCase());

    const branchMatch =
      !filterBranch ||
      p.branch?.toLowerCase().includes(filterBranch.toLowerCase());

    const modeMatch =
      !filterMode || p.mode === filterMode;

    const marks = p.assessment?.total ?? -1;
    const marksMatch =
      marks === -1 ||
      (marks >= marksRange[0] && marks <= marksRange[1]);

    return instituteMatch && branchMatch && modeMatch && marksMatch;
  })
  .sort((a, b) => {
    if (!sortBy) return 0;

    let valA, valB;

    if (sortBy === "paperId") {
      valA = a.paperId;
      valB = b.paperId;
    }

    if (sortBy === "marks") {
      valA = a.assessment?.total ?? -1;
      valB = b.assessment?.total ?? -1;
    }

    if (sortOrder === "asc") {
      return valA > valB ? 1 : -1;
    }
    return valA < valB ? 1 : -1;
  })
  .slice(0, topLimit > 0 ? topLimit : participants.length);

  const exportParticipantsCSV = () => {
  if (!filteredParticipants.length) {
    alert("No participants to export");
    return;
  }

  const headers = [
  "S.No",
  "Paper ID",
  "Presenter Name",
  "Paper Title",
  "Track Name",        // ✅ ADD
  "Institute",
  "Branch",
  "Mode",
  "Email",
  "Phone",
  "Marks",
];


  const rows = filteredParticipants.map((p, index) => [
  index + 1,
  p.paperId,
  p.presenterName,
  p.paperTitle,
  track.title,                 // ✅ ADD
  p.institute || "",
  p.branch || "",
  p.mode || "",
  p.email || "",
  p.phone || "",
  typeof p.assessment?.total === "number"
    ? p.assessment.total
    : "Pending",
]);


  const csvContent =
    [headers, ...rows]
      .map((row) =>
        row
          .map((cell) =>
            `"${String(cell).replace(/"/g, '""')}"`
          )
          .join(",")
      )
      .join("\n");

  const blob = new Blob([csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = `participants_track_${trackId}.csv`;
  link.click();

  URL.revokeObjectURL(url);
};



const exportParticipantsXLSX = () => {
  if (!filteredParticipants.length) {
    alert("No participants to export");
    return;
  }

  const rows = filteredParticipants.map((p, index) => ({
  "S.No": index + 1,
  "Paper ID": p.paperId,
  "Paper Title": p.paperTitle,
  "Track Name": track.title,    // ✅ ADD
  "Presenter Name": p.presenterName,
  "Email": p.email,
  "Phone": p.phone,
  "Institute": p.institute,
  "Branch": p.branch,
  "Mode": p.mode,
  "Marks": p.assessment?.total ?? "Pending",
  "Remarks": p.assessment?.remarks ?? "",
  "Submission Link": p.submissionLink ?? "",
  "Co-Authors": p.coAuthors?.map(
    (c) => `${c.name} (${c.email})`
  ).join("; "),
}));


  const worksheet = XLSX.utils.json_to_sheet(rows);

  // ✅ AUTO COLUMN WIDTH (KEY REQUIREMENT)
  const colWidths = Object.keys(rows[0]).map((key) => ({
    wch: Math.max(
      key.length,
      ...rows.map((r) => String(r[key] ?? "").length)
    ) + 2,
  }));

  worksheet["!cols"] = colWidths;

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(
    workbook,
    worksheet,
    "Participants"
  );

  XLSX.writeFile(
    workbook,
    `CARE_${track.id}_${track.title}_Report.xlsx`
  );
};


const exportParticipantsPDF = () => {
  if (!filteredParticipants || filteredParticipants.length === 0) {
    alert("No participants to export");
    return;
  }

  const doc = new jsPDF("p", "mm", "a4");

  /* =========================
     GLOBAL FONT SETUP
  ========================= */
  doc.setFont("helvetica", "normal");

  /* =========================
     HEADER (RAMSITA 2026)
  ========================= */
  doc.setFillColor(240, 253, 244);
  doc.rect(0, 0, 210, 34, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.setTextColor(21, 128, 61);
  doc.text("RAMSITA 2026", 14, 20);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(75, 85, 99);
  doc.text("Assessment Report", 14, 28);

  doc.setDrawColor(200, 200, 200);
  doc.line(14, 32, 196, 32);

  /* =========================
     META INFORMATION
  ========================= */
  let y = 40;

  doc.setFontSize(10);
  doc.setTextColor(31, 41, 55);

  doc.text(`Event: ${local?.title || "-"}`, 14, y);
  y += 6;

  doc.text(`Track: ${track?.id || "-"} – ${track?.title || "-"}`, 14, y);
  y += 6;

  doc.setFont("helvetica", "bold");
  doc.text("Session Chairs:", 14, y);
  doc.setFont("helvetica", "normal");

  const trackSessionChairs = (sessionChairs || []).filter(
    (c) => String(c.trackId) === String(trackId)
  );

  const chairText =
    trackSessionChairs.length > 0
      ? trackSessionChairs.map((c) => `${c.name} (${c.type})`).join(", ")
      : "Not Assigned";

  doc.text(chairText, 60, y, { maxWidth: 130 });
  y += 12;

  /* =========================
     PARTICIPANT TABLE
  ========================= */
  const tableRows = filteredParticipants.map((p, index) => {
    let marks = "Pending";
    let isAbsent = false;

    if (typeof p?.assessment?.total === "number") {
      if (p.assessment.total === 0) {
        marks = "Absent";
        isAbsent = true;
      } else {
        marks = p.assessment.total;
      }
    }

    return [
      index + 1,
      p.paperId || "",
      p.paperTitle || "",
      p.presenterName || "",
      p.phone || "",
      p.email || "",
      {
        content: marks,
        styles: isAbsent
          ? { textColor: [220, 38, 38], fontStyle: "bold" }
          : {},
      },
    ];
  });

  autoTable(doc, {
    startY: y,
    head: [[
      "S.No",
      "Paper ID",
      "Paper Title",
      "Presenter",
      "Phone",
      "Email",
      "Marks",
    ]],
    body: tableRows,
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: 9,
      cellPadding: 3,
      valign: "middle",
    },
    headStyles: {
      fillColor: [22, 163, 74],
      textColor: 255,
      fontStyle: "bold",
    },
    columnStyles: {
      0: { cellWidth: 10 },
      1: { cellWidth: 18 },
      2: { cellWidth: 40 },
      3: { cellWidth: 30 },
      4: { cellWidth: 25 },
      5: { cellWidth: 40 },
      6: { cellWidth: 20 },
    },
    margin: { left: 14, right: 14 },
    pageBreak: "auto",
  });

  /* =========================
     FOOTER
  ========================= */
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(9);
    doc.setTextColor(107, 114, 128);
    doc.text(
      `Generated by CARE • Page ${i} of ${pageCount}`,
      105,
      290,
      { align: "center" }
    );
  }

  /* =========================
     SAVE FILE
  ========================= */
  doc.save(
    `CARE_${track?.id || "TRACK"}_${track?.title || "REPORT"}_Assessment_Report.pdf`
  );
};


const submissionUrl =
  selectedParticipant?.submissionLink
    ? selectedParticipant.submissionLink.startsWith("http")
      ? selectedParticipant.submissionLink
      : `https://${selectedParticipant.submissionLink}`
    : "";



  return (
    <div className="space-y-8">

{/* TRACK INFO */}
{/* TRACK INFO */}
<div className="bg-white rounded-2xl p-4 md:p-6 border border-green-100 shadow-sm">
  <div className="flex flex-col md:flex-row md:items-start gap-6">

    {/* LEFT: Track details */}
    <div className="flex-1 md:pr-4">
      <h2 className="text-2xl font-bold text-green-700">
        {track.title}
      </h2>

      <p className="text-sm text-gray-500 mt-1">
        Track ID: {track.id}
      </p>

      <p className="
        mt-4 text-sm text-gray-700
        text-justify leading-relaxed indent-6
      ">
        {track.description}
      </p>
    </div>

    {/* RIGHT / BELOW (mobile): Student Coordinator */}
    {studentCoordinator && (
      <div className="
        w-full md:w-64
        bg-green-50 border border-green-100
        rounded-xl p-4
        text-sm text-gray-700
        shrink-0
      ">
        <div className="font-semibold text-green-700 mb-2">
          Student Coordinator
        </div>

        <ul className="space-y-1">
          <li className="break-words">
            {studentCoordinator.name}
          </li>

          <li className="flex items-center gap-1 min-w-0">
            <span className="truncate" title={studentCoordinator.email}>
              {studentCoordinator.email}
            </span>
          </li>

          <li>
            {studentCoordinator.phone}
          </li>
        </ul>
      </div>
    )}

  </div>
</div>


{/* ===== TRACK CONTROLS: LOCK + MEETING LINK ===== */}
<div
  className="
    mt-5
    grid grid-cols-1 md:grid-cols-2 gap-4
    rounded-xl border border-green-100
    bg-white p-4
  "
>
  {/* 🔒 Assessment Lock */}
  <div className="flex items-center justify-center">
    <button
      onClick={() => onToggleAssessmentLock(trackId)}
      className={`px-5 py-2 rounded-md font-semibold w-full max-w-xs ${
        track.assessmentLocked
          ? "bg-red-600 text-white"
          : "bg-green-600 text-white"
      }`}
    >
      {track.assessmentLocked
        ? "Assessment Locked 🔒"
        : "Assessment Unlocked 🔓"}
    </button>
  </div>

  {/* 🔗 Meeting Link */}
  <div>
    <label className="block text-sm font-semibold text-gray-700 mb-1">
      Online Presentation Meeting Link
    </label>

    <div className="flex gap-2">
      <input
        type="url"
        value={meetingLink}
        disabled={!isEditingMeetingLink}
        onChange={(e) => setMeetingLink(e.target.value)}
        className={`flex-1 border rounded-md px-3 py-2 text-sm ${
          isEditingMeetingLink
            ? "bg-white border-gray-300"
            : "bg-gray-100 border-gray-200 text-gray-700 cursor-not-allowed"
        }`}
      />

      {!isEditingMeetingLink ? (
        <button
          onClick={() => setIsEditingMeetingLink(true)}
          className="px-4 py-2 rounded-md text-sm font-semibold
                     border border-gray-300 bg-white
                     hover:bg-gray-100 transition"
        >
          Edit
        </button>
      ) : (
        <button
  disabled={!meetingLink.trim()}
  onClick={async () => {
    await saveMeetingLink();
    setIsEditingMeetingLink(false);
  }}
  className={`px-4 py-2 rounded-md text-sm font-semibold ${
    !meetingLink.trim()
      ? "bg-gray-300 cursor-not-allowed"
      : "bg-blue-600 text-white hover:bg-blue-700"
  }`}
>
  Update
</button>

      )}
    </div>
  </div>
</div>
      {/* SESSION CHAIRS */}
<div className="grid sm:grid-cols-2 gap-4 mb-6">
  {chairs.map((c) => (
    <div
      key={c._id}
      className="rounded-xl border border-green-100 p-4 bg-white shadow-sm"
    >
      <div className="flex justify-between items-start">
        <div>
          <div className="font-semibold text-gray-800">
            {c.name}
          </div>
          <div className="text-xs text-gray-500 mt-1">
            {c.type} Chair
          </div>
        </div>

        <span
          className={`px-2 py-1 text-xs rounded-full ${
            c.type === "Internal"
              ? "bg-blue-100 text-blue-700"
              : "bg-purple-100 text-purple-700"
          }`}
        >
          {c.type}
        </span>
      </div>

      <div className="text-sm text-gray-600 mt-3">
        {c.email}
      </div>
      <div className="text-sm text-gray-600">
        {c.phone}
      </div>

      {/* ✅ RESEND INVITATION BUTTON */}
      <button
        onClick={async () => {
          if (!window.confirm("Resend invitation email to this chair?")) return;

          const res = await fetch(
            `${API_BASE}/api/admin/session-chairs/${c._id}/resend-invite`,
            { method: "POST" }
          );

          const data = await res.json();

          if (data.success) {
            alert("Invitation email resent successfully.");
          } else {
            alert(data.message || "Failed to resend invitation");
          }
        }}
        className="mt-3 text-sm text-green-700 hover:underline"
      >
        Resend Invitation
      </button>
    </div>
  ))}
</div>




{/* PARTICIPANTS SECTION */}
<div className="bg-white rounded-2xl border border-green-100 p-5 space-y-4">

  {/* Header */}
  <div className="flex items-center justify-between">
    <h3 className="text-lg font-semibold text-green-700">
      Participants
    </h3>
    <span className="text-sm text-gray-500">
      Total: {filteredParticipants.length}
    </span>
  </div>
<div className="flex flex-wrap items-center gap-3">
  <button
    onClick={exportParticipantsCSV}
    className="px-4 py-2 text-sm font-medium rounded-lg bg-green-600 text-white hover:bg-green-700 transition"
  >
    Export CSV
  </button>

  <button
    onClick={exportParticipantsXLSX}
    className="px-4 py-2 text-sm font-medium rounded-lg bg-green-600 text-white hover:bg-green-700 transition"
  >
    Export XLSX
  </button>

  <button
    onClick={exportParticipantsPDF}
    className="px-4 py-2 text-sm font-medium rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 transition"
  >
    Export PDF
  </button>
</div>


  {/* Controls */}
<div className="flex flex-col gap-4">

  {/* ================= SORTING ================= */}
  <div className="flex flex-wrap items-center gap-3">
    <span className="text-sm font-semibold text-gray-700">
      Sort
    </span>

    {/* Sort By */}
    <select
      value={sortBy}
      onChange={(e) => setSortBy(e.target.value)}
      className="border rounded-lg px-3 py-1.5 text-sm"
    >
      <option value="">Select field</option>
      <option value="paperId">Paper ID</option>
      <option value="marks">Total Marks</option>
    </select>

    {/* Sort Order */}
    <select
      value={sortOrder}
      onChange={(e) => setSortOrder(e.target.value)}
      className="border rounded-lg px-3 py-1.5 text-sm"
    >
      <option value="asc">Ascending</option>
      <option value="desc">Descending</option>
    </select>

    {/* Merit Limit */}
    <select
      value={topLimit}
      onChange={(e) => setTopLimit(Number(e.target.value))}
      className="border rounded-lg px-3 py-1.5 text-sm"
    >
      <option value={0}>Show all</option>
      <option value={2}>Top 2</option>
      <option value={3}>Top 3</option>
      <option value={5}>Top 5</option>
    </select>
  </div>

  {/* ================= FILTERING ================= */}
  <div className="flex flex-wrap items-center gap-3">
    <span className="text-sm font-semibold text-gray-700">
      Filter
    </span>

    {/* Institute */}
    <input
      type="text"
      placeholder="Institute"
      value={filterInstitute}
      onChange={(e) => setFilterInstitute(e.target.value)}
      className="border rounded-lg px-3 py-1.5 text-sm"
    />

    {/* Branch */}
    <input
      type="text"
      placeholder="Branch"
      value={filterBranch}
      onChange={(e) => setFilterBranch(e.target.value)}
      className="border rounded-lg px-3 py-1.5 text-sm"
    />

    {/* Mode */}
    <select
      value={filterMode}
      onChange={(e) => setFilterMode(e.target.value)}
      className="border rounded-lg px-3 py-1.5 text-sm"
    >
      <option value="">All modes</option>
      <option value="Online">Online</option>
      <option value="Offline">Offline</option>
    </select>

    {/* Marks Range */}
    <input
      type="number"
      placeholder="Min marks"
      className="border rounded-lg px-2 py-1.5 text-sm w-24"
      value={marksRange[0]}
      onChange={(e) =>
        setMarksRange([Number(e.target.value), marksRange[1]])
      }
    />

    <span className="text-gray-400 text-sm">–</span>

    <input
      type="number"
      placeholder="Max marks"
      className="border rounded-lg px-2 py-1.5 text-sm w-24"
      value={marksRange[1]}
      onChange={(e) =>
        setMarksRange([marksRange[0], Number(e.target.value)])
      }
    />
  </div>
</div>


  {/* Participants List */}
  <div className="space-y-2">
    {/*PARTICIPANTS LIST */}
<div className="space-y-2">
  {filteredParticipants.map((p, index) => (
    <div
      key={p._id}
      className="bg-white border border-green-100 rounded-xl px-4 py-3 flex items-center justify-between gap-4 hover:shadow-sm transition"
    >
      {/* LEFT CONTENT */}
      <div className="flex-1 min-w-0">
        {/* Top row */}
        <div className="flex items-center flex-wrap gap-x-3 gap-y-1">

          {/* Serial */}
          <span className="text-xs text-gray-400">
            #{index + 1}
          </span>

          {/* Paper ID Tag */}
          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700">
            {p.paperId}
          </span>

          {/* Presenter Name */}
          <span className="font-semibold text-gray-900">
            {p.presenterName}
          </span>
        </div>

        {/* Paper title */}
        <div className="mt-1 text-sm text-gray-700 truncate">
          {p.paperTitle}
        </div>

        {/* Institute + Branch */}
        <div className="mt-0.5 text-xs text-gray-500 italic">
          {p.institute} • {p.branch}
        </div>
      </div>

      {/* RIGHT SIDE */}
      <div className="flex flex-col items-end gap-2 shrink-0">
        {/* Marks */}
        {typeof p.assessment?.total === "number" ? (
          <span className="font-semibold text-gray-800 flex items-center gap-1">
              {sortBy === "marks" && sortOrder === "desc" && index === 0 && "🥇"}
              {sortBy === "marks" && sortOrder === "desc" && index === 1 && "🥈"}
              {sortBy === "marks" && sortOrder === "desc" && index === 2 && "🥉"}
              {p.assessment.total}
            </span>
          ) : (
            <span className="text-xs italic text-gray-500">Pending</span>
          )}


        {/* View details */}
        <button
          onClick={() => setSelectedParticipant(p)}
          className="text-xs font-medium text-green-700 hover:underline"
        >
          View details
        </button>
      </div>
    </div>
  ))}
</div>
{selectedParticipant && (
  <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center">
    <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col relative">


      {/* Header */}
      <div className="flex justify-between items-start px-6 py-4 border-b">
  <h3 className="text-lg font-semibold text-green-700">
    Participant Details
  </h3>
  
</div>
<div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
      {/* Presenter */}
      <div>
    <div className="font-semibold text-gray-800 mb-1">Presenter</div>
    <div className="text-sm text-gray-700 space-y-1">
      <div>{selectedParticipant.presenterName}</div>
      <div>{selectedParticipant.email}</div>
      <div>{selectedParticipant.phone}</div>
      <div>
        {selectedParticipant.institute} • {selectedParticipant.branch}
      </div>
    </div>
  </div>
      {/* Paper */}
      <div>
    <div className="font-semibold text-gray-800 mb-1">Paper</div>
    <div className="text-sm text-gray-700 space-y-1">
      <div>Paper ID: {selectedParticipant.paperId}</div>
      <div>{selectedParticipant.paperTitle}</div>
      <div>Presentation Mode: {selectedParticipant.mode}</div>
    </div>
  </div>
      {/* Submission */}
      <div>
    <div className="font-semibold text-gray-800 mb-1">Submission</div>
    {selectedParticipant.submissionLink ? (
      <a
  href={submissionUrl}
  target="_blank"
  rel="noreferrer"
  className="text-sm text-green-700 hover:underline break-all"
>
  Open Drive Folder
</a>


    ) : (
      <div className="text-sm text-gray-500">No submission link</div>
    )}
  </div>

      {/* Co-authors */}
      <div>
    <div className="font-semibold text-gray-800 mb-1">Co-authors</div>
    {selectedParticipant.coAuthors?.length ? (
      <ul className="text-sm text-gray-700 space-y-1">
        {selectedParticipant.coAuthors.map((c, i) => (
          <li key={i}>
            {c.name} ({c.email})
          </li>
        ))}
      </ul>
    ) : (
      <div className="text-sm text-gray-500">No co-authors added</div>
    )}
  </div>

     {/* Assessment */}
<div>
  <h4 className="text-lg font-semibold text-green-700 mb-2">
    Assessment Breakdown
  </h4>

  {/* ===== MODE TABS ===== */}
  {isAdmin && (
    <div className="flex gap-2 mb-3">
      <button
        disabled={editingAssessment}
        onClick={() => setAssessmentMode("criteria")}
        className={`px-3 py-1.5 rounded-md text-sm font-semibold ${
          assessmentMode === "criteria"
            ? "bg-green-600 text-white"
            : "bg-gray-100 text-gray-700"
        } ${editingAssessment ? "opacity-50 cursor-not-allowed" : ""}`}
      >
        Criteria-wise
      </button>

      <button
        disabled={editingAssessment}
        onClick={() => setAssessmentMode("total")}
        className={`px-3 py-1.5 rounded-md text-sm font-semibold ${
          assessmentMode === "total"
            ? "bg-green-600 text-white"
            : "bg-gray-100 text-gray-700"
        } ${editingAssessment ? "opacity-50 cursor-not-allowed" : ""}`}
      >
        Direct Total
      </button>
    </div>
  )}

  {/* ===== EDIT BUTTONS ===== */}
  {isAdmin && (
    <div className="flex justify-end mb-2 gap-2">
      {!editingAssessment ? (
        <button
          onClick={() => setEditingAssessment(true)}
          className="px-3 py-1.5 bg-blue-600 text-white rounded text-sm"
        >
          Edit Marks
        </button>
      ) : (
        <>
          <button
            onClick={() => setEditingAssessment(false)}
            className="px-3 py-1.5 border rounded text-sm"
          >
            Cancel
          </button>
          <button
            onClick={handleAdminSaveMarks}
            className="px-3 py-1.5 bg-green-600 text-white rounded text-sm"
          >
            Save Changes
          </button>
        </>
      )}
    </div>
  )}

  <table className="w-full border text-sm">
    <thead className="bg-green-100">
      <tr>
        <th className="border px-3 py-2 text-left">Criteria</th>
        <th className="border px-3 py-2 text-center">Marks</th>
      </tr>
    </thead>

    <tbody>
      {/* ================= CRITERIA MODE ================= */}
      {assessmentMode === "criteria" ? (
        <>
          {ASSESSMENT_CRITERIA.map((label, idx) => (
            <tr key={idx}>
              <td className="border px-3 py-2">{label}</td>
              <td className="border px-3 py-2 text-center">
                {editingAssessment ? (
                  <input
                    type="number"
                    min={0}
                    max={10}
                    value={adminAssessmentForm.criteria[idx] ?? 0}
                    onChange={(e) => {
                      let value = Number(e.target.value) || 0;
                      value = Math.max(0, Math.min(10, value)); // 🔒 max 10

                      setAdminAssessmentForm((f) => {
                        const updated = [...f.criteria];
                        updated[idx] = value;
                        return { ...f, criteria: updated };
                      });
                    }}
                    className="w-20 border rounded text-center"
                  />
                ) : (
                  <span className="font-semibold">
                    {adminAssessmentForm.criteria[idx] ?? 0}
                  </span>
                )}
              </td>
            </tr>
          ))}

          <tr className="bg-gray-100 font-bold">
            <td className="border px-3 py-2">Total</td>
            <td className="border px-3 py-2 text-center">
              {adminAssessmentForm.criteria.reduce(
                (s, v) => s + Number(v || 0),
                0
              )}
            </td>
          </tr>
        </>
      ) : (
        /* ================= TOTAL MODE ================= */
        <tr className="bg-gray-100 font-bold">
          <td className="border px-3 py-2">Total</td>
          <td className="border px-3 py-2 text-center">
            {editingAssessment ? (
              <input
                type="number"
                min={0}
                max={50}
                value={adminAssessmentForm.total}
                onChange={(e) => {
                  let value = Number(e.target.value) || 0;
                  value = Math.max(0, Math.min(50, value)); // 🔒 max 50
                  setAdminAssessmentForm((f) => ({
                    ...f,
                    total: value,
                  }));
                }}
                className="w-20 border rounded text-center"
              />
            ) : (
              adminAssessmentForm.total
            )}
          </td>
        </tr>
      )}
    </tbody>
  </table>
</div>

</div>
<div className="px-6 py-3 border-t flex justify-end">
  <button
    onClick={() => setSelectedParticipant(null)}
    className="px-4 py-2 border rounded-md"
  >
    Close
  </button>
</div>

      </div>
      
    </div>
    
)}
  </div>
</div>
    </div>
  );
}