const mongoose = require("mongoose");

const reminderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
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

    reminderTimes: {
      type: [String],
      required: true,
      validate: {
        validator: function (times) {
          return (
            times.length > 0 &&
            times.every(time =>
              /^([01]\d|2[0-3]):[0-5]\d$/.test(time)
            )
          );
        },
        message: "Invalid reminder time. Use HH:mm format",
      },
    },

    timezone: {
      type: String,
      required: true,
      default: "Asia/Kolkata",
    },

    startDate: {
      type: Date,
      required: true,
    },

    endDate: {
      type: Date,
      default: null,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

reminderSchema.index(
  { prescription: 1, medicineId: 1 },
  { unique: true }
);

const Reminder = mongoose.model("Reminder", reminderSchema);

module.exports = Reminder;
