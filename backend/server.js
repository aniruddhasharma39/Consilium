// server.js
import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
import crypto from "crypto";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json({ limit: "25mb" }));

/* --------------------------- MongoDB Atlas Connection --------------------------- */
mongoose
  .connect(process.env.MONGO_URI, {
    serverSelectionTimeoutMS: 10000,
  })
  .then(() => console.log("✅ MongoDB Atlas Connected"))
  .catch((err) => {
    console.error("❌ MongoDB Connection Error:", err.message);
    process.exit(1);
  });

/* ------------------------------- Schemas -------------------------------- */
const SessionChairSchema = new mongoose.Schema(
  {
    name: String,
    email: String, // ❗ remove global unique
    phone: String,
    type: String,
    passwordHash: String,
    trackId: String,
    eventId: String,
  },
  { timestamps: true }
);

// prevent duplicate chair per event
SessionChairSchema.index({ email: 1, eventId: 1 }, { unique: true });

const EventSchema = new mongoose.Schema(
  {
    title: String,
    description: String,
    date: String,
    tracks: Array,
    sessionChairs: Array,
    participants: Object,
  },
  { timestamps: true }
);

const SessionChair = mongoose.model("SessionChair", SessionChairSchema);
const Event = mongoose.model("Event", EventSchema);

/* ------------------------------- Utilities ------------------------------- */
const hashPassword = (password) =>
  crypto.createHash("sha256").update(password).digest("hex");

/* ------------------------------- Routes -------------------------------- */

/* 1️⃣ Admin: Create Event */
app.post("/api/admin/events", async (req, res) => {
  try {
    const eventData = req.body;

    const event = await Event.create(eventData);

    for (const chair of eventData.sessionChairs || []) {
      const exists = await SessionChair.findOne({
        email: chair.email,
        eventId: event._id.toString(),
      });

      if (exists) continue;

      await SessionChair.create({
        name: chair.name,
        email: chair.email,
        phone: chair.phone,
        type: chair.type,
        passwordHash: hashPassword(chair.password),
        trackId: chair.trackId,
        eventId: event._id.toString(),
      });
    }

    res.status(201).json({
      success: true,
      event,
    });
  } catch (error) {
    console.error("❌ Create event error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

/* 2️⃣ Login (Admin + Session Chair) */
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // Admin login
    if (
      email === process.env.ADMIN_EMAIL &&
      password === process.env.ADMIN_PASS
    ) {
      return res.json({ success: true, role: "admin" });
    }

    const chair = await SessionChair.findOne({ email });
    if (!chair) {
      return res.status(404).json({ success: false, message: "Session Chair not found" });
    }

    if (chair.passwordHash !== hashPassword(password || "")) {
      return res.status(401).json({ success: false, message: "Invalid password" });
    }

    res.json({
      success: true,
      role: "sessionChair",
      chair: {
        name: chair.name,
        email: chair.email,
        type: chair.type,
        trackId: chair.trackId,
        eventId: chair.eventId,
      },
    });
  } catch (err) {
    console.error("❌ Login error:", err);
    res.status(500).json({ success: false });
  }
});

/* 3️⃣ Admin: Update Event (SAFE MERGE – NO DATA LOSS) */
app.put("/api/admin/events/:id", async (req, res) => {
  try {
    const updated = await Event.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },   // ✅ prevents document overwrite
      { new: true }
    );

    if (!updated) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    res.json({ success: true, event: updated });
  } catch (error) {
    console.error("❌ Update event error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

/* 4️⃣ Session Chair Dashboard */
app.get("/api/session/:email", async (req, res) => {
  try {
    const chair = await SessionChair.findOne({ email: req.params.email });
    if (!chair) {
      return res.status(404).json({ success: false, message: "Session chair not found" });
    }

    const event = await Event.findById(chair.eventId);
    if (!event) {
      return res.status(404).json({ success: false, message: "Event not found" });
    }

    const participants = event.participants?.[chair.trackId] || [];
    const track = event.tracks.find(t => t.id === chair.trackId) || null;

    res.json({ success: true, chair, track, participants });
  } catch (error) {
    console.error("❌ Session fetch error:", error);
    res.status(500).json({ success: false });
  }
});

/* 5️⃣ Admin: Fetch All Events (USED BY DASHBOARD) */
app.get("/api/admin/events", async (_req, res) => {
  try {
    const events = await Event.find().sort({ createdAt: -1 }).lean();

    console.log("📦 Admin fetch events:", events.length);

    res.json({
      success: true,
      events,
    });
  } catch (err) {
    console.error("❌ Admin fetch events error:", err);
    res.status(500).json({
      success: false,
      events: [],
    });
  }
});

/* ------------------------------- Server Start --------------------------- */
const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`🌿 CARE backend running on http://localhost:${PORT}`)
);

