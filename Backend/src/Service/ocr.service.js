
const { createWorker } = require("tesseract.js");

let workerPromise;

async function getWorker() {
    if (!workerPromise) {
        workerPromise = createWorker("eng");
    }

    return workerPromise;
}

async function extractTextFromImage(imageBuffer) {
    try {
        if (!Buffer.isBuffer(imageBuffer)) {
            throw new Error("Valid image buffer is required");
        }

        const worker = await getWorker();

        const { data } = await worker.recognize(imageBuffer);

        const extractedText = data.text.trim();

        return extractedText;

    } catch (error) {
        console.error("Tesseract OCR Error:", error);
        throw error;
    }
}

module.exports = extractTextFromImage;
