const jwt = require("jsonwebtoken");
const User = require('../models/user.models')
const ApiError = require("../utils/ApiError");

const verifyJWT = async (req, res, next) => {
    try {
        const token =
            req.cookies?.accessToken ||
            req.headers.authorization?.replace("Bearer ", "");

        if (!token) {
            throw new ApiError(401, "Unauthorized request");
        }

        const decodedToken = jwt.verify(
            token,
            process.env.ACCESS_TOKEN_SECRET
        );

        const user = await User.findById(decodedToken._id)
            .select("-password");

        if (!user) {
            throw new ApiError(401, "User not found");
        }

        req.user = user;
        next();

    } catch (error) {
        next(error instanceof ApiError
            ? error
            : new ApiError(401, "Invalid or expired token"));
    }
};

const verifyAdmin = (req, res, next) => {
    if (!req.user || req.user.role !== "admin") {
        return next(new ApiError(403, "Admin access required"));
    }

    next();
};

module.exports = {
    verifyJWT,
    verifyAdmin
};