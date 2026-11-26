
const express = require("express");
const CookieParser = require("cookie-parser");
const cors = require("cors");

const connectdb = require("./db/db");

const authRouter = require("./routes/auth.routes");
const InternalErrorHadler = require("./middleware/error.middleware");
const prescriptionRoutes = require("./routes/prescription.routes");
const aiAssistantRoutes = require("./routes/aiAssistant.routes");
const reminderRoutes = require("./routes/remainder.routes");

const app = express();

const allowedOrigins = [
    "http://localhost:5173",
    "http://localhost:5174",
     "https://medi-mind-ai-x3r1.vercel.app",
     "https://medi-mind-ai-qa3t.vercel.app"
];

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error("Not allowed by CORS"));
        }
    },
    credentials: true
}));

app.use(express.json());
app.use(CookieParser());

// Connect to MongoDB before handling API requests
app.use(async (req, res, next) => {
    try {
        await connectdb();
        next();
    } catch (error) {
        console.error("Database connection failed:", error.message);

        res.status(503).json({
            success: false,
            message: "Database temporarily unavailable"
        });
    }
});

app.use("/api/auth", authRouter);
app.use("/api/prescriptions", prescriptionRoutes);
app.use("/api/reminders", reminderRoutes);
app.use("/api/ai-assistant", aiAssistantRoutes);

app.use(InternalErrorHadler);

module.exports = app;
