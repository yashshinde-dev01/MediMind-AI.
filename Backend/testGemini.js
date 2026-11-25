require("dotenv").config();

console.log("Environment loaded:", !!process.env.GEMINI_API_KEY);

const { testGemini } = require('./src/Service/ai.service')

async function main() {
    try {
        console.log("Calling Gemini API...");

        const result = await testGemini();

        console.log("Gemini Response:", result);

    } catch (error) {
        console.error("Gemini Error:", error.message);
    }
}

main();