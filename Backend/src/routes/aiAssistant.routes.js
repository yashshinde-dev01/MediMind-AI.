
const express = require("express");

const router = express.Router();

const {
    sendMessage,clearChatHistory,getChatHistory
} = require("../controllers/aiAssistant.controllers");

const { verifyJWT } = require("../middleware/auth.middleware");

// Send message to AI Assistant
router.post("/message", verifyJWT, sendMessage);
router.get("/history", verifyJWT, getChatHistory);
router.delete("/history", verifyJWT, clearChatHistory);

module.exports = router;
