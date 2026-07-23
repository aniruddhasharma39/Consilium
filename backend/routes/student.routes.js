import express from "express";
import mongoose from "mongoose";
import { Participant } from "../models/Participant.js";
import { StudentCoordinator } from "../models/StudentCoordinator.js";
import { Event } from "../models/Event.js";
import { SessionChair } from "../models/SessionChair.js";

const router = express.Router();

/* ─────────────────────────────────────────────
   POST /api/student/participants
   Student coordinator adds a new participant
────────────────────────────────────────────── */
router.post("/participants", async (req, res) => {
  try {
    const { eventId, trackId, submittedBy, ...participantData } = req.body;

    if (!eventId || !trackId || !submittedBy) {
      return res.status(400).json({
        success: false,
        message: "Missing eventId, trackId, or submittedBy",
      });
    }

    const participant = await Participant.create({
      ...participantData,
      paperId: participantData.paperId.trim(),
      eventId: new mongoose.Types.ObjectId(eventId),
      trackId,
      createdBy: submittedBy,
    });

    console.log("✅ PARTICIPANT SAVED:", participant._id);
    res.json({ success: true, participant });
  } catch (err) {
    console.error("❌ PARTICIPANT INSERT ERROR:", err.message);
    res.status(400).json({ success: false, message: err.message });
  }
});

/* ─────────────────────────────────────────────
   GET /api/student/participants
   Student coordinator fetches participants for a track
────────────────────────────────────────────── */
router.get("/participants", async (req, res) => {
  const { eventId, trackId } = req.query;

  if (!eventId || !trackId) {
    return res.status(400).json({
      success: false,
      message: "Missing eventId or trackId",
    });
  }

  const participants = await Participant.find({
    eventId: new mongoose.Types.ObjectId(eventId),
    trackId: trackId,
  }).sort({ createdAt: 1 });

  res.json({ success: true, participants });
});

/* ─────────────────────────────────────────────
   PUT /api/student/participants/:id
   Student coordinator updates participant details
────────────────────────────────────────────── */
router.put("/participants/:id", async (req, res) => {
  try {
    const updated = await Participant.findByIdAndUpdate(
      req.params.id,
      {
        presenterName: req.body.presenterName,
        paperTitle: req.body.paperTitle,
        institute: req.body.institute,
        branch: req.body.branch,
        email: req.body.email,
        phone: req.body.phone,
        mode: req.body.mode,
        submissionLink: req.body.submissionLink,
        coAuthors: req.body.coAuthors,
      },
      { new: true, runValidators: false }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: "Participant not found" });
    }

    res.json({ success: true, participant: updated });
  } catch (err) {
    console.error("❌ STUDENT UPDATE ERROR:", err);
    res.status(500).json({ success: false, message: "Failed to update participant" });
  }
});

/* ─────────────────────────────────────────────
   DELETE /api/student/participants/:id
────────────────────────────────────────────── */
router.delete("/participants/:id", async (req, res) => {
  try {
    await Participant.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

/* ─────────────────────────────────────────────
   GET /api/student/session/:email
   Dashboard data for student coordinator
────────────────────────────────────────────── */
router.get("/session/:email", async (req, res) => {
  try {
    const student = await StudentCoordinator.findOne({
      email: req.params.email,
    });

    if (!student) {
      return res.status(404).json({ success: false, message: "Student coordinator not found" });
    }

    const event = await Event.findById(student.eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    const track = event.tracks.find((t) => String(t.id) === String(student.trackId));
    if (!track) {
      return res.status(404).json({ success: false, message: "Assigned track not found" });
    }

    const participants = await Participant.find({
      eventId: student.eventId,
      trackId: student.trackId,
    }).sort({ createdAt: 1 });

    const sessionChairs = await SessionChair.find({
      eventId: student.eventId,
      trackId: student.trackId,
    }).select("name email type -_id");

    res.json({
      success: true,
      student: {
        name: student.name,
        email: student.email,
        eventId: student.eventId,
        trackId: student.trackId,
      },
      event: {
        _id: event._id,
        title: event.title,
        date: event.date,
      },
      track: {
        _id: track._id,
        id: track.id,
        title: track.title,
        description: track.description,
        meetingLink: track.meetingLink || "",
      },
      sessionChairs,
      participants,
    });
  } catch (err) {
    console.error("❌ Student session fetch error:", err);
    res.status(500).json({ success: false });
  }
});

/* ─────────────────────────────────────────────
   PUT /api/student/track/meeting-link
   Student Coordinator updates meeting link for their track
────────────────────────────────────────────── */
router.put("/track/meeting-link", async (req, res) => {
  try {
    const { email, eventId, trackId, meetingLink } = req.body;

    if (!email || !eventId || !trackId) {
      return res.status(400).json({ success: false, message: "Missing required fields" });
    }

    const student = await StudentCoordinator.findOne({
      email: email.toLowerCase(),
      eventId,
      trackId,
    });

    if (!student) {
      return res.status(403).json({ success: false, message: "Unauthorized track access" });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    const track = event.tracks.find((t) => String(t.id) === String(trackId));
    if (!track) {
      return res.status(404).json({ success: false, message: "Track not found" });
    }

    track.meetingLink = meetingLink || "";
    await event.save();

    res.json({ success: true, meetingLink: track.meetingLink });
  } catch (err) {
    console.error("❌ Meeting link update error:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

export default router;
