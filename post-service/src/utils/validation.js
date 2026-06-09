const joi = require('joi');

const validatePostCreation = async (data)=>{
    const schema = joi.object({
        content: joi.string().min(10).required(),
    })

    return schema.validate(data);
}

module.exports = {
    validatePostCreation
};