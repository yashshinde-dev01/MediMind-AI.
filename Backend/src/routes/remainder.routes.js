
const express = require("express");

const router = express.Router();

const { createReminder ,getReminders,updateReminder,deleteReminder} = require("../controllers/reminderController");

const { verifyJWT } = require("../middleware/auth.middleware");

// Create medicine reminder
router.post("/", verifyJWT, createReminder);
router.get("/", verifyJWT, getReminders);
router.put("/:reminderId", verifyJWT, updateReminder);
// Delete medicine reminder
router.delete("/:reminderId", verifyJWT, deleteReminder);

module.exports = router;
