import React, { useState, useEffect } from "react";
import { ASSESSMENT_CRITERIA } from "../constants.js";

export default function AssessmentModal({
  open,
  onClose,
  participants,
  currentIndex,
  onSaveAndNext,
  track,
  persistParticipants,
  onNext,
  onPrev,
  onScheduleToLast,
}) {
  if (!open || participants.length === 0) return null;

  const currentParticipant = participants[currentIndex];
  const isLast = currentIndex === participants.length - 1;

  // default mode
  const initialMode = currentParticipant?.assessment?.mode || "criteria";
  
  // ensure array size
  const defaultCriteria = Array.isArray(currentParticipant?.assessment?.criteria)
    ? currentParticipant.assessment.criteria
    : Array(ASSESSMENT_CRITERIA.length).fill(0);

  const defaultTotal = currentParticipant?.assessment?.total || 0;
  const defaultNotes = currentParticipant?.assessment?.notes || "";

  // Component state
  const [mode, setMode] = useState(initialMode); // 'criteria' | 'direct'
  const [form, setForm] = useState({
    criteria: defaultCriteria,
    total: defaultTotal,
    notes: defaultNotes,
  });

  const [savedMsg, setSavedMsg] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [showMarks, setShowMarks] = useState(false);

  // When participant index changes, load their data
  useEffect(() => {
    const pMode = currentParticipant?.assessment?.mode || "criteria";
    setMode(pMode);
    
    setForm({
      criteria: Array.isArray(currentParticipant?.assessment?.criteria) 
        ? [...currentParticipant.assessment.criteria] 
        : Array(ASSESSMENT_CRITERIA.length).fill(0),
      total: currentParticipant?.assessment?.total || 0,
      notes: currentParticipant?.assessment?.notes || "",
    });
    
    setIsDirty(false);
    setSavedMsg(false);
  }, [currentIndex, currentParticipant]);

  const handleCriteriaChange = (idx, val) => {
    let num = Number(val);
    if (isNaN(num)) num = 0;
    if (num < 0) num = 0;
    if (num > 10) num = 10;

    const newArr = [...form.criteria];
    newArr[idx] = num;
    
    setForm({ ...form, criteria: newArr });
    setIsDirty(true);
    setSavedMsg(false);
  };

  const handleTotalChange = (val) => {
    let num = Number(val);
    if (isNaN(num)) num = 0;
    if (num < 0) num = 0;
    if (num > 50) num = 50;

    setForm({ ...form, total: num });
    setIsDirty(true);
    setSavedMsg(false);
  };

  const handleSaveMarks = async () => {
    const finalTotal = mode === "criteria" 
      ? form.criteria.reduce((s, v) => s + (Number(v) || 0), 0)
      : form.total;

    const assessmentObj = {
      present: true,
      assessment: {
        criteria: mode === "criteria" ? form.criteria : [],
        total: finalTotal,
        notes: form.notes,
        mode: mode,
      },
    };

    await onSaveAndNext(currentIndex, assessmentObj);
    setIsDirty(false);
    setSavedMsg(true);
    setTimeout(() => setSavedMsg(false), 2000);
  };

  const handleMarkAbsent = async () => {
    if (!window.confirm(`Mark ${currentParticipant.presenterName} as Absent (0 marks)?`)) return;
    
    const assessmentObj = {
      present: false,
      assessment: {
        criteria: Array(ASSESSMENT_CRITERIA.length).fill(0),
        total: 0,
        notes: "Marked Absent",
        mode: "criteria",
      },
    };
    
    await onSaveAndNext(currentIndex, assessmentObj);
    setIsDirty(false);
    
    if (!isLast) onNext();
  };

  // navigation guards
  const guardedNext = () => {
    if (isDirty) {
      if (!window.confirm("You have unsaved changes. Discard and proceed?")) return;
    }
    onNext();
  };
  
  const guardedPrev = () => {
    if (isDirty) {
      if (!window.confirm("You have unsaved changes. Discard and proceed?")) return;
    }
    onPrev();
  };

  // derived value
  const derivedTotal = mode === "criteria" 
    ? form.criteria.reduce((s, v) => s + (Number(v) || 0), 0)
    : form.total;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => !isDirty && onClose()}></div>
      
      {/* Modal Content */}
      <div className="bg-white rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col relative z-10 max-h-[90vh]">
        
        {/* Header */}
        <div className="bg-green-700 text-white px-6 py-4 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold">
              {currentParticipant.paperId} — {currentParticipant.presenterName}
            </h2>
            <div className="text-green-100 text-sm mt-1">
              {currentParticipant.paperTitle}
            </div>
          </div>
          
          <div className="flex gap-2">
            <span className="bg-green-800 px-3 py-1 rounded-full text-xs font-semibold border border-green-600">
              {currentIndex + 1} / {participants.length}
            </span>
            <button 
              onClick={() => {
                if (isDirty && !window.confirm("Discard unsaved changes?")) return;
                onClose();
              }}
              className="text-green-100 hover:text-white hover:bg-green-600 rounded-full w-8 h-8 flex items-center justify-center transition-colors"
            >
              ✕
            </button>
          </div>
        </div>
        
        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1">
          
          {/* Details Row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 bg-gray-50 p-4 rounded-xl border border-gray-100">
            <div>
              <div className="text-xs text-gray-500 uppercase font-semibold">Institute</div>
              <div className="text-sm font-medium text-gray-800">{currentParticipant.institute || "—"}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500 uppercase font-semibold">Branch</div>
              <div className="text-sm font-medium text-gray-800">{currentParticipant.branch || "—"}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500 uppercase font-semibold">Mode</div>
              <div className="text-sm font-medium text-gray-800">{currentParticipant.mode || "—"}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500 uppercase font-semibold">Drive Link</div>
              {currentParticipant.submissionLink ? (
                <a href={currentParticipant.submissionLink} target="_blank" rel="noreferrer" className="text-sm font-medium text-blue-600 hover:underline truncate block">
                  Open Submissions
                </a>
              ) : (
                <div className="text-sm font-medium text-gray-400">Not provided</div>
              )}
            </div>
          </div>
          
          {/* Assessment Mode Toggle */}
          <div className="flex gap-2 mb-4 border-b border-gray-100 pb-4">
            <button
              onClick={() => {
                if (mode !== "criteria" && isDirty) {
                  if (!window.confirm("Switching modes will discard current unsaved marks. Proceed?")) return;
                }
                setMode("criteria");
                setIsDirty(false);
              }}
              className={\`px-4 py-2 rounded-lg text-sm font-semibold transition-colors \${
                mode === "criteria" 
                  ? "bg-green-100 text-green-800 border-green-200 border" 
                  : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
              }\`}
            >
              Criteria-based Marking
            </button>
            <button
              onClick={() => {
                if (mode !== "direct" && isDirty) {
                  if (!window.confirm("Switching modes will discard current unsaved marks. Proceed?")) return;
                }
                setMode("direct");
                setIsDirty(false);
              }}
              className={\`px-4 py-2 rounded-lg text-sm font-semibold transition-colors \${
                mode === "direct" 
                  ? "bg-green-100 text-green-800 border-green-200 border" 
                  : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
              }\`}
            >
              Direct Total Entry
            </button>
            
            <div className="ml-auto">
              <button
                onClick={() => setShowMarks(!showMarks)}
                className={\`px-4 py-2 rounded-lg text-sm font-semibold border transition-colors \${
                  showMarks
                    ? "bg-gray-100 text-gray-700 border-gray-300"
                    : "bg-white text-gray-600 border-gray-300 hover:bg-gray-50"
                }\`}
              >
                {showMarks ? "Hide Score" : "Show Score"}
              </button>
            </div>
          </div>
          
          {/* Marking Area */}
          <div className={\`transition-opacity duration-300 \${showMarks ? 'opacity-100' : 'opacity-0 h-0 overflow-hidden'}\`}>
            {mode === "criteria" ? (
              <div className="space-y-3 mb-6 bg-white p-5 rounded-xl border border-gray-200 shadow-sm">
                {ASSESSMENT_CRITERIA.map((criterion, idx) => (
                  <div key={idx} className="flex items-center justify-between pb-3 border-b border-gray-100 last:border-0 last:pb-0">
                    <label className="text-gray-700 font-medium">{criterion}</label>
                    <input
                      type="number"
                      min="0"
                      max="10"
                      value={form.criteria[idx] === 0 && !isDirty && initialMode !== 'criteria' ? "" : form.criteria[idx]}
                      onChange={(e) => handleCriteriaChange(idx, e.target.value)}
                      className="w-20 border border-gray-300 rounded-lg px-3 py-2 text-center focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
                    />
                  </div>
                ))}
                
                <div className="flex items-center justify-between pt-4 mt-2 border-t-2 border-gray-100">
                  <div className="text-lg font-bold text-gray-800">Total Score</div>
                  <div className="text-2xl font-black text-green-700 w-20 text-center">{derivedTotal} <span className="text-sm text-gray-500 font-normal">/ 50</span></div>
                </div>
              </div>
            ) : (
              <div className="mb-6 bg-white p-5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-between">
                <div>
                  <div className="text-lg font-bold text-gray-800">Total Score (Direct Entry)</div>
                  <div className="text-sm text-gray-500">Enter a single mark out of 50</div>
                </div>
                <input
                  type="number"
                  min="0"
                  max="50"
                  value={form.total === 0 && !isDirty && initialMode !== 'direct' ? "" : form.total}
                  onChange={(e) => handleTotalChange(e.target.value)}
                  className="w-24 text-2xl font-bold border border-gray-300 rounded-lg px-3 py-3 text-center focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
                  placeholder="0"
                />
              </div>
            )}
          </div>
          
          {/* Notes */}
          <div className="mb-4">
            <label className="block text-sm font-semibold text-gray-700 mb-2">Remarks / Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => {
                setForm({ ...form, notes: e.target.value });
                setIsDirty(true);
              }}
              placeholder="Any additional remarks..."
              className="w-full border border-gray-300 rounded-lg p-3 focus:ring-2 focus:ring-green-500 outline-none resize-none"
            />
          </div>
          
        </div>
        
        {/* Footer Controls */}
        <div className="bg-gray-50 border-t border-gray-200 p-4 md:p-6 flex flex-col md:flex-row justify-between items-center gap-4">
          
          {/* Nav Controls */}
          <div className="flex items-center gap-3 w-full md:w-auto">
            <button
              onClick={guardedPrev}
              disabled={currentIndex === 0}
              className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 bg-white disabled:opacity-50 disabled:bg-gray-100 hover:bg-gray-50 font-medium transition-colors"
            >
              ◀ Prev
            </button>
            <button
              onClick={guardedNext}
              disabled={isLast}
              className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 bg-white disabled:opacity-50 disabled:bg-gray-100 hover:bg-gray-50 font-medium transition-colors"
            >
              Next ▶
            </button>
          </div>
          
          {/* Status Message */}
          <div className="h-6 flex items-center justify-center">
            {savedMsg && (
              <span className="text-green-600 font-semibold flex items-center gap-1 animate-pulse">
                ✓ Saved successfully
              </span>
            )}
          </div>
          
          {/* Actions */}
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
            <button
              onClick={() => onScheduleToLast(currentIndex)}
              title="Move this participant to the end of the queue"
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 font-medium bg-white"
            >
              Skip
            </button>
            
            <button
              onClick={handleMarkAbsent}
              className="px-4 py-2 border border-red-200 text-red-600 bg-red-50 hover:bg-red-100 rounded-lg font-medium transition-colors"
            >
              Mark Absent
            </button>
            
            <button
              onClick={handleSaveMarks}
              className={\`px-6 py-2 rounded-lg font-bold text-white transition-colors shadow-sm \${
                isDirty ? "bg-green-600 hover:bg-green-700" : "bg-green-500 opacity-90"
              }\`}
            >
              Save Score
            </button>
          </div>
          
        </div>
      </div>
    </div>
  );
}
