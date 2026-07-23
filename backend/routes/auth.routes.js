import express from "express";
import { SessionChair } from "../models/SessionChair.js";
import { StudentCoordinator } from "../models/StudentCoordinator.js";
import { hashPassword, generateOTP } from "../utils/auth.js";
import { sendMail } from "../mailer.js";

const router = express.Router();

// In-memory OTP store: email -> { otp, expiresAt }
export const otpStore = new Map();

/* ─────────────────────────────────────────────
   POST /api/login
   Authenticates admin, session chair, or student coordinator
────────────────────────────────────────────── */
router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Admin check
    if (
      normalizedEmail === process.env.ADMIN_EMAIL?.toLowerCase() &&
      password === process.env.ADMIN_PASS
    ) {
      return res.json({
        success: true,
        role: "admin",
        email: normalizedEmail,
      });
    }

    const hashed = hashPassword(password);

    const student = await StudentCoordinator.findOne({ email: normalizedEmail });
    if (student && student.passwordHash === hashed) {
      return res.json({
        success: true,
        role: "studentCoordinator",
        email: normalizedEmail,
      });
    }

    const chair = await SessionChair.findOne({ email: normalizedEmail });
    if (chair && chair.passwordHash === hashed) {
      return res.json({
        success: true,
        role: "sessionChair",
        email: normalizedEmail,
      });
    }

    return res.status(401).json({
      success: false,
      message: "Invalid email or password",
    });
  } catch (err) {
    console.error("LOGIN ERROR:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});

/* ─────────────────────────────────────────────
   POST /api/auth/send-otp
────────────────────────────────────────────── */
router.post("/auth/send-otp", async (req, res) => {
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

  try {
    await sendMail({
      to: email,
      subject: "Consilium — Login OTP",
      html: `
        <p>Hello,</p>
        <p>Your <b>Consilium login OTP</b> is:</p>
        <h2 style="letter-spacing:4px">${otp}</h2>
        <p>This OTP is valid for <b>5 minutes</b>.</p>
      `,
    });

    res.json({ success: true, message: "OTP sent to email" });
  } catch (mailErr) {
    console.error("❌ OTP MAIL ERROR:", mailErr.message);
    res.status(500).json({
      success: false,
      message: "Failed to send OTP email",
    });
  }
});

/* ─────────────────────────────────────────────
   POST /api/auth/verify-otp
────────────────────────────────────────────── */
router.post("/auth/verify-otp", async (req, res) => {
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

  if (email === "admin@csit.in") {
    return res.json({ success: true, role: "admin" });
  }

  const student = await StudentCoordinator.findOne({ email });
  if (student) {
    return res.json({ success: true, role: "studentCoordinator" });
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

export default router;
