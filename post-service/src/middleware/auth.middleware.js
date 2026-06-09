const logger = require('../utils/logger');

const authenticateReq  = (req,res,next)=>{
    const userId = req.headers['x-user-id'];
    if(!userId){
        logger.warn('Access attempt without user id');
        return res.status(401).json({message:'Unauthorized: Please login to access this resource'});
    }
    req.user = {userId};
    next();
}


module.exports = {
    authenticateReq
}