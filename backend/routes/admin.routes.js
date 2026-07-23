import express from "express";
import mongoose from "mongoose";
import { Event } from "../models/Event.js";
import { Participant } from "../models/Participant.js";
import { SessionChair } from "../models/SessionChair.js";
import { StudentCoordinator } from "../models/StudentCoordinator.js";
import { hashPassword, generateSimplePassword } from "../utils/auth.js";
import { sendMail } from "../mailer.js";

const router = express.Router();

/* ─────────────────────────────────────────────
   POST /api/admin/events
   Create a new event with session chairs + student coordinators
────────────────────────────────────────────── */
router.post("/events", async (req, res) => {
  console.log("🔥 ADMIN EVENT CREATE API HIT 🔥");

  try {
    const eventData = req.body;
    const event = await Event.create(eventData);
    console.log("🚀 CREATE EVENT CALLED");

    /* ── SESSION CHAIRS ── */
    for (const chair of eventData.sessionChairs || []) {
      const email = chair.email?.trim().toLowerCase();
      if (!email) continue;

      const exists = await SessionChair.findOne({
        email,
        eventId: event._id.toString(),
      });
      if (exists) continue;

      const tempPassword = chair.password || Math.random().toString(36).slice(-8);

      await SessionChair.create({
        name: chair.name,
        email,
        phone: chair.phone,
        type: chair.type,
        passwordHash: hashPassword(tempPassword),
        trackId: chair.trackId,
        eventId: event._id.toString(),
      });

      console.log("✅ Session chair saved (no email sent on create)");
    }

    /* ── STUDENT COORDINATORS ── */
    for (const sc of eventData.studentCoordinators || []) {
      const exists = await StudentCoordinator.findOne({
        email: sc.email,
        eventId: event._id.toString(),
      });
      if (exists) continue;
      if (!sc.password) continue;

      await StudentCoordinator.create({
        name: sc.name,
        email: sc.email.trim().toLowerCase(),
        phone: sc.phone,
        passwordHash: hashPassword(sc.password),
        trackId: sc.trackId,
        eventId: event._id.toString(),
      });

      await sendMail({
        to: sc.email,
        subject: "Consilium — Student Coordinator Access",
        html: `
          <p>Hello ${sc.name},</p>
          <p>You have been assigned as <b>Student Coordinator</b> on the Consilium platform.</p>
          <p><b>Password:</b> ${sc.password}</p>
          <p>Please login to Consilium to get started.</p>
        `,
      });
    }

    res.status(201).json({ success: true, event });
  } catch (error) {
    console.error("❌ Create event error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

/* ─────────────────────────────────────────────
   PUT /api/admin/events/:id
   Update event — safe merge, no data loss
────────────────────────────────────────────── */
router.put("/events/:id", async (req, res) => {
  const eventId = req.params.id;
  try {
    const incoming = req.body;

    const oldEvent = await Event.findById(eventId);
    if (!oldEvent) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    console.log("🔥 ADMIN EVENT UPDATE API HIT 🔥");

    /* ── SESSION CHAIR SYNC ── */
    if (Array.isArray(incoming.sessionChairs) && incoming.sessionChairs.length > 0) {
      const normalizedChairs = incoming.sessionChairs.map((c) => ({
        ...c,
        email: c.email.toLowerCase().trim(),
      }));

      const dbChairs = await SessionChair.find({ eventId });

      const dbChairMap = new Map(
        dbChairs.map((c) => [`${c.email}-${c.trackId}`, c])
      );

      const incomingChairKeys = new Set(
        normalizedChairs.map((c) => `${c.email}-${c.trackId}`)
      );

      // UPSERT
      for (const c of normalizedChairs) {
        const key = `${c.email}-${c.trackId}`;

        if (!dbChairMap.has(key)) {
          // New chair — create + send invite
          const tempPassword = c.password || Math.random().toString(36).slice(-8);

          await SessionChair.create({
            name: c.name,
            email: c.email,
            phone: c.phone,
            type: c.type,
            passwordHash: hashPassword(tempPassword),
            trackId: c.trackId,
            eventId,
          });

          try {
            await sendMail({
              to: c.email,
              subject: "Consilium — Session Chair Invitation",
              html: `
                <p>Hello <b>${c.name}</b>,</p>
                <p>You have been assigned as a <b>${c.type} Session Chair</b> on Consilium.</p>
                <p><b>Track:</b> ${c.trackId}</p>
                <p><b>Login Email:</b> ${c.email}</p>
                <p><b>Temporary Password:</b> ${tempPassword}</p>
                <p>Please login to Consilium to get started.</p>
              `,
            });
            console.log("✅ Session chair invitation sent to:", c.email);
          } catch (err) {
            console.error("❌ Session chair mail failed:", err.message);
          }
        } else {
          // Update existing
          await SessionChair.updateOne(
            { email: c.email, trackId: c.trackId, eventId },
            { $set: { name: c.name, phone: c.phone, type: c.type } }
          );
        }
      }

      // Delete removed chairs
      for (const db of dbChairs) {
        const key = `${db.email}-${db.trackId}`;
        if (!incomingChairKeys.has(key)) {
          await SessionChair.deleteOne({ _id: db._id });
        }
      }
    }

    /* ── EVENT FIELD UPDATE ── */
    const updatePayload = {};
    if (typeof incoming.title === "string") updatePayload.title = incoming.title;
    if (typeof incoming.description === "string") updatePayload.description = incoming.description;
    if (typeof incoming.date === "string") updatePayload.date = incoming.date;
    if (Array.isArray(incoming.tracks)) {
      updatePayload.tracks = incoming.tracks.map((t) => ({
        ...t,
        assessmentLocked:
          typeof t.assessmentLocked === "boolean" ? t.assessmentLocked : true,
      }));
    }

    const updatedEvent = await Event.findByIdAndUpdate(
      eventId,
      { $set: updatePayload },
      { new: true }
    );

    console.log("🧪 UPDATE TARGET", eventId);
    if (!updatedEvent) {
      console.error("❌ UPDATE FAILED — NO DOCUMENT MATCHED", eventId);
    }

    res.json({ success: true, event: updatedEvent });
  } catch (error) {
    console.error("❌ Update event error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

/* ─────────────────────────────────────────────
   GET /api/admin/events
   Fetch all events (used by dashboard)
────────────────────────────────────────────── */
router.get("/events", async (_req, res) => {
  try {
    const events = await Event.find().sort({ createdAt: -1 }).lean();
    console.log("📦 Admin fetch events:", events.length);
    res.json({ success: true, events });
  } catch (err) {
    console.error("❌ Admin fetch events error:", err);
    res.status(500).json({ success: false, events: [] });
  }
});

/* ─────────────────────────────────────────────
   GET /api/admin/events/participant-counts
────────────────────────────────────────────── */
router.get("/events/participant-counts", async (req, res) => {
  try {
    const counts = await Participant.aggregate([
      { $match: { eventId: { $ne: null } } },
      { $group: { _id: "$eventId", count: { $sum: 1 } } },
    ]);

    const map = {};
    counts.forEach((c) => { map[c._id.toString()] = c.count; });

    res.json({ success: true, counts: map });
  } catch (err) {
    console.error("Participant count error:", err);
    res.status(500).json({ success: false });
  }
});

/* ─────────────────────────────────────────────
   GET /api/admin/events/session-chair-counts
────────────────────────────────────────────── */
router.get("/events/session-chair-counts", async (req, res) => {
  try {
    const counts = await SessionChair.aggregate([
      { $match: { eventId: { $ne: null } } },
      { $group: { _id: "$eventId", count: { $sum: 1 } } },
    ]);

    const map = {};
    counts.forEach((c) => { map[c._id] = c.count; });

    res.json({ success: true, counts: map });
  } catch (err) {
    console.error("Session chair count error:", err);
    res.status(500).json({ success: false });
  }
});

/* ─────────────────────────────────────────────
   GET /api/admin/events/:eventId/participants
   All participants for an event, enriched with track name
────────────────────────────────────────────── */
router.get("/events/:eventId/participants", async (req, res) => {
  try {
    const { eventId } = req.params;

    const event = await Event.findById(eventId);
    if (!event) {
      return res.json({ success: false, message: "Event not found" });
    }

    const participants = await Participant.find({
      eventId: new mongoose.Types.ObjectId(eventId),
    });

    const trackMap = {};
    event.tracks.forEach((t) => { trackMap[t.id] = t.title; });

    const enriched = participants.map((p) => ({
      ...p.toObject(),
      trackName: trackMap[p.trackId] || "—",
    }));

    res.json({ success: true, participants: enriched, tracks: event.tracks });
  } catch (err) {
    console.error("ADMIN PARTICIPANTS ERROR:", err);
    res.status(500).json({ success: false });
  }
});

/* ─────────────────────────────────────────────
   GET /api/admin/events/:id
   Single event by ID
────────────────────────────────────────────── */
router.get("/events/:id", async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }
    return res.json({ success: true, event });
  } catch (err) {
    console.error("Fetch single event error:", err);
    return res.status(500).json({ success: false, message: "Server error" });
  }
});

/* ─────────────────────────────────────────────
   GET /api/admin/participants/stats
────────────────────────────────────────────── */
router.get("/participants/stats", async (req, res) => {
  try {
    const { eventId } = req.query;
    if (!eventId) {
      return res.status(400).json({ success: false, message: "eventId is required" });
    }

    const query = mongoose.Types.ObjectId.isValid(eventId)
      ? {
          $or: [
            { eventId: eventId },
            { eventId: new mongoose.Types.ObjectId(eventId) },
          ],
        }
      : { eventId: eventId };

    const participants = await Participant.find(query);
    const stats = {};

    for (const p of participants) {
      const trackId = String(p.trackId);
      if (!stats[trackId]) stats[trackId] = { total: 0, assessed: 0 };
      stats[trackId].total += 1;
      if (typeof p.assessment?.total === "number") {
        stats[trackId].assessed += 1;
      }
    }

    res.json({ success: true, stats });
  } catch (err) {
    console.error("❌ Participant stats error:", err.message);
    res.status(500).json({ success: false, error: err.message });
  }
});

/* ─────────────────────────────────────────────
   GET /api/admin/participants
   Participants by event + track (for track details panel)
────────────────────────────────────────────── */
router.get("/participants", async (req, res) => {
  try {
    const { eventId, trackId } = req.query;
    if (!eventId || !trackId) {
      return res.status(400).json({ success: false, message: "Missing eventId or trackId" });
    }

    const participants = await Participant.find({
      eventId: new mongoose.Types.ObjectId(eventId),
      trackId: String(trackId),
    }).sort({ createdAt: -1 });

    return res.json({ success: true, participants });
  } catch (err) {
    console.error("❌ Admin track participants fetch error:", err);
    return res.status(500).json({ success: false, message: "Failed to fetch participants" });
  }
});

/* ─────────────────────────────────────────────
   GET /api/admin/participants/:eventId
────────────────────────────────────────────── */
router.get("/participants/:eventId", async (req, res) => {
  const participants = await Participant.find({ eventId: req.params.eventId });
  res.json({ success: true, participants });
});

/* ─────────────────────────────────────────────
   PUT /api/admin/participants/:id
   Update assessment (simple)
────────────────────────────────────────────── */
router.put("/participants/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { assessment } = req.body;

    const updated = await Participant.findByIdAndUpdate(
      id,
      {
        $set: {
          assessment: {
            criteria: assessment.criteria || [],
            total: assessment.total ?? 0,
          },
        },
      },
      { new: true }
    );

    res.json({ success: true, participant: updated });
  } catch (err) {
    console.error("ADMIN MARK UPDATE FAILED:", err);
    res.status(500).json({ success: false, message: "Update failed" });
  }
});

/* ─────────────────────────────────────────────
   PUT /api/admin/participants/:id/assessment
   Full assessment override by admin
────────────────────────────────────────────── */
router.put("/participants/:id/assessment", async (req, res) => {
  try {
    const { id } = req.params;
    const { assessment } = req.body;

    if (!assessment) {
      return res.status(400).json({ success: false, message: "Assessment payload required" });
    }

    const participant = await Participant.findById(id);
    if (!participant) {
      return res.status(404).json({ success: false, message: "Participant not found" });
    }

    const criteria = Array.isArray(assessment.criteria)
      ? assessment.criteria.map((n) => Number(n) || 0)
      : [];

    const total =
      typeof assessment.total === "number"
        ? assessment.total
        : criteria.reduce((a, b) => a + b, 0);

    participant.assessment = {
      criteria,
      total,
      notes: assessment.notes || "",
      mode: criteria.length ? "criteria" : "direct",
      evaluatedBy: "admin",
      evaluatedAt: new Date(),
    };
    participant.status = "EVALUATED";
    await participant.save();

    res.json({ success: true, participant });
  } catch (err) {
    console.error("❌ Admin assessment update failed:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

/* ─────────────────────────────────────────────
   GET /api/admin/session-chairs/:eventId
────────────────────────────────────────────── */
router.get("/session-chairs/:eventId", async (req, res) => {
  try {
    const chairs = await SessionChair.find({
      eventId: req.params.eventId,
    }).select("-passwordHash");

    res.json({ success: true, chairs });
  } catch (err) {
    console.error("❌ Fetch session chairs error:", err);
    res.status(500).json({ success: false });
  }
});

/* ─────────────────────────────────────────────
   POST /api/admin/session-chairs/:id/resend-invite
────────────────────────────────────────────── */
router.post("/session-chairs/:id/resend-invite", async (req, res) => {
  try {
    const chair = await SessionChair.findById(req.params.id);
    if (!chair) {
      return res.status(404).json({ success: false, message: "Session chair not found" });
    }

    const event = await Event.findById(chair.eventId);
    const eventTitle = event ? event.title : "Consilium Event";

    const tempPassword = generateSimplePassword(chair.name);
    chair.passwordHash = hashPassword(tempPassword);
    await chair.save();

    await sendMail({
      to: chair.email,
      subject: "Consilium — Session Chair Invitation",
      html: `
      <div style="background:#f0fdf4;padding:24px;font-family:Arial,Helvetica,sans-serif;">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:auto;background:#ffffff;border-radius:12px;box-shadow:0 4px 12px rgba(0,0,0,0.08);overflow:hidden;">
          <tr>
            <td style="background:#16a34a;padding:20px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;">Consilium</h1>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;color:#1f2937;">
              <h2 style="color:#15803d;">Hello ${chair.name},</h2>
              <p>You have been appointed as a <strong>${chair.type} Session Chair</strong>.</p>
              <table width="100%" style="margin:16px 0;">
                <tr><td><b>Event</b></td><td>${eventTitle}</td></tr>
                <tr><td><b>Track ID</b></td><td>${chair.trackId}</td></tr>
                <tr><td><b>Login Email</b></td><td>${chair.email}</td></tr>
                <tr><td><b>Temporary Password</b></td><td>
                  <span style="background:#dcfce7;padding:6px 10px;border-radius:6px;font-weight:bold;">
                    ${tempPassword}
                  </span>
                </td></tr>
              </table>
              <p>Please log in and change your password after first login.</p>
              <div style="text-align:center;margin:24px 0;">
                <a href="https://care-zeta.vercel.app"
                   style="background:#16a34a;color:#ffffff;padding:12px 24px;border-radius:8px;text-decoration:none;">
                  Login to Consilium
                </a>
              </div>
            </td>
          </tr>
          <tr>
            <td style="background:#f9fafb;padding:16px;text-align:center;font-size:12px;color:#6b7280;">
              © ${new Date().getFullYear()} Consilium
            </td>
          </tr>
        </table>
      </div>
      `,
    });

    console.log("🔁 Invitation resent to:", chair.email);
    res.json({ success: true });
  } catch (err) {
    console.error("❌ Resend invite error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

/* ─────────────────────────────────────────────
   POST /api/admin/student-coordinator
   Create (or hard-reset) student coordinator for a track
────────────────────────────────────────────── */
router.post("/student-coordinator", async (req, res) => {
  try {
    const { name, email, phone, password, eventId, trackId } = req.body;

    if (!name || !email || !phone || !eventId || !trackId) {
      return res.status(400).json({ success: false, message: "Missing required fields" });
    }

    const finalPassword =
      password && password.trim() ? password.trim() : generateSimplePassword(name);

    // Hard reset: one coordinator per track
    await StudentCoordinator.deleteOne({
      eventId: String(eventId),
      trackId: String(trackId),
    });

    const coordinator = await StudentCoordinator.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      phone,
      passwordHash: hashPassword(finalPassword),
      eventId: String(eventId),
      trackId: String(trackId),
    });

    res.json({
      success: true,
      coordinator: {
        _id: coordinator._id,
        name: coordinator.name,
        email: coordinator.email,
        phone: coordinator.phone,
        trackId: coordinator.trackId,
      },
    });
  } catch (err) {
    console.error("❌ CREATE STUDENT COORDINATOR ERROR:", err.message);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

/* ─────────────────────────────────────────────
   PUT /api/admin/student-coordinator
────────────────────────────────────────────── */
router.put("/student-coordinator", async (req, res) => {
  const { id, name, email, phone, password } = req.body;

  if (!id) return res.status(400).json({ success: false });

  const update = { name, email: email.toLowerCase().trim(), phone };
  if (password && password.trim()) {
    update.passwordHash = hashPassword(password);
  }

  await StudentCoordinator.findByIdAndUpdate(id, { $set: update });
  res.json({ success: true });
});

/* ─────────────────────────────────────────────
   GET /api/admin/student-coordinator
   Fetch coordinator for a specific event + track
────────────────────────────────────────────── */
router.get("/student-coordinator", async (req, res) => {
  try {
    const { eventId, trackId } = req.query;
    if (!eventId || !trackId) {
      return res.status(400).json({ success: false, message: "Missing eventId or trackId" });
    }

    const coordinator = await StudentCoordinator.findOne({
      eventId: String(eventId),
      trackId: String(trackId),
    }).select("_id name email phone trackId");

    return res.json({ success: true, coordinator: coordinator || null });
  } catch (err) {
    console.error("❌ Fetch student coordinator error:", err);
    return res.status(500).json({ success: false });
  }
});

/* ─────────────────────────────────────────────
   DELETE /api/admin/student-coordinator
────────────────────────────────────────────── */
router.delete("/student-coordinator", async (req, res) => {
  try {
    const { eventId, trackId } = req.body;
    if (!eventId || !trackId) return res.status(400).json({ success: false });

    await StudentCoordinator.deleteOne({
      eventId: String(eventId),
      trackId: String(trackId),
    });
    res.json({ success: true });
  } catch (err) {
    console.error("❌ Delete student coordinator error:", err);
    res.status(500).json({ success: false });
  }
});

export default router;
