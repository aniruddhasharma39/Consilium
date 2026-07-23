import express from "express";
import { Event } from "../models/Event.js";

const router = express.Router();

/* ─────────────────────────────────────────────
   PUT /api/event/:eventId/track/:trackId/meeting-link
   Update track meeting link (used by Admin / Session Chair)
────────────────────────────────────────────── */
router.put("/:eventId/track/:trackId/meeting-link", async (req, res) => {
  try {
    const { eventId, trackId } = req.params;
    const { meetingLink } = req.body;

    if (!meetingLink || typeof meetingLink !== "string") {
      return res.status(400).json({ success: false, message: "Valid meeting link is required" });
    }

    const result = await Event.updateOne(
      { _id: eventId, "tracks.id": trackId },
      { $set: { "tracks.$.meetingLink": meetingLink.trim() } }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ success: false, message: "Event or track not found" });
    }

    return res.json({ success: true, message: "Meeting link updated successfully" });
  } catch (err) {
    console.error("❌ UPDATE MEETING LINK ERROR:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

/* ─────────────────────────────────────────────
   GET /api/event/:eventId/track/:trackId/meeting-link
   Get track meeting link
────────────────────────────────────────────── */
router.get("/:eventId/track/:trackId/meeting-link", async (req, res) => {
  try {
    const { eventId, trackId } = req.params;

    const event = await Event.findOne(
      { _id: eventId, "tracks.id": trackId },
      { "tracks.$": 1 }
    );

    if (!event || !event.tracks.length) {
      return res.status(404).json({ success: false, message: "Track not found" });
    }

    const track = event.tracks[0];

    return res.json({
      success: true,
      meetingLink: track.meetingLink || "",
      assessmentLocked: track.assessmentLocked,
    });
  } catch (err) {
    console.error("❌ GET MEETING LINK ERROR:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

/* ─────────────────────────────────────────────
   POST /api/admin/tracks/:eventId/:trackId/lock
   Admin toggles assessment lock for a track
   (Putting this here since it deals with track-level properties, 
   even though it's technically an admin action, keeping paths matching original)
────────────────────────────────────────────── */
// Note: original route was app.post("/api/admin/tracks/:eventId/:trackId/lock"
// We will mount this router on /api so the path is /admin/tracks/:eventId/:trackId/lock
router.post("/admin/tracks/:eventId/:trackId/lock", async (req, res) => {
  try {
    const { eventId, trackId } = req.params;
    const { locked } = req.body;

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    const track = event.tracks.find((t) => String(t.id) === String(trackId));
    if (!track) {
      return res.status(404).json({ success: false, message: "Track not found" });
    }

    track.assessmentLocked = Boolean(locked);
    track.lockedAt = new Date();
    track.lockedBy = "admin";

    await event.save();

    res.json({ success: true, assessmentLocked: track.assessmentLocked });
  } catch (err) {
    console.error("❌ LOCK ROUTE ERROR:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

export default router;
