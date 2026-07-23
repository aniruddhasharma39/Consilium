import mongoose from "mongoose";

const TrackSchema = new mongoose.Schema(
  {
    id: String,
    title: String,
    description: String,

    assessmentLocked: {
      type: Boolean,
      default: true,
    },

    meetingLink: {
      type: String,
      default: "",
      trim: true,
    },
  },
  { _id: true }
);

const EventSchema = new mongoose.Schema(
  {
    title: String,
    description: String,
    date: String,
    tracks: [TrackSchema],
    sessionChairs: Array,
    participants: Object,
  },
  { timestamps: true }
);

export const Event = mongoose.model("Event", EventSchema);
