import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import multer from "multer";
import cloudinary from "cloudinary";

dotenv.config();

/* ================== APP ================== */
const app = express();
app.use(cors());
app.use(express.json());

/* ================== DB ================== */
mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("✅ Proof DB connected"))
  .catch((err) => console.error("❌ DB error", err));

/* ================== SCHEMA ================== */
const ProofSchema = new mongoose.Schema(
  {
    participantId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      unique: true,
      index: true,
    },
    paperId: {
      type: String,
      required: true,
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    trackId: {
      type: String,
      required: true,
    },
    uploadedBy: {
      type: String,
      required: true,
    },
    url: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

const Proof = mongoose.model("Proof", ProofSchema);

/* ================== CLOUDINARY ================== */
cloudinary.v2.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

/* ================== MULTER ================== */
const upload = multer({ storage: multer.memoryStorage() });

/* ================== ROUTES ================== */

/**
 * Upload / Replace proof
 */
app.post(
  "/api/proof/upload",
  upload.single("proofImage"),
  async (req, res) => {
    try {
      const {
        participantId,
        paperId,
        eventId,
        trackId,
        uploadedBy,
      } = req.body;

      if (!req.file) {
        return res.status(400).json({ message: "No image provided" });
      }

      const base64 = `data:${req.file.mimetype};base64,${req.file.buffer.toString(
        "base64"
      )}`;

      const result = await cloudinary.v2.uploader.upload(base64, {
        folder: `CARE/${eventId}/${trackId}`,
        public_id: paperId,
        overwrite: true,
        unique_filename: false,
        use_filename: false,
      });

      const proof = await Proof.findOneAndUpdate(
        { participantId },
        {
          participantId,
          paperId,
          eventId,
          trackId,
          uploadedBy,
          url: result.secure_url,
        },
        { upsert: true, new: true }
      );

      res.json({
        success: true,
        url: proof.url,
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Upload failed" });
    }
  }
);

/**
 * Get proof status
 */
app.get("/api/proof/:participantId", async (req, res) => {
  const proof = await Proof.findOne({
    participantId: req.params.participantId,
  });

  if (!proof) return res.status(404).json({});

  res.json({
    success: true,
    url: proof.url,
  });
});

/* ================== SERVER ================== */
const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`🚀 Proof service running on http://localhost:${PORT}`);
});
