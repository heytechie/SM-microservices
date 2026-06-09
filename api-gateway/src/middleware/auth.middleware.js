const logger = require('../utils/logger');
const jwt = require('jsonwebtoken');

const validateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        logger.warn(`Unauthorized access attempt without valid token`);
        return res.status(401).json({ message: 'No token provided',success:false });
    }

    jwt.verify(token,process.env.JWT_SECRET_KEY,(err,user)=>{
        if(err){
            logger.warn(`Unauthorized access attempt with invalid token`);
            return res.status(403).json({ message: 'Invalid token',success:false });
        }

        req.user = user;
        next();
    })
}


module.exports = validateToken;