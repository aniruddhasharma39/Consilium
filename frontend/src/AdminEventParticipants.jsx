import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import jsPDF from "jspdf";
import "jspdf-autotable";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

export default function AdminEventParticipants() {
  const { eventId } = useParams();
  const navigate = useNavigate();

  const [participants, setParticipants] = useState([]);
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(true);

  // filters
  const [selectedTrack, setSelectedTrack] = useState("ALL");
const [search, setSearch] = useState("");
const [sortKey, setSortKey] = useState("");
const [selectedParticipant, setSelectedParticipant] = useState(null);

  // 🔐 admin guard
  useEffect(() => {
    const role = sessionStorage.getItem("care_role");
    if (role !== "admin") {
      navigate("/login", { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    fetch(`${API_BASE}/api/admin/events/${eventId}/participants`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setParticipants(data.participants || []);
          setTracks(data.tracks || []);
        }
      })
      .finally(() => setLoading(false));
  }, [eventId]);

  const filteredParticipants = participants
  .filter((p) =>
    selectedTrack === "ALL"
      ? true
      : String(p.trackId) === String(selectedTrack)
  )
  .filter((p) => {
    const q = search.toLowerCase();
    return (
      p.presenterName.toLowerCase().includes(q) ||
      p.paperId.toLowerCase().includes(q) ||
      (p.institute || "").toLowerCase().includes(q)
    );
  })
  .sort((a, b) => {
    if (!sortKey) return 0;
    return (a[sortKey] || "").localeCompare(b[sortKey] || "");
  });
const exportData = () =>
  filteredParticipants.map((p) => ({
    "Paper ID": p.paperId,
    "Presenter Name": p.presenterName,
    "Institute": p.institute || "",
    "Track Name": p.trackName,
    "Mode": p.mode || "",
    "Marks": p.assessment?.total ?? "",
  }));

const exportCSV = () => {
  const ws = XLSX.utils.json_to_sheet(exportData());
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Participants");
  const buf = XLSX.write(wb, { bookType: "csv", type: "array" });
  saveAs(new Blob([buf]), "participants.csv");
};

const exportExcel = () => {
  const ws = XLSX.utils.json_to_sheet(exportData());
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Participants");
  const buf = XLSX.write(wb, { bookType: "xlsx", type: "array" });
  saveAs(new Blob([buf]), "participants.xlsx");
};

const exportPDF = () => {
  const doc = new jsPDF();
  doc.text("Event Participants", 14, 15);

  doc.autoTable({
    startY: 20,
    head: [[
      "Paper ID",
      "Presenter",
      "Institute",
      "Track",
      "Mode",
      "Marks",
    ]],
    body: exportData().map((p) => Object.values(p)),
  });

  doc.save("participants.pdf");
};

  if (loading) {
    return <div className="p-6">Loading participants…</div>;
  }

  return (
    <div className="flex-1 p-6">
      {/* HEADER */}
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold text-gray-800">
          Participants
        </h2>

        <button
          onClick={() => navigate("/dashboard")}
          className="text-sm text-green-700 hover:underline"
        >
          ← Back to Dashboard
        </button>
      </div>

     {/* FILTERS + ACTIONS */}
<div className="flex flex-wrap gap-4 items-center mb-6">
  {/* SEARCH */}
  <input
    type="text"
    placeholder="Search presenter / paper / institute"
    value={search}
    onChange={(e) => setSearch(e.target.value)}
    className="border rounded px-3 py-2 text-sm"
  />

  {/* TRACK FILTER */}
  <select
    value={selectedTrack}
    onChange={(e) => setSelectedTrack(e.target.value)}
    className="border rounded px-3 py-2 text-sm"
  >
    <option value="ALL">All Tracks</option>
    {tracks.map((t) => (
      <option key={t.id} value={t.id}>
        {t.title}
      </option>
    ))}
  </select>

  {/* SORT */}
  <select
    value={sortKey}
    onChange={(e) => setSortKey(e.target.value)}
    className="border rounded px-3 py-2 text-sm"
  >
    <option value="">No Sorting</option>
    <option value="presenterName">Presenter Name</option>
    <option value="trackName">Track Name</option>
  </select>

  {/* EXPORT */}
  <div className="ml-auto flex gap-2">
    <button
      onClick={exportCSV}
      className="px-3 py-2 text-sm border rounded hover:bg-gray-50"
    >
      CSV
    </button>
    <button
      onClick={exportExcel}
      className="px-3 py-2 text-sm border rounded hover:bg-gray-50"
    >
      Excel
    </button>
    <button
      onClick={exportPDF}
      className="px-3 py-2 text-sm border rounded hover:bg-gray-50"
    >
      PDF
    </button>
  </div>
</div>


      
     {/* LIST */}
<div className="space-y-3">

  {/* EMPTY STATE */}
  {filteredParticipants.length === 0 && (
    <div className="p-6 bg-white border border-dashed border-green-200 rounded-xl text-center text-gray-500">
      No participants found for this track.
    </div>
  )}

  {/* PARTICIPANTS */}
  {filteredParticipants.map((p, i) => (
    <div
      key={p._id}
      onClick={() => setSelectedParticipant(p)}
      className="cursor-pointer bg-white border border-green-100 rounded-xl p-4
                 flex justify-between items-center hover:shadow-md transition"
    >
      {/* LEFT */}
      <div className="flex-1">
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-400">#{i + 1}</span>
          <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-green-100 text-green-700">
            {p.paperId}
          </span>
          <span className="font-semibold text-gray-800">
            {p.presenterName}
          </span>
        </div>

        <div className="text-sm text-gray-700 mt-1 truncate">
          {p.paperTitle}
        </div>

        <div className="text-xs text-gray-500 mt-1">
          Track: <b>{p.trackName}</b>
        </div>
      </div>

      {/* RIGHT */}
      <div className="text-sm text-green-700 font-medium">
        View →
      </div>
    </div>
  ))}

</div>
{selectedParticipant && (
  <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center">
    <div className="bg-white rounded-2xl w-full max-w-2xl p-6 relative">

      <button
        onClick={() => setSelectedParticipant(null)}
        className="absolute top-3 right-4 text-gray-400 hover:text-gray-600"
      >
        ✕
      </button>

      <h3 className="text-xl font-semibold text-green-700 mb-4">
        Participant Details
      </h3>

      <div className="space-y-3 text-sm text-gray-700">
        <div><b>Presenter:</b> {selectedParticipant.presenterName}</div>
        <div><b>Email:</b> {selectedParticipant.email}</div>
        <div><b>Phone:</b> {selectedParticipant.phone}</div>

        <div className="pt-2">
          <b>Paper ID:</b> {selectedParticipant.paperId}
        </div>
        <div><b>Paper Title:</b> {selectedParticipant.paperTitle}</div>

        <div>
          <b>Track:</b> {selectedParticipant.trackName}
        </div>

        <div>
          <b>Mode:</b> {selectedParticipant.mode}
        </div>

        <div>
          <b>Marks:</b>{" "}
          {typeof selectedParticipant.assessment?.total === "number"
            ? selectedParticipant.assessment.total
            : "Pending"}
        </div>
      </div>
    </div>
  </div>
)}

      </div>
  );
}
