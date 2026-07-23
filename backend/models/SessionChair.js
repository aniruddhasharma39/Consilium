import mongoose from "mongoose";

const SessionChairSchema = new mongoose.Schema(
  {
    name: String,
    email: {
      type: String,
      lowercase: true,
      trim: true,
    },
    phone: String,
    type: String,
    passwordHash: String,
    trackId: String,
    eventId: String,
  },
  { timestamps: true }
);

// prevent duplicate chair per event+track
SessionChairSchema.index(
  { email: 1, trackId: 1, eventId: 1 },
  { unique: true }
);

export const SessionChair = mongoose.model("SessionChair", SessionChairSchema);
