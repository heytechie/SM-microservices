const logger = require('../utils/logger');
const {validateUserRegistration,validateUserLogin} = require('../utils/validation')
const User = require('../models/user.model')
const generateToken = require('../utils/generateToken');
const RefreshToken = require('../models/refreshToken');
const cookies = require('cookie-parser');
//user registration
const registerUser = async (req,res)=>{
    logger.info('Registering user(registerUser endpoint)');
    try{
        const {error} = validateUserRegistration(req.body);
        if(error){
            logger.warn('Validation error',error.details[0].message)
            return res.status(400).json({
                success : false,
                message :error.details[0].message
            })
        } 

        const {email,password,username} = req.body;
        let user = await User.findOne({
            $or :[{email},{username}]
        })
        if(user){
            logger.warn('User already exists')
             return res.status(400).json({
                success : false,
                message :'User already exists'
            })
        }

        const newUser = new User({
            username,
            email,
            password
        })

        await newUser.save();
         logger.info('User saved successfully',newUser._id);

         const {accessToken, refreshToken} = await generateToken(newUser);

         res.cookie('accessToken', accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 15 * 60 * 1000 // 15 minutes
         });
         res.status(201).json({
            success : true,
            message :'User registered successfully',
            accessToken,
            refreshToken
         })

    }catch(error){
        logger.error('Error occurred while registering user');
        res.status(500).json({message:'Internal server error'});
    }
}

//login User 
const loginUser = async(req,res)=>{
    logger.info('Logging in user(loginUser endpoint)');
    try{
        const {error}= validateUserLogin(req.body);
        if(error){
            logger.warn('Validation error',error.details[0].message)
            return res.status(400).json({
                success : false,
                message :error.details[0].message
            })
        }
        const {username,password}= req.body;
        const user = await User.findOne({username});
        if(!user){
            logger.warn('Invalid username or password');
            return res.status(400).json({
                success : false,
                message :'Invalid username or password'
            })
        }
        const isMatch = await user.comparePassword(password);
        if(!isMatch){
            logger.warn('Invalid username or password');
            return res.status(400).json({
                success : false,
                message :'Invalid username or password'
            })
        }
        const {accessToken, refreshToken} = await generateToken(user);
          res.cookie('accessToken', accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 15 * 60 * 1000 // 15 minutes
         });
        res.status(200).json({
            success : true,
            message :'User logged in successfully',
            accessToken,
            refreshToken
         })
    }catch(error){
        logger.error('Error occurred while logging in user', error);
        res.status(500).json({message:'Internal server error'});
    }
}

//refresh token 
const refreshTokenGen = async(req,res)=>{
    logger.info(`Generating refresh token endpoint`)
    try{
      const {refreshToken} = req.body;
      if(!refreshToken){
        logger.warn('Refresh token is required');
        return res.status(400).json({
            success : false,
            message :'Refresh token is required'
        })
      }
      const storedToken = await RefreshToken.findOne({token:refreshToken})
      if(!storedToken || storedToken.expiresAt<new Date()){
        logger.warn('Invalid or expired refresh token');
        return res.status(400).json({
            success : false,
            message :'Invalid or expired refresh token'
        })
    }

    const user = await User.findById(storedToken.user);
    if(!user){
        logger.warn('User not found for the provided refresh token');
        return res.status(400).json({
            success : false,
            message :'User not found for the provided refresh token'
        })
    }
    const {accessToken:newAccessToken, refreshToken:newRefreshToken} = await generateToken(user); 
    await RefreshToken.deleteOne({id:storedToken._id});
    res.status(200).json({
        success : true,
        message :'Token refreshed successfully',
        accessToken:newAccessToken,
        refreshToken:newRefreshToken
     })
    }catch(error){
            logger.error('Error occurred while generating refresh token', error);
            res.status(500).json({message:'Internal server error'});
    }
    
}

//logout user
const logoutUser = async(req,res)=>{
    logger.info(`Logging out user endpoint`)
    try{
        const {refreshToken} = req.body;
        if(!refreshToken){
            logger.warn('Refresh token is required for logout');
            return res.status(400).json({
                success : false,
                message :'Refresh token is required for logout'
            })
        }
        await RefreshToken.deleteOne({token:refreshToken});
        logger.info('Refresh token deleted successfully');
        res.status(200).json({
            success : true,
            message :'User logged out successfully'
         })
    }catch(error){
        logger.error('Error occurred while logging out user', error);
        res.status(500).json({message:'Internal server error'});
    }
}
module.exports = {
    registerUser,
    loginUser,
    refreshTokenGen,
    logoutUser
}
