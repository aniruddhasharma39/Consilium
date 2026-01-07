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
   email: {
  type: String,
  lowercase: true,
  trim: true,
},
 // ❗ remove global unique
    phone: String,
    type: String,
    passwordHash: String,
    trackId: String,
    eventId: String,
  },
  { timestamps: true }
);

const StudentCoordinatorSchema = new mongoose.Schema(
  {
    name: String,
   email: {
  type: String,
  lowercase: true,
  trim: true,
},

    phone: String,
    passwordHash: String,
    trackId: String,
    eventId: String,
  },
  { timestamps: true }
);

StudentCoordinatorSchema.index(
  { email: 1, trackId: 1, eventId: 1 },
  { unique: true }
);

const StudentCoordinator = mongoose.model(
  "StudentCoordinator",
  StudentCoordinatorSchema
);


// prevent duplicate chair per event
SessionChairSchema.index(
  { email: 1, trackId: 1, eventId: 1 },
  { unique: true }
);

const TrackSchema = new mongoose.Schema(
  {
    id: String,        // display ID (002)
    title: String,
    description: String,
  },
  { _id: true }        // 🔥 FORCE MongoDB _id
);

const EventSchema = new mongoose.Schema(
  {
    title: String,
    description: String,
    date: String,
    tracks: Array,
    sessionChairs: Array,
    participants: Object,
    studentCoordinators: Array,
  },
  { timestamps: true }
);

const ParticipantSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
      index: true,
    },
    trackId: {
      type: String,
      required: true,
      index: true,
    },

    // ownership
    createdBy: {
      type: String, // student coordinator email
      required: true,
      index: true,
    },

    // presenter details
    paperId: { type: String, required: true },
    paperTitle: { type: String, required: true },
    presenterName: { type: String, required: true },
    email: { type: String, required: true },
    phone: String,
    institute: String,
    branch: String,
    mode: String,
    submissionLink: String,

    coAuthors: [
      {
        name: String,
        email: String,
      },
    ],

    // workflow
    status: {
      type: String,
      enum: ["DRAFT", "SUBMITTED", "EVALUATED"],
      default: "DRAFT",
      index: true,
    },

    assessment: {
      total: Number,
      remarks: String,
    },
  },
  { timestamps: true }
);

// enforce integrity
ParticipantSchema.index(
  { eventId: 1, trackId: 1, paperId: 1 },
  { unique: true }
);

const Participant = mongoose.model("Participant", ParticipantSchema);

const SessionChair = mongoose.model("SessionChair", SessionChairSchema);
const Event = mongoose.model("Event", EventSchema);
const otpStore = new Map(); // email -> { otp, expiresAt }


/* ------------------------------- Utilities ------------------------------- */
const hashPassword = (password) =>
  crypto.createHash("sha256").update(password).digest("hex");
const generateOTP = () =>
  Math.floor(1000 + Math.random() * 9000).toString();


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
      if (!chair.password) {
  console.warn(
    "⚠️ Session chair missing password, skipping:",
    chair.email
  );
  continue;
}

await SessionChair.create({
  name: chair.name,
  email: chair.email.trim().toLowerCase(),
  phone: chair.phone,
  type: chair.type,
  passwordHash: hashPassword(chair.password),
  trackId: chair.trackId,
  eventId: event._id.toString(),
});


    }


  StudentCoordinatorSchema.index(
    { email: 1, eventId: 1 },
    { unique: true }
  );


  for (const sc of eventData.studentCoordinators || []) {
  const exists = await StudentCoordinator.findOne({
    email: sc.email,
    eventId: event._id.toString(),
  });

  if (!exists) {
    if (!sc.password) {
  console.warn(
    "⚠️ Student coordinator missing password, skipping:",
    sc.email
  );
  continue; // 🔥 skip only this user, not whole event
}

await StudentCoordinator.create({
  name: sc.name,
  email: sc.email.trim().toLowerCase(),
  phone: sc.phone,
  passwordHash: hashPassword(sc.password),
  trackId: sc.trackId,
  eventId: event._id.toString(),
});

  }

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.MAIL_USER,
      pass: process.env.MAIL_PASS,
    },
  });

  await transporter.sendMail({
    from: `"CARE System" <${process.env.MAIL_USER}>`,
    to: sc.email,
    subject: "CARE Student Coordinator Access",
    html: `
      <p>Hello ${sc.name},</p>
      <p>You have been assigned as <b>Student Coordinator</b>.</p>
      <p><b>Password:</b> ${sc.password}</p>
      <p>Please login to CARE.</p>
    `,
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
    const email = req.body.email.toLowerCase();
const password = req.body.password;


    /* ---------------- ADMIN ---------------- */
    if (
      email === process.env.ADMIN_EMAIL &&
      password === process.env.ADMIN_PASS
    ) {
      return res.json({ success: true, role: "admin" });
    }

    const hashed = hashPassword(password || "");

    /* ---------------- STUDENT COORDINATOR ---------------- */
    const student = await StudentCoordinator.findOne({ email }).lean();
    if (student && student.passwordHash === hashed) {
      return res.json({
        success: true,
        role: "studentCoordinator",
        student: {
          email: student.email,
          eventId: student.eventId,
          trackId: student.trackId,
        },
      });
    }

    /* ---------------- SESSION CHAIR ---------------- */
    const chair = await SessionChair.findOne({ email }).lean();
    if (chair && chair.passwordHash === hashed) {
      return res.json({
        success: true,
        role: "sessionChair",
        chair: {
          email: chair.email,
          type: chair.type,
          trackId: chair.trackId,
          eventId: chair.eventId,
        },
      });
    }

    /* ---------------- INVALID ---------------- */
    return res.status(401).json({
      success: false,
      message: "Invalid email or password",
    });
  } catch (err) {
    console.error("LOGIN ERROR:", err);
    return res.status(500).json({ success: false });
  }
});

app.post("/api/auth/send-otp", async (req, res) => {
  const email = req.body.email.toLowerCase();


  if (email === "admin@csit.in") {
    return res.json({
      success: false,
      message: "Contact admin to reset password.",
    });
  }
  const chair = await SessionChair.findOne({ email }).lean();
  const student = await StudentCoordinator.findOne({ email }).lean();


  if (!chair && !student) {
  console.log("OTP failed for email:", email);
  return res.status(404).json({
    success: false,
    message: "Email not registered",
  });
}



 

  const otp = generateOTP();
  const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes

  otpStore.set(email, { otp, expiresAt });

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.MAIL_USER,
      pass: process.env.MAIL_PASS,
    },
  });

  await transporter.sendMail({
    from: `"CARE Support" <${process.env.MAIL_USER}>`,
    to: email,
    subject: "CARE Login OTP",
    html: `
      <p>Hello,</p>
      <p>Your <b>CARE login OTP</b> is:</p>
      <h2 style="letter-spacing:4px">${otp}</h2>
      <p>This OTP is valid for <b>5 minutes</b>.</p>
      <p>If you did not request this, please ignore this email.</p>
      <br/>
      <p>— CARE Support Team</p>
    `,
  });

  res.json({ success: true, message: "OTP sent to email" });
});
app.post("/api/auth/verify-otp", async (req, res) => {
  const { email, otp } = req.body;

  const record = otpStore.get(email);
  if (!record) {
    return res.status(400).json({ success: false, message: "OTP expired" });
  }

  if (Date.now() > record.expiresAt) {
    otpStore.delete(email);
    return res.status(400).json({ success: false, message: "OTP expired" });
  }

  if (record.otp !== otp) {
    return res.status(401).json({ success: false, message: "Invalid OTP" });
  }

  otpStore.delete(email);

  // ADMIN CHECK
  if (email === "admin@csit.in") {
    return res.json({ success: true, role: "admin" });
  }

  const student = await StudentCoordinator.findOne({ email });
  if (student) {
    return res.json({
      success: true,
      role: "studentCoordinator",
    });
  }


  const chair = await SessionChair.findOne({ email });
  if (!chair) {
    return res.status(404).json({ success: false });
  }

  res.json({
    success: true,
    role: "sessionChair",
    chair: {
      email: chair.email,
      eventId: chair.eventId,
    },
  });
});

 app.post("/api/session/submit", async (req, res) => {
  const { eventId, trackId, chairEmail } = req.body;

  if (!eventId || !trackId || !chairEmail) {
    return res.status(400).json({
      success: false,
      message: "Missing eventId, trackId or chairEmail",
    });
  }

  try {
    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    // ✅ CORRECT: tracks is an ARRAY, use _id
    const track = event.tracks.find(
      (t) => String(t._id) === String(trackId)
    );

    if (!track) {
      return res.status(404).json({
        success: false,
        message: "Track not found",
      });
    }

    // 🔒 LOCK SUBMISSION
    track.submitted = true;
    track.submittedAt = new Date();
    track.submittedBy = chairEmail;

    await event.save();

    return res.json({ success: true });
  } catch (err) {
    console.error("FINAL SUBMIT ERROR:", err);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
});


/* 3️⃣ Admin: Update Event (SAFE MERGE – NO DATA LOSS) */
app.put("/api/admin/events/:id", async (req, res) => {
  try {
    const incoming = req.body;
    const eventId = req.params.id;

    const oldEvent = await Event.findById(eventId);
    if (!oldEvent) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    /* ===================== SESSION CHAIR SYNC ===================== */

    const incomingChairs = incoming.sessionChairs || [];

    const normalizedChairs = incomingChairs.map(c => ({
      ...c,
      email: c.email.toLowerCase().trim(),
    }));

    const dbChairs = await SessionChair.find({ eventId });

    const dbChairMap = new Map(
      dbChairs.map(c => [`${c.email}-${c.trackId}`, c])
    );

    const incomingChairKeys = new Set(
      normalizedChairs.map(c => `${c.email}-${c.trackId}`)
    );

    // UPSERT CHAIRS
    for (const c of normalizedChairs) {
      const key = `${c.email}-${c.trackId}`;

      if (!dbChairMap.has(key)) {
        await SessionChair.create({
          name: c.name,
          email: c.email,
          phone: c.phone,
          type: c.type,
          passwordHash: hashPassword(c.password),
          trackId: c.trackId,
          eventId,
        });
      } else {
        await SessionChair.updateOne(
          { email: c.email, trackId: c.trackId, eventId },
          {
            $set: {
              name: c.name,
              phone: c.phone,
              type: c.type,
            },
          }
        );
      }
    }

    // DELETE REMOVED CHAIRS
    for (const db of dbChairs) {
      const key = `${db.email}-${db.trackId}`;
      if (!incomingChairKeys.has(key)) {
        await SessionChair.deleteOne({ _id: db._id });
      }
    }

    /* ===================== STUDENT COORDINATOR SYNC ===================== */

    const incomingStudents = incoming.studentCoordinators || [];

    const normalizedStudents = incomingStudents.map(s => ({
      ...s,
      email: s.email.toLowerCase().trim(),
    }));

    const dbStudents = await StudentCoordinator.find({ eventId });

    const dbStudentMap = new Map(
      dbStudents.map(s => [`${s.email}-${s.trackId}`, s])
    );

    const incomingStudentKeys = new Set(
      normalizedStudents.map(s => `${s.email}-${s.trackId}`)
    );

    // UPSERT STUDENTS
    for (const s of normalizedStudents) {
      const key = `${s.email}-${s.trackId}`;

      if (!dbStudentMap.has(key)) {
        await StudentCoordinator.create({
          name: s.name,
          email: s.email,
          phone: s.phone,
          passwordHash: hashPassword(s.password),
          trackId: s.trackId,
          eventId,
        });
      } else {
        await StudentCoordinator.updateOne(
          { email: s.email, trackId: s.trackId, eventId },
          {
            $set: {
              name: s.name,
              phone: s.phone,
            },
          }
        );
      }
    }

    // DELETE REMOVED STUDENTS
    for (const db of dbStudents) {
      const key = `${db.email}-${db.trackId}`;
      if (!incomingStudentKeys.has(key)) {
        await StudentCoordinator.deleteOne({ _id: db._id });
      }
    }

    /* ===================== EVENT UPDATE ===================== */

    const updatedEvent = await Event.findByIdAndUpdate(
      eventId,
      { $set: incoming },
      { new: true }
    );

    res.json({
      success: true,
      event: updatedEvent,
    });

  } catch (error) {
    console.error("❌ Update event error:", error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
});


/*  STUDENT SAVE PARTICIPANTS  */
app.post("/api/student/participants", async (req, res) => {
  try {
    const {
      eventId,
      trackId,
      submittedBy,
      ...participantData
    } = req.body;

    if (!eventId || !trackId || !submittedBy) {
      return res.status(400).json({
        success: false,
        message: "Missing eventId, trackId, or submittedBy",
      });
    }

    const participant = await Participant.create({
      ...participantData,
      paperId: participantData.paperId.trim(), // ✅ FIX
      eventId: new mongoose.Types.ObjectId(eventId),
      trackId,
      createdBy: submittedBy,
    });


    console.log("✅ PARTICIPANT SAVED:", participant._id);

    res.json({ success: true, participant });
  } catch (err) {
    console.error("❌ PARTICIPANT INSERT ERROR:", err.message);
    res.status(400).json({
      success: false,
      message: err.message,
    });
  }
});

app.put("/api/student/participants/:id", async (req, res) => {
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
      return res.status(404).json({
        success: false,
        message: "Participant not found",
      });
    }

    res.json({
      success: true,
      participant: updated,
    });
  } catch (err) {
    console.error("❌ STUDENT UPDATE ERROR:", err);
    res.status(500).json({
      success: false,
      message: "Failed to update participant",
    });
  }
});



app.put("/api/session/participants/:id/assessment", async (req, res) => {
  try {
    const { assessment } = req.body;

    const updated = await Participant.findByIdAndUpdate(
      req.params.id,
      { assessment },               // ✅ update ONLY assessment
      { new: true, runValidators: false }
    );

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: "Participant not found",
      });
    }

    res.json({
      success: true,
      message: "Participant updated successfully",
      participant: updated,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: "Server error while updating assessment",
    });
  }
});



app.delete("/api/student/participants/:id", async (req, res) => {
  try {
    await Participant.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});




//* 4️⃣ Session Chair Dashboard */
app.get("/api/session/:email", async (req, res) => {
  try {
    const chair = await SessionChair.findOne({
      email: req.params.email.toLowerCase(),
    });

    if (!chair) {
      return res.status(404).json({
        success: false,
        message: "Session chair not found",
      });
    }

    const event = await Event.findById(chair.eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    // ✅ TRACK FROM EVENT
    const track = event.tracks.find(
      (t) => String(t.id) === String(chair.trackId)
    );

    if (!track) {
      return res.status(404).json({
        success: false,
        message: "Track not found",
      });
    }

    // ✅ PARTICIPANTS FROM PARTICIPANT COLLECTION
    const participants = await Participant.find({
      eventId: chair.eventId,
      trackId: chair.trackId,
    }).sort({ createdAt: 1 });

    res.json({
      success: true,
      chair,
      track,
      participants,
    });
  } catch (err) {
    console.error("❌ Session fetch error:", err);
    res.status(500).json({ success: false });
  }
});



app.get("/api/student/participants", async (req, res) => {
  const { eventId, trackId } = req.query;

if (!eventId || !trackId) {
  return res.status(400).json({
    success: false,
    message: "Missing eventId or trackId",
  });
}
const participants = await Participant.find({
  eventId: new mongoose.Types.ObjectId(eventId),
  trackId: trackId
}).sort({ createdAt: 1 });

  res.json({ success: true, participants });
});


/*  STUDENT COORDINATOR DASHBOARD FETCH  */
app.get("/api/student/session/:email", async (req, res) => {
  try {
    const student = await StudentCoordinator.findOne({
      email: req.params.email,
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student coordinator not found",
      });
    }

    const event = await Event.findById(student.eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    const track = event.tracks.find(
  (t) => String(t.id) === String(student.trackId)
);

if (!track) {
  console.error("❌ TRACK NOT FOUND", {
    studentTrackId: student.trackId,
    availableTracks: event.tracks.map(t => ({
      id: t.id,
      _id: t._id.toString(),
      title: t.title,
    })),
  });

  return res.status(404).json({
    success: false,
    message: "Assigned track not found",
  });
}


    if (!track) {
      return res.status(404).json({
        success: false,
        message: "Assigned track not found",
      });
    }

    const participants = await Participant.find({
      eventId: student.eventId,
      trackId: student.trackId,   // ✅ STRING "002"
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
        _id: event._id,          // ✅ MongoDB ID
        title: event.title,
        date: event.date,
      },
      track: {
        _id: track._id,          // ✅ MongoDB ID
        id: track.id,            // display ID (T1, etc.)
        title: track.title,
        description: track.description,
      },
      sessionChairs,
      participants,
    });


  } catch (err) {
    console.error("❌ Student session fetch error:", err);
    res.status(500).json({ success: false });
  }
});

// ✅ Session Chair: Fetch participants for assessment
app.get("/api/session/participants", async (req, res) => {
  try {
    const { eventId, trackId } = req.query;

    if (!eventId || !trackId) {
      return res.status(400).json({
        success: false,
        message: "Missing eventId or trackId",
      });
    }

    const participants = await Participant.find({
      eventId: new mongoose.Types.ObjectId(eventId),
      trackId,
    }).sort({ createdAt: 1 });

    res.json({
      success: true,
      participants,
    });
  } catch (err) {
    console.error("❌ Session participant fetch error:", err);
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



app.get("/api/admin/participants/:eventId", async (req, res) => {
  const participants = await Participant.find({
    eventId: req.params.eventId,
  });

  res.json({ success: true, participants });
});
// ✅ Admin: Fetch Session Chairs (SOURCE OF TRUTH)
app.get("/api/admin/session-chairs/:eventId", async (req, res) => {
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


/* ------------------------------- Server Start --------------------------- */
const PORT = process.env.PORT || 5000;
app.listen(PORT, () =>
  console.log(`🌿 CARE backend running on http://localhost:${PORT}`)
);

