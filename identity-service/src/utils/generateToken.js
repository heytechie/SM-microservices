const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const RefreshToken = require('../models/refreshToken');
const logger = require('./logger');
const generateToken = async(user)=>{
    try{
        const accessToken = jwt.sign({userId:user._id, username:user.username}, process.env.JWT_SECRET_KEY, {expiresIn: '60m'});
    logger.info('Access token generated successfully for user', user._id);
    const refreshToken = crypto.randomBytes(64).toString('hex');
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // Refresh token expires in 7 days

    await RefreshToken.create({
        token: refreshToken,
        user: user._id,
        expiresAt
    })
    logger.info('Refresh token generated and stored successfully for user', user._id);

    return { accessToken, refreshToken };
    }catch(error){
        logger.error('Error generating tokens', error);
        throw new Error('Token generation failed');
    }
}


module.exports = generateToken;