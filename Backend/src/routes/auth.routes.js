const express = require("express");

const { validateRegister,
    validateLogin}=require('../middleware/validation.middleware')

const router = express.Router();

const {
    registerUser,
    loginUser,
    logoutUser,
    getCurrentUser
} = require("../controllers/auth.controllers");

const { verifyJWT } = require("../middleware/auth.middleware");

router.post("/register", validateRegister,registerUser);

router.post("/login", validateLogin,loginUser);

router.post("/logout", verifyJWT, logoutUser);

router.get("/me", verifyJWT, getCurrentUser);

module.exports = router;