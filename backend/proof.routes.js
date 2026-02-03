import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import dotenv from "dotenv";
import multer from "multer";
import cloudinary from "cloudinary";
const router = express.Router();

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
  try {
    const proof = await Proof.findOne({
      participantId: req.params.participantId,
    });

    if (!proof) {
      return res.json({
        success: false,
        exists: false,
      });
    }

    try {
  const publicId = `CARE/${proof.eventId}/${proof.trackId}/${proof.paperId}`;

  await cloudinary.v2.api.resource(publicId);

  return res.json({
    success: true,
    exists: true,
    url: proof.url,
  });
} catch {
  // Cloudinary asset missing → cleanup DB
  await Proof.deleteOne({ participantId: proof.participantId });

  return res.json({
    success: false,
    exists: false,
    reason: "Proof file was deleted from storage",
  });
}

  } catch (err) {
    console.error("❌ Get proof error:", err);
    return res.status(500).json({ message: "Failed to fetch proof" });
  }
});

app.delete("/api/proof/:participantId", async (req, res) => {
  try {
    const proof = await Proof.findOneAndDelete({
      participantId: req.params.participantId,
    });

    if (!proof) {
      return res.json({ success: true });
    }

    // OPTIONAL but recommended:
    // delete from Cloudinary as well
    const publicId = `CARE/${proof.eventId}/${proof.trackId}/${proof.paperId}`;
    await cloudinary.v2.uploader.destroy(publicId);

    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Delete failed" });
  }
});

/* ================== SERVER ================== */
const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
  console.log(`🚀 Proof service running on ${PORT}`);
});
export default router;
