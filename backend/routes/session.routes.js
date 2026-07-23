import express from "express";
import mongoose from "mongoose";
import { SessionChair } from "../models/SessionChair.js";
import { Event } from "../models/Event.js";
import { Participant } from "../models/Participant.js";

const router = express.Router();

/* ─────────────────────────────────────────────
   GET /api/session/:email
   Session chair dashboard data
────────────────────────────────────────────── */
router.get("/:email", async (req, res) => {
  try {
    const chair = await SessionChair.findOne({
      email: req.params.email.toLowerCase(),
    });

    if (!chair) {
      return res.status(404).json({ success: false, message: "Session chair not found" });
    }

    const event = await Event.findById(chair.eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    const track = event.tracks.find(
      (t) => String(t.id) === String(chair.trackId)
    );

    if (!track) {
      return res.status(404).json({ success: false, message: "Track not found" });
    }

    const participants = await Participant.find({
      eventId: chair.eventId,
      trackId: chair.trackId,
    }).sort({ createdAt: 1 });

    res.json({ success: true, chair, track, participants });
  } catch (err) {
    console.error("❌ Session fetch error:", err);
    res.status(500).json({ success: false });
  }
});

/* ─────────────────────────────────────────────
   GET /api/session/track-status
   Get current track lock status for session chair
────────────────────────────────────────────── */
router.get("/track-status", async (req, res) => {
  try {
    const { eventId, trackId } = req.query;

    if (!eventId || !trackId) {
      return res.status(400).json({
        success: false,
        message: "eventId and trackId are required",
      });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    const track = event.tracks.find(
      (t) => String(t.id) === String(trackId)
    );

    if (!track) {
      return res.status(404).json({ success: false, message: "Track not found" });
    }

    res.json({ success: true, assessmentLocked: !!track.assessmentLocked });
  } catch (err) {
    console.error("TRACK STATUS ERROR:", err);
    res.status(500).json({ success: false, message: "Failed to fetch track status" });
  }
});

/* ─────────────────────────────────────────────
   GET /api/session/participants
   Participants for session chair's assessment view
────────────────────────────────────────────── */
router.get("/participants", async (req, res) => {
  try {
    const { eventId, trackId } = req.query;

    if (!eventId || !trackId) {
      return res.status(400).json({ success: false, message: "Missing eventId or trackId" });
    }

    const participants = await Participant.find({
      eventId: new mongoose.Types.ObjectId(eventId),
      trackId,
    }).sort({ createdAt: 1 });

    res.json({ success: true, participants });
  } catch (err) {
    console.error("❌ Session participant fetch error:", err);
    res.status(500).json({ success: false });
  }
});

/* ─────────────────────────────────────────────
   PATCH /api/session/participants/:id/assessment
   Session chair saves assessment for a participant
────────────────────────────────────────────── */
router.patch("/participants/:id/assessment", async (req, res) => {
  try {
    const { assessment } = req.body;

    const participant = await Participant.findById(req.params.id);
    if (!participant) {
      return res.status(404).json({ success: false, message: "Participant not found" });
    }

    const event = await Event.findById(participant.eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    const track = event.tracks.find(
      (t) => String(t.id) === String(participant.trackId)
    );

    if (!track) {
      return res.status(404).json({ success: false, message: "Track not found" });
    }

    // Block if locked
    if (track.assessmentLocked) {
      return res.status(403).json({
        success: false,
        message: "Assessment is locked by admin",
      });
    }

    const updated = await Participant.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          "assessment.criteria": assessment.criteria || [],
          "assessment.total": assessment.total,
          "assessment.notes": assessment.notes || "",
          "assessment.mode": assessment.mode || "criteria",
          "assessment.evaluatedBy": req.body.evaluatedBy || "sessionChair",
          status: "EVALUATED",
        },
      },
      { new: true }
    );

    res.json({ success: true, participant: updated });
  } catch (err) {
    console.error("ASSESSMENT SAVE ERROR:", err);
    res.status(500).json({ success: false, message: "Failed to save assessment" });
  }
});

export default router;
