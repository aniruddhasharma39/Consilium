import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { API_BASE } from "../constants.js";

export default function Dashboard({ events, refreshEvents }) {
  const [participantCounts, setParticipantCounts] = useState({});
  const [sessionChairCounts, setSessionChairCounts] = useState({});

  useEffect(() => {
    fetch(`${API_BASE}/api/admin/events/participant-counts`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setParticipantCounts(data.counts || {});
        }
      });
  }, []);

  useEffect(() => {
    fetch(`${API_BASE}/api/admin/events/session-chair-counts`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setSessionChairCounts(data.counts || {});
        }
      });
  }, []);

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
            return (
              <div
                key={ev._id || ev.id}
                className="bg-white border border-green-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition"
              >
                <div className="flex items-start justify-between gap-6">

                  {/* LEFT: Event Info */}
                  <div className="flex-1 min-w-0">
                    <h3 className="text-xl font-semibold text-green-700 truncate">
                      {ev.title}
                    </h3>

                    <p className="text-sm text-gray-600 mt-1 line-clamp-2 text-justify">
                      {ev.description || "No description available for this event."}
                    </p>

                    <p className="text-sm text-gray-500 mt-2">
                      Date: {ev.date || "—"}
                    </p>
                  </div>

                  {/* RIGHT: Stats + Actions */}
                  <div className="flex flex-col items-end gap-4 shrink-0">

                    {/* STATS */}
                    <div className="flex items-center gap-6">
                      <div className="text-center">
                        <div className="text-xs uppercase tracking-wide text-gray-500">
                          Tracks
                        </div>
                        <div className="text-lg font-semibold text-gray-800">
                          {ev.tracks?.length || 0}
                        </div>
                      </div>

                      <div className="text-center">
                        <div className="text-xs uppercase tracking-wide text-gray-500">
                          Chairs
                        </div>
                        <div className="text-lg font-semibold text-gray-800">
                          {sessionChairCounts[ev._id || ev.id] || 0}
                        </div>
                      </div>

                      <div className="text-center">
                        <div className="text-xs uppercase tracking-wide text-gray-500">
                          Participants
                        </div>
                        <div className="text-lg font-semibold text-gray-800">
                          {participantCounts[ev._id || ev.id] || 0}
                        </div>
                      </div>
                    </div>

                    {/* ACTIONS */}
                    <div className="flex gap-3">
                      <Link
                        to={`/event/${ev._id || ev.id}`}
                        className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-md text-sm font-semibold"
                      >
                        View Details
                      </Link>
                      <Link
                        to={`/admin/events/${ev._id || ev.id}/participants`}
                        className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-md text-sm font-semibold"
                      >
                        View Participants
                      </Link>
                    </div>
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
