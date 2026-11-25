
const Reminder = require("../models/reminder.models");
const Prescription = require("../models/prescription.models");

const createReminder = async (req, res) => {
  try {
    const {
      prescriptionId,
      medicineId,
      reminderTimes,
      timezone,
      startDate,
      endDate,
    } = req.body;

    // 1. Validate required fields
    if (
      !prescriptionId ||
      !medicineId ||
      !reminderTimes ||
      !startDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required fields",
      });
    }

    // 2. Find prescription belonging to logged-in user
    const prescription = await Prescription.findOne({
      _id: prescriptionId,
      user: req.user._id,
    });

    if (!prescription) {
      return res.status(404).json({
        success: false,
        message: "Prescription not found",
      });
    }

    // 3. Find medicine inside prescription
    const medicine = prescription.medicines.id(medicineId);

    if (!medicine) {
      return res.status(404).json({
        success: false,
        message: "Medicine not found in this prescription",
      });
    }

    // 4. Check whether medicine is confirmed
    if (!medicine.isConfirmed) {
      return res.status(400).json({
        success: false,
        message: "Please confirm the medicine first",
      });
    }

    // 5. Validate reminder times
    if (
      !Array.isArray(reminderTimes) ||
      reminderTimes.length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: "At least one reminder time is required",
      });
    }

    const validTime = /^([01]\d|2[0-3]):[0-5]\d$/;

    const hasInvalidTime = reminderTimes.some(
      (time) =>
        typeof time !== "string" || !validTime.test(time)
    );

    if (hasInvalidTime) {
      return res.status(400).json({
        success: false,
        message: "Invalid time format. Use HH:mm",
      });
    }

    // 6. Prevent duplicate reminder times
    if (new Set(reminderTimes).size !== reminderTimes.length) {
      return res.status(400).json({
        success: false,
        message: "Duplicate reminder times are not allowed",
      });
    }

    // 7. Validate dates
    const start = new Date(startDate);
    const end = endDate ? new Date(endDate) : null;

    if (Number.isNaN(start.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid start date",
      });
    }

    if (end && (
      Number.isNaN(end.getTime()) || end < start
    )) {
      return res.status(400).json({
        success: false,
        message: "Invalid end date",
      });
    }

    // 8. Check existing reminder
    const existingReminder = await Reminder.findOne({
      prescription: prescriptionId,
      medicineId,
    });

    if (existingReminder) {
      return res.status(409).json({
        success: false,
        message: "Reminder already exists for this medicine",
      });
    }

    // 9. Create reminder
    const reminder = await Reminder.create({
      user: req.user._id,
      prescription: prescription._id,
      medicineId: medicine._id,
      reminderTimes,
      timezone: timezone || "Asia/Kolkata",
      startDate: start,
      endDate: end,
    });

    // 10. Send response
    return res.status(201).json({
      success: true,
      message: "Medicine reminder created successfully",
      reminder,
    });

  } catch (error) {
    // Handle MongoDB duplicate key error
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Reminder already exists for this medicine",
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

const getReminders = async (req, res) => {
  try {
    // 1. Find all reminders of logged-in user
    const reminders = await Reminder.find({
      user: req.user._id,
    })
      .populate("prescription", "imageUrl status")
      .sort({ createdAt: -1 });

    // 2. Send response
    return res.status(200).json({
      success: true,
      count: reminders.length,
      reminders,
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};


const mongoose = require("mongoose");

const updateReminder = async (req, res) => {
  try {
    const { reminderId } = req.params;

    const {
      reminderTimes,
      timezone,
      startDate,
      endDate,
      isActive,
    } = req.body;

    // 1. Validate reminder ID
    if (!mongoose.Types.ObjectId.isValid(reminderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid reminder ID",
      });
    }

    // 2. Find reminder belonging to logged-in user
    const reminder = await Reminder.findOne({
      _id: reminderId,
      user: req.user._id,
    });

    if (!reminder) {
      return res.status(404).json({
        success: false,
        message: "Reminder not found",
      });
    }

    // 3. Check whether at least one field is provided
    const allowedFields = [
      "reminderTimes",
      "timezone",
      "startDate",
      "endDate",
      "isActive",
    ];

    const hasUpdate = allowedFields.some(field =>
      Object.prototype.hasOwnProperty.call(req.body, field)
    );

    if (!hasUpdate) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one field to update",
      });
    }

    // 4. Validate reminder times
    if (reminderTimes !== undefined) {
      if (
        !Array.isArray(reminderTimes) ||
        reminderTimes.length === 0
      ) {
        return res.status(400).json({
          success: false,
          message: "At least one reminder time is required",
        });
      }

      const validTime = /^([01]\d|2[0-3]):[0-5]\d$/;

      const hasInvalidTime = reminderTimes.some(
        time =>
          typeof time !== "string" || !validTime.test(time)
      );

      if (hasInvalidTime) {
        return res.status(400).json({
          success: false,
          message: "Invalid time format. Use HH:mm",
        });
      }

      if (new Set(reminderTimes).size !== reminderTimes.length) {
        return res.status(400).json({
          success: false,
          message: "Duplicate reminder times are not allowed",
        });
      }

      reminder.reminderTimes = reminderTimes;
    }

    // 5. Validate timezone
    if (timezone !== undefined) {
      if (typeof timezone !== "string" || !timezone.trim()) {
        return res.status(400).json({
          success: false,
          message: "Invalid timezone",
        });
      }

      try {
        new Intl.DateTimeFormat("en-US", {
          timeZone: timezone,
        });
      } catch {
        return res.status(400).json({
          success: false,
          message: "Invalid timezone",
        });
      }

      reminder.timezone = timezone;
    }

    // 6. Validate start date
    if (startDate !== undefined) {
      const start = new Date(startDate);

      if (Number.isNaN(start.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid start date",
        });
      }

      reminder.startDate = start;
    }

    // 7. Validate end date
    if (endDate !== undefined) {
      if (endDate === null) {
        reminder.endDate = null;
      } else {
        const end = new Date(endDate);

        if (Number.isNaN(end.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid end date",
          });
        }

        reminder.endDate = end;
      }
    }

    // 8. Check date range
    if (
      reminder.endDate &&
      reminder.endDate < reminder.startDate
    ) {
      return res.status(400).json({
        success: false,
        message: "End date cannot be before start date",
      });
    }

    // 9. Validate active status
    if (isActive !== undefined) {
      if (typeof isActive !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "isActive must be a boolean",
        });
      }

      reminder.isActive = isActive;
    }

    // 10. Save updated reminder
    await reminder.save();

    // 11. Send response
    return res.status(200).json({
      success: true,
      message: "Reminder updated successfully",
      reminder,
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};

const deleteReminder = async (req, res) => {
  try {
    const { reminderId } = req.params;

    // 1. Validate reminder ID
    if (!mongoose.Types.ObjectId.isValid(reminderId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid reminder ID",
      });
    }

    // 2. Find reminder belonging to logged-in user
    const reminder = await Reminder.findOne({
      _id: reminderId,
      user: req.user._id,
    });

    if (!reminder) {
      return res.status(404).json({
        success: false,
        message: "Reminder not found",
      });
    }

    // 3. Delete reminder
    await Reminder.findByIdAndDelete(reminderId);

    // 4. Send response
    return res.status(200).json({
      success: true,
      message: "Reminder deleted successfully",
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Internal server error",
    });
  }
};




module.exports = { createReminder,getReminders ,updateReminder,deleteReminder};
