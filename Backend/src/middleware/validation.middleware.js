const ApiError = require("../utils/ApiError");

const {
    validateEmail,
    validatePassword
} = require("../utils/validation");


const validateRegister = (req, res, next) => {
    try {
        const { email, password } = req.body;

        req.body.email = validateEmail(email);
        validatePassword(password);

        next();

    } catch (error) {
        next(error);
    }
};


const validateLogin = (req, res, next) => {
    try {
        const { email, password } = req.body;

        req.body.email = validateEmail(email);

        if (!password || typeof password !== "string") {
            throw new ApiError(400, "Password is required");
        }

        next();

    } catch (error) {
        next(error);
    }
};


module.exports = {
    validateRegister,
    validateLogin
};