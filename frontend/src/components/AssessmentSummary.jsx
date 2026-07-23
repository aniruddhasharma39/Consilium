import React from "react";
import { ASSESSMENT_CRITERIA } from "../constants.js";

export default function AssessmentSummary({ participants, onClose }) {
  // sort by total marks (descending)
  const sorted = [...participants].sort((a, b) => {
    const ta = a.assessment?.total ?? 0;
    const tb = b.assessment?.total ?? 0;
    return tb - ta;
  });

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white max-w-6xl w-full rounded-2xl shadow-2xl flex flex-col max-h-[90vh]">
        
        {/* HEADER */}
        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50 rounded-t-2xl">
          <h2 className="text-xl font-bold text-gray-800">
            Assessment Summary
          </h2>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-gray-200 text-gray-600 hover:bg-gray-300 flex items-center justify-center transition-colors font-bold"
          >
            ✕
          </button>
        </div>

        {/* TABLE WRAPPER */}
        <div className="p-6 overflow-auto flex-1">
          <table className="w-full border border-gray-200 text-sm rounded-xl overflow-hidden shadow-sm">
            <thead className="bg-green-50 text-green-900 border-b border-green-200">
              <tr>
                <th className="border-r border-green-200 px-3 py-3 font-semibold text-center w-12">#</th>
                <th className="border-r border-green-200 px-3 py-3 font-semibold text-left">Presenter</th>
                <th className="border-r border-green-200 px-3 py-3 font-semibold text-center whitespace-nowrap">Paper ID</th>
                <th className="border-r border-green-200 px-3 py-3 font-semibold text-left max-w-[200px]">Title</th>
                {ASSESSMENT_CRITERIA.map((c, i) => (
                  <th key={i} className="border-r border-green-200 px-2 py-3 font-medium text-xs text-center leading-tight">
                    {c}
                  </th>
                ))}
                <th className="px-3 py-3 font-bold text-center text-green-800 bg-green-100">Total</th>
              </tr>
            </thead>

            <tbody className="bg-white">
              {sorted.map((p, idx) => {
                const assessment = p.assessment || {};
                const mode = assessment.mode || "criteria";
                const criteria =
                  Array.isArray(assessment.criteria) && assessment.criteria.length === ASSESSMENT_CRITERIA.length
                    ? assessment.criteria
                    : Array(ASSESSMENT_CRITERIA.length).fill(0);

                return (
                  <tr key={p._id || p.paperId} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                    
                    <td className="border-r border-gray-100 px-3 py-2 text-center text-gray-500 font-medium">
                      {idx + 1}
                    </td>
                    <td className="border-r border-gray-100 px-3 py-2 font-medium text-gray-800">
                      {p.presenterName}
                    </td>
                    <td className="border-r border-gray-100 px-3 py-2 text-center">
                      <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded text-xs font-semibold">
                        {p.paperId}
                      </span>
                    </td>
                    <td className="border-r border-gray-100 px-3 py-2 text-gray-600 truncate max-w-[200px]" title={p.paperTitle}>
                      {p.paperTitle}
                    </td>

                    {mode === "direct" ? (
                      <td colSpan={5} className="border-r border-gray-100 px-3 py-2 text-center italic text-gray-400 bg-gray-50/50">
                        Direct total entry
                      </td>
                    ) : (
                      criteria.map((c, i) => (
                        <td key={i} className="border-r border-gray-100 px-2 py-2 text-center font-medium text-gray-700">
                          {c || "-"}
                        </td>
                      ))
                    )}

                    <td className="px-3 py-2 text-center font-bold text-lg bg-green-50/30 text-green-700 border-l-2 border-green-100">
                      {assessment.total ?? <span className="text-sm font-normal text-gray-400 italic">0</span>}
                    </td>
                  </tr>
                );
              })}
              
              {sorted.length === 0 && (
                <tr>
                  <td colSpan={10} className="px-6 py-8 text-center text-gray-500 italic">
                    No participants to display
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
