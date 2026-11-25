
const Chat = require("../models/chat.models");
const { generateChatResponse } = require("../Service/ai.service");

// Send message to AI Assistant
const sendMessage = async (req, res) => {
    try {
        const { message } = req.body;

        // 1. Validate message
        if (!message || typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid message",
            });
        }

        // 2. Find existing chat or create a new one
        let chat = await Chat.findOne({
            user: req.user._id,
        });

        if (!chat) {
            chat = await Chat.create({
                user: req.user._id,
                messages: [],
            });
        }

        // 3. Prepare previous conversation history
        const chatHistory = chat.messages.slice(-10).map((item) => ({
            role: item.role,
            text: item.text,
        }));

        // 4. Generate AI response
        const aiResponse = await generateChatResponse(
            message.trim(),
            chatHistory
        );

        if (!aiResponse || !aiResponse.trim()) {
            return res.status(502).json({
                success: false,
                message: "AI could not generate a response",
            });
        }

        // 5. Save user message
        chat.messages.push({
            role: "user",
            text: message.trim(),
        });

        // 6. Save AI response
        chat.messages.push({
            role: "model",
            text: aiResponse,
        });

        await chat.save();

        // 7. Send response
        return res.status(200).json({
            success: true,
            message: "AI response generated successfully",
            chatId: chat._id,
            userMessage: message.trim(),
            aiResponse,
        });

    } catch (error) {
        console.error("AI Assistant Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to process your message right now",
        });
    }
};

const clearChatHistory = async (req, res) => {
    try {
        const chat = await Chat.findOneAndDelete({
            user: req.user._id,
        });

        if (!chat) {
            return res.status(200).json({
                success: true,
                message: "No chat history found to delete",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Chat history cleared successfully",
        });

    } catch (error) {
        console.error("Clear Chat History Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to clear chat history",
        });
    }
};

const getChatHistory = async (req, res) => {
    try {
        // Find chat belonging to logged-in user
        const chat = await Chat.findOne({
            user: req.user._id,
        });

        // If no chat exists
        if (!chat) {
            return res.status(200).json({
                success: true,
                count: 0,
                messages: [],
            });
        }

        // Return existing chat history
        return res.status(200).json({
            success: true,
            chatId: chat._id,
            count: chat.messages.length,
            messages: chat.messages,
        });

    } catch (error) {
        console.error("Get Chat History Error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to retrieve chat history",
        });
    }
};


module.exports = {
    sendMessage,
    clearChatHistory,
    getChatHistory
};
