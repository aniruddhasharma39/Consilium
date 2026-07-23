import React, { useState } from "react";

export default function TrackCard({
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
  const [copied, setCopied] = useState(false);

  const totalAssessed = participants.filter(
    (p) => typeof p.assessment?.total === "number"
  ).length;

  const progressPercent =
    totalSubs > 0 ? Math.round((totalAssessed / totalSubs) * 100) : 0;

  const handleCopyMeetingLink = async () => {
    try {
      await navigator.clipboard.writeText(normalizedMeetingLink);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Copy failed", err);
    }
  };

  const normalizedMeetingLink =
    track?.meetingLink
      ? track.meetingLink.startsWith("http")
        ? track.meetingLink
        : \`https://\${track.meetingLink}\`
      : "";

  return (
    <div className="w-full mt-6 px-4 md:px-6">
      <div className="bg-white/95 border border-green-100 rounded-2xl p-4 md:p-6 shadow-sm">
        
        {/* HEADER */}
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="flex-1 min-w-0 cursor-pointer" onClick={onToggleCollapse}>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="text-lg md:text-xl font-semibold text-green-700 truncate">
                {track.id} — {track.title}
              </div>
              
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onStartAssessment();
                }}
                disabled={track.assessmentLocked}
                className={\`px-4 py-2 rounded-md text-sm font-semibold w-full sm:w-fit transition \${
                  track.assessmentLocked
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed"
                    : "bg-green-600 text-white hover:bg-green-700"
                }\`}
              >
                {track.assessmentLocked ? "Assessment Locked" : "Start Assessment"}
              </button>
            </div>

            <div className="text-sm text-justify text-gray-600 mt-2 line-clamp-2 md:line-clamp-none">
              {track.description}
            </div>

            <div className="text-sm text-gray-500 mt-3">
              Chairs:{" "}
              <span className="font-medium text-gray-700">
                {chairs.internal ? \`\${chairs.internal.name} (Internal)\` : "—"}
              </span>,{" "}
              <span className="font-medium text-gray-700">
                {chairs.external ? \`\${chairs.external.name} (External)\` : "—"}
              </span>
            </div>

            {/* ===== Online Meeting Link ===== */}
            {track?.meetingLink && (
              <div className="mt-4 inline-flex items-center gap-3 w-full max-w-[520px] rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2" onClick={(e) => e.stopPropagation()}>
                <a
                  href={normalizedMeetingLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-emerald-900 truncate flex-1 hover:underline font-medium"
                  title={normalizedMeetingLink}
                >
                  {normalizedMeetingLink}
                </a>

                <a
                  href={normalizedMeetingLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-md bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition shrink-0"
                >
                  Join
                </a>

                <button
                  onClick={handleCopyMeetingLink}
                  className="px-3 py-1.5 rounded-md border border-emerald-300 bg-white text-emerald-700 text-xs font-semibold hover:bg-emerald-50 transition shrink-0"
                >
                  {copied ? "Copied!" : "Copy"}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* PROGRESS BAR */}
        <div className="mt-6 flex items-center gap-4">
          <div className="text-sm font-semibold text-gray-700 w-24 shrink-0">
            Progress
          </div>
          <div className="flex-1 h-3 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-green-500 transition-all duration-500"
              style={{ width: \`\${progressPercent}%\` }}
            />
          </div>
          <div className="text-sm font-semibold text-green-700 w-12 text-right shrink-0">
            {progressPercent}%
          </div>
        </div>

        {/* PARTICIPANTS LIST */}
        {!collapsed && (
          <div className="mt-8 border-t border-gray-100 pt-6">
            <h3 className="text-lg font-bold text-gray-800 mb-4">
              Participants ({totalSubs})
            </h3>
            
            <div className="space-y-3">
              {participants.map((p, index) => {
                const total = p.assessment?.total;
                const isAssessed = typeof total === "number";

                return (
                  <div
                    key={p._id}
                    className="flex flex-col md:flex-row items-start md:items-center justify-between p-4 rounded-xl border border-gray-100 bg-gray-50 hover:bg-white hover:border-green-200 transition-colors gap-4"
                  >
                    <div className="flex gap-4 w-full md:w-auto overflow-hidden">
                      <div className="font-bold text-gray-400 w-6 mt-0.5 shrink-0">
                        {index + 1}.
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-gray-800 truncate">
                          {p.presenterName}
                          <span className="text-xs ml-2 font-normal text-gray-500 bg-gray-200 px-2 py-0.5 rounded-full inline-block mt-1 md:mt-0">
                            {p.paperId}
                          </span>
                        </div>
                        <div className="text-sm text-gray-600 mt-1 line-clamp-1">
                          {p.paperTitle}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between w-full md:w-auto md:gap-4 ml-10 md:ml-0 border-t md:border-0 border-gray-200 pt-3 md:pt-0 shrink-0">
                      <div className="flex items-center gap-2">
                        {isAssessed ? (
                          <span className="text-sm font-bold text-green-700 bg-green-100 px-3 py-1 rounded-md">
                            Score: {total}
                          </span>
                        ) : (
                          <span className="text-sm font-medium text-orange-600 bg-orange-50 px-3 py-1 rounded-md border border-orange-100">
                            Pending
                          </span>
                        )}
                      </div>
                      
                      <button
                        onClick={() => onOpenParticipant(index)}
                        className="text-sm font-medium text-blue-600 hover:text-blue-800 hover:underline px-2 py-1"
                      >
                        {isAssessed ? "Edit" : "Evaluate"}
                      </button>
                    </div>
                  </div>
                );
              })}
              
              {participants.length === 0 && (
                <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                  No participants registered for this track yet.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
