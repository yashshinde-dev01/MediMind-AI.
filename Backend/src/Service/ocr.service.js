
const fs = require("fs");
const path = require("path");
const { createWorker } = require("tesseract.js");

let workerPromise;

function checkTesseractFiles() {
    const coreEntry = require.resolve("tesseract.js-core");
    const coreDir = path.dirname(coreEntry);

    console.log("[OCR] Core entry:", coreEntry);
    console.log("[OCR] Core directory:", coreDir);

    console.log(
        "[OCR] Relaxed SIMD JS exists:",
        fs.existsSync(
            path.join(coreDir, "tesseract-core-relaxedsimd.js")
        )
    );

    console.log(
        "[OCR] Relaxed SIMD WASM exists:",
        fs.existsSync(
            path.join(coreDir, "tesseract-core-relaxedsimd.wasm")
        )
    );
}

async function getWorker() {
    if (!workerPromise) {
        checkTesseractFiles();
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

        // Perform OCR recognition
        const { data } = await worker.recognize(imageBuffer);

        // OCR diagnostic logs
        console.log("[OCR] Recognition completed");
        console.log(
            "[OCR] Extracted text length:",
            data.text.trim().length
        );

        const extractedText = data.text.trim();

        return extractedText;

    } catch (error) {
        console.error("Tesseract OCR Error:", error);
        throw error;
    }
}

module.exports = extractTextFromImage;
