const ApiError=require('./ApiError')

const validateEmail=(email)=>{
    if(!email){
        return res.status(400,"Email is required");
    }

    const normalizeEmail=email.trim().toLowerCase();

    const emailRegex=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if(!emailRegex.test(normalizeEmail)){
        throw new ApiError(400,"Invalid Email format")
    }
    return normalizeEmail;
}

const validatePassword=(password)=>{
    if(!password){
        throw new ApiError(400,"password is required");
    }
    if(typeof password !== "string"){
        throw new ApiError(400,"password must be an String")
    }

    if(password.length<8){
         throw new ApiError(400, "Password must be at least 8 characters");
    }

     if (!/[A-Z]/.test(password)) {
        throw new ApiError(400, "Password must contain an uppercase letter");
    }

    if (!/[a-z]/.test(password)) {
        throw new ApiError(400, "Password must contain a lowercase letter");
    }

    if (!/[0-9]/.test(password)) {
        throw new ApiError(400, "Password must contain a number");
    }

    if (!/[^A-Za-z0-9]/.test(password)) {
        throw new ApiError(400, "Password must contain a special character");
    }
    return password;
}

module.exports={
    validateEmail,
    validatePassword
}