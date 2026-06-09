const joi = require('joi');

// Validation schema for user registration
const validateUserRegistration = (data)=>{
    const schema = joi.object({
        username: joi.string().min(3).max(50).required(),
        email: joi.string().email().required(),
        password: joi.string().min(6).required(),
        
    })

    return schema.validate(data);
}

const validateUserLogin = (data)=>{
    const schema = joi.object({
        username: joi.string().min(3).max(50).required(),
        password: joi.string().min(6).required(),
    })
    return schema.validate(data);
}


module.exports = {
    validateUserRegistration,
    validateUserLogin
};