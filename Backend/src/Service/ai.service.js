
const { GoogleGenAI } = require("@google/genai");
const prescriptionPrompt = require('./GeminiPrompt.service');

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

// Existing test function
const testGemini = async () => {
    const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: "Say Hello from MediMind AI"
    });

    return response.text;
};

// New function for prescription explanation
const generatePrescriptionExplanation = async (ocrText) => {

    if (!ocrText || !ocrText.trim()) {
        throw new Error("Prescription OCR text is empty");
    }

    const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: prescriptionPrompt(ocrText),
        config: {
            responseMimeType: "application/json"
        }
    });

    const result = response.text;

    try {
        return JSON.parse(result);
    } catch (error) {
        throw new Error("Gemini returned invalid JSON");
    }
};

const generateChatResponse = async (message, chatHistory = []) => {
    if (!message || typeof message !== "string" || !message.trim()) {
        throw new Error("Chat message is required");
    }

    // Keep only the most recent 10 messages
    const history = chatHistory.slice(-10);

    const contents = history
        .filter(item =>
            ["user", "model"].includes(item.role) &&
            typeof item.text === "string" &&
            item.text.trim()
        )
        .map(item => ({
            role: item.role,
            parts: [{ text: item.text }]
        }));

    // Add the latest user message
    contents.push({
        role: "user",
        parts: [{ text: message.trim() }]
    });

    const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents,
        config: {
            systemInstruction: `
                You are MediMind AI, a healthcare information assistant.

                Your responsibilities:
                1. Explain general health and medicine information in simple language.
                2. Give clear and easy-to-understand answers.
                3. Never diagnose diseases or prescribe medicines.
                4. Never recommend starting, stopping, or changing medication doses.
                5. Do not invent medical information.
                6. If you are uncertain, clearly say so.
                7. Recommend consulting a qualified healthcare professional
                   for personal medical decisions.
                8. For potentially life-threatening symptoms, advise the user
                   to seek emergency medical help immediately.

                You provide educational information only.
                You are not a replacement for a doctor.
            `
        }
    });

    return response.text;
};


module.exports = {
    testGemini,
    generatePrescriptionExplanation,
    generateChatResponse
};
