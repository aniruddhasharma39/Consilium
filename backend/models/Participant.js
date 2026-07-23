import mongoose from "mongoose";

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
      criteria: {
        type: [Number],
        default: [],
      },
      total: {
        type: Number,
        index: true,
      },
      notes: String,
      mode: {
        type: String,
        enum: ["criteria", "direct"],
      },
      evaluatedBy: String,
      evaluatedAt: Date,
    },
  },
  { timestamps: true }
);

// enforce integrity
ParticipantSchema.index(
  { eventId: 1, trackId: 1, paperId: 1 },
  { unique: true }
);

export const Participant = mongoose.model("Participant", ParticipantSchema);
