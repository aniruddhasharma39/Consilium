import React, { useState } from "react";
import { API_BASE } from "../constants.js";

export default function ProfileCard({ chair, onLogout }) {
  if (!chair) return null;
  return (
    <div className="w-full mt-6 px-6">
      <div className="flex items-center gap-4 bg-white/95 border border-green-100 rounded-2xl p-4 shadow-sm">
        <div className="w-16 h-16 md:w-20 md:h-20 rounded-full bg-green-600 flex items-center justify-center text-white font-bold text-2xl shadow-inner">
          {chair.name ? chair.name[0].toUpperCase() : "S"}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-lg font-semibold text-gray-800 truncate">
            {chair.name}
          </div>
          <div className="text-sm text-gray-600 mt-1">Role: Session Chair</div>
          <div className="text-sm text-gray-600 truncate">Email: {chair.email}</div>
          <div className="text-sm text-gray-600">
            Phone: {chair.phone || "—"}
          </div>
        </div>
        <div className="shrink-0">
          <button
            onClick={onLogout}
            className="px-3 py-2 rounded-md border border-red-200 text-red-600 hover:bg-red-50 font-medium transition-colors text-sm"
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );
}
