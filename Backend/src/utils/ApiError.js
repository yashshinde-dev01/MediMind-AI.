class ApiError extends Error{
    constructor(StatusCode,message){
        super(message);
        this.StatusCode=StatusCode;
        this.success=false;

        Error.captureStackTrace(this, this.constructor);
    }
    
    
}

module.exports=ApiError;