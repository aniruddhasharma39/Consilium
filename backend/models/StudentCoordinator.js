import mongoose from "mongoose";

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

export const StudentCoordinator = mongoose.model(
  "StudentCoordinator",
  StudentCoordinatorSchema
);
