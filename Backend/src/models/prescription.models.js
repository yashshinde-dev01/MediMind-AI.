const mongoose = require("mongoose");

const medicineSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    dosage: {
      type: String,
      default: "",
    },

    frequency: {
      type: String,
      default: "",
    },

    duration: {
      type: String,
      default: "",
    },

    instructions: {
      type: String,
      default: "",
    },

    isConfirmed: {
      type: Boolean,
      default: false,
    },

    isTaken: {
      type: Boolean,
      default: false,
    },

    takenAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

const prescriptionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    imageUrl: {
      type: String,
      required: true,
      trim: true,
    },

    imageKitFileId: {
      type: String,
      required: true,
      unique: true,
    },
    fileType: {
      type: String,
      enum: ["image/jpeg", "image/png", "application/pdf"],
      required: true,
    },

    fileSize: {
      type: Number,
      required: true,
      min: 1,
    },

    status: {
      type: String,
      enum: ["uploaded", "processing", "processed", "failed"],
      default: "uploaded",
    },
    extractedText: {
      type: String,
      default: "",
    },
    aiExplanation: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    medicines: {
      type: [medicineSchema],
      default: [],
    },

    analyzedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
);

const Prescription = mongoose.model("Prescription", prescriptionSchema);

module.exports = Prescription;
