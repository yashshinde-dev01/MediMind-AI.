const User = require('../models/user.models')
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const ApiError = require("../utils/ApiError");

// GENERATE ACCESS TOKEN
const generateAccessToken = (user) => {
    return jwt.sign(
        {
            _id: user._id,
            email: user.email,
            role: user.role
        },
        process.env.ACCESS_TOKEN_SECRET,
        {
            expiresIn: "1d"
        }
    );
};

// COOKIE OPTIONS

const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    maxAge: 24 * 60 * 60 * 1000
};


// REGISTER
const registerUser = async (req, res, next) => {
    try {
        const { name, email, password,role='user' } = req.body;

        if (!name || !email || !password) {
            throw new ApiError(400, "All fields are required");
        }

        const existingUser = await User.findOne({
            email: email.toLowerCase().trim()
        });

        if (existingUser) {
            throw new ApiError(409, "User already exists");
        }

        const hashedPassword = await bcrypt.hash(password, 12);

        const user = await User.create({
            name,
            email: email.toLowerCase().trim(),
            password: hashedPassword,
            role: role
        });

        // GENERATE TOKEN AFTER REGISTRATION
        const accessToken = generateAccessToken(user);

        const safeUser = await User.findById(user._id)
            .select("-password");

        return res
            .status(201)
            .cookie("accessToken", accessToken, cookieOptions)
            .json({
                success: true,
                message: "Registration successful",
                user: safeUser
            });

    } catch (error) {
        next(error);
    }
};

// LOGIN
const loginUser = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            throw new ApiError(400, "Email and password required");
        }

        const user = await User.findOne({
            email: email.toLowerCase().trim()
        }).select('+password');

        if (!user) {
            throw new ApiError(401, "Invalid credentials");
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            user.password
        );

        if (!isPasswordValid) {
            throw new ApiError(401, "Invalid credentials");
        }

        // GENERATE TOKEN AFTER LOGIN
        const accessToken = generateAccessToken(user);

        const safeUser = await User.findById(user._id)
            .select("-password");

        return res
            .status(200)
            .cookie("accessToken", accessToken, cookieOptions)
            .json({
                success: true,
                message: "Login successful",
                user: safeUser
            });

    } catch (error) {
        next(error);
    }
};

// LOGOUT
const logoutUser = async (req, res, next) => {
    try {
        return res
            .status(200)
            .clearCookie("accessToken", cookieOptions)
            .json({
                success: true,
                message: "Logout successful"
            });

    } catch (error) {
        next(error);
    }
};

// CURRENT USER
const getCurrentUser = async (req, res, next) => {
    try {
        return res.status(200).json({
            success: true,
            user: req.user
        });

    } catch (error) {
        next(error);
    }
};

// EXPORT CONTROLLERS
module.exports = {
    registerUser,
    loginUser,
    logoutUser,
    getCurrentUser
};
