require('dotenv').config();
const express = require('express');
const cors = require('cors');
const Redis = require('ioredis');
const PORT = process.env.PORT || 3000;
const helmet = require('helmet');
const {rateLimit} = require('express-rate-limit');
const {RedisStore} = require('rate-limit-redis');
const logger = require('./utils/logger'); 
const redisClient = new Redis(process.env.REDIS_URL);
const proxy = require('express-http-proxy');
const errorHandler = require('./middleware/errorHandler');
const app = express();
const validateToken = require('./middleware/auth.middleware');
// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());



//rate limiting
const limiter = rateLimit({
    windowMs: 15 *60 * 1000, //1 minute
    max: 100, //Max 5 req per IP
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
        logger.warn(`Sensitive endpoint rate limit exceeded for IP: ${req.ip}`);
        res.status(429).json({success: false, message: 'Too many requests to sensitive endpoint'});
    },
    store: new RedisStore({
        sendCommand: (...args) => redisClient.call(...args),
    })
})

app.use(limiter);

app.use((req, res, next) => {
    logger.info(`Received ${req.method} ${req.originalUrl}`);
    logger.info(`Request Body: ${req.body}`);
    next();
});

//proxy
const proxyOptions = {
    proxyReqPathResolver : (req)=>{
        return req.originalUrl.replace(/^\/v1/,"/api")
    },
    proxyErrorHandler :(err,res,next)=>{
        logger.error('Proxy error', err.message);
        res.status(500).json({message:'Proxy error',error:err.message});
    }
}

//setting up proxy for identity service
app.use('/v1/auth', proxy(process.env.IDENTITY_SERVICE_URL, {
    ...proxyOptions,
    proxyReqOptDecorator:(proxyReqOpts, srcReq)=>{
        proxyReqOpts.headers["content-type"] = "application/json";
        return proxyReqOpts;
    },
    userResDecorator:(proxyRes, proxyResData, userReq, userRes)=>{
        logger.info(`Response recieved from identity service: ${proxyRes.statusCode}`);

        return proxyResData;
    }
}));
app.use('/v1/posts', validateToken, proxy(process.env.POST_SERVICE_URL, {
    ...proxyOptions,
    proxyReqOptDecorator:(proxyReqOpts, srcReq)=>{
        proxyReqOpts.headers["content-type"] = "application/json";
        proxyReqOpts.headers["x-user-id"] = srcReq.user.userId;
        return proxyReqOpts;
    },
    userResDecorator:(proxyRes, proxyResData, userReq, userRes)=>{
        logger.info(`Response recieved from post service: ${proxyRes.statusCode}`);

        return proxyResData;
    }
}));


app.use(errorHandler);

app.listen(PORT,()=>{
    logger.info(`API Gateway running on port ${PORT}`);
    logger.info(`Identity service URL: ${process.env.IDENTITY_SERVICE_URL}`);
    logger.info(`Post service URL: ${process.env.POST_SERVICE_URL}`);
});