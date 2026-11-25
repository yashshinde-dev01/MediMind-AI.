const mongoose = require("mongoose");

const doseLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    reminder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Reminder",
      required: true,
    },

    prescription: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Prescription",
      required: true,
    },

    medicineId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },

    scheduledAt: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "taken", "skipped", "missed"],
      default: "pending",
    },

    takenAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

doseLogSchema.index(
  { reminder: 1, scheduledAt: 1 },
  { unique: true }
);

const DoseLog = mongoose.model("DoseLog", doseLogSchema);

module.exports = DoseLog;
