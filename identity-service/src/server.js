require('dotenv').config();
const express = require('express');
const app = express();
const connectDB = require('./config/db');
const logger = require('./utils/logger');
const helmet = require('helmet');
const cors = require('cors');
const Redis = require('ioredis');
const {RateLimiterRedis} = require('rate-limiter-flexible');
const {rateLimit} = require('express-rate-limit');
const {RedisStore} = require('rate-limit-redis');
const authRoutes = require('./routes/identity-routes');
const errorHandler = require('./middleware/errorHandler');
//DB
connectDB();


//middleware
app.use(helmet());
app.use(cors());
app.use(express.json());


app.use((req, res, next) => {
    logger.info(`Received ${req.method} ${req.originalUrl}`);
    logger.info(`Request Body: ${req.body}`);
    next();
});

//redis client
const redis = new Redis(
    process.env.REDIS_URL,
);
//DDOS protection
const rateLimiter = new RateLimiterRedis({
    storeClient: redis,
    keyPrefix: 'middleware',
    points: 20, //Max number of req per IP
    duration: 30, //Per second
})


app.use(async (req,res,next)=>{
    rateLimiter.consume(req.ip)
    .then(()=>{
        next();
    }).catch(()=>{
        logger.warn(`Rate limit exceeded for IP: ${req.ip}`);
        res.status(429).json({message: 'Too many requests'});
    })
})

//IP based rate limiting for sensitive endpoints
const sensitiveEndpointsLimiter = rateLimit({
    windowMs: 60 * 1000, //1 minute
    max: 5, //Max 5 req per IP
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
        logger.warn(`Sensitive endpoint rate limit exceeded for IP: ${req.ip}`);
        res.status(429).json({success: false, message: 'Too many requests to sensitive endpoint'});
    },
    store: new RedisStore({
        sendCommand: (...args) => redis.call(...args),
    })
})

//apply sensitive endpoint limiter to auth routes
app.use('/api/auth/register', sensitiveEndpointsLimiter);


//Routes
app.use('/api/auth',authRoutes);


//error handling middleware
app.use(errorHandler);

app.listen(process.env.PORT,()=>{
    logger.info(`Identity service running on port ${process.env.PORT}`);
    console.log(`Identity service running on port ${process.env.PORT}`);
})

//unhandle promise rejection
process.on('unhandledRejection',(reason,promise)=>{
    logger.error(`Unhandled Rejection at: ${promise} reason: ${reason}`);
})