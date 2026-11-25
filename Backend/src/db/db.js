
const mongoose = require("mongoose");

let connectionPromise;

async function connectdb() {
    if (!process.env.MONGODB_URI) {
        throw new Error("MONGODB_URI is not defined");
    }

    // Reuse existing connection
    if (mongoose.connection.readyState === 1) {
        return mongoose;
    }

    // Reset a stale connection promise after disconnection
    if (mongoose.connection.readyState === 0) {
        connectionPromise = null;
    }

    // Create connection only when needed
    if (!connectionPromise) {
        connectionPromise = mongoose.connect(process.env.MONGODB_URI)
            .then(() => {
                console.log("Successfully connected with DB");
                return mongoose;
            })
            .catch((err) => {
                connectionPromise = null;
                console.error("Failed to connect with DB:", err.message);
                throw err;
            });
    }

    return connectionPromise;
}

module.exports = connectdb;
