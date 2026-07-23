import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";

import authRoutes from "./routes/auth.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import sessionRoutes from "./routes/session.routes.js";
import studentRoutes from "./routes/student.routes.js";
import eventRoutes from "./routes/event.routes.js";
import proofRoutes from "./proof.routes.js"; // keeps existing file untouched

dotenv.config();

const app = express();
app.use(
  cors({
    origin: "*",
    methods: "GET,HEAD,PUT,PATCH,POST,DELETE",
    credentials: true,
  })
);
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

/* ─────────────────────────────────────────────
   DATABASE CONNECTION
────────────────────────────────────────────── */
const connectDB = async () => {
  try {
    const mongoUri = process.env.MONGO_URI || "mongodb://localhost:27017/consilium";
    await mongoose.connect(mongoUri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    });
    console.log("✅ MongoDB Connected");
  } catch (err) {
    console.error("❌ MongoDB Connection Error:", err);
    process.exit(1);
  }
};
connectDB();

/* ─────────────────────────────────────────────
   ROUTES
────────────────────────────────────────────── */
// Health check
app.get("/", (req, res) => res.send("Consilium Backend API Running"));

// Mount routes
app.use("/api", authRoutes); // /api/login, /api/auth/*
app.use("/api/admin", adminRoutes); // /api/admin/*
app.use("/api/session", sessionRoutes); // /api/session/*
app.use("/api/student", studentRoutes); // /api/student/*
app.use("/api", eventRoutes); // event routes mapped directly to /api
app.use("/api/proofs", proofRoutes); // proofs

/* ─────────────────────────────────────────────
   START SERVER
────────────────────────────────────────────── */
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Consilium Server running on port ${PORT}`);
});
