require('dotenv').config();
const express = require('express');
const connectDB = require('../config/db');
const app = express();
const cors = require('cors');
const Redis = require('ioredis');
const helmet = require('helmet');
const postRoutes = require('../src/routes/post.routes');
const errorHandler = require('../src/middleware/errorHandler');
const PORT = process.env.PORT || 3002;
const logger = require('../src/utils/logger');
// Connect to MongoDB
connectDB();

// Middleware
app.use(cors());
app.use(helmet());
app.use(express.json());
app.use((req, res, next) => {
    logger.info(`${req.method} ${req.url}`);
    logger.info(`Request Body: ${req.body}`);
    next();
})
// Routes
const redisClient = new Redis(process.env.REDIS_URL);
app.use('/api/posts', (req,res,next)=>{
    req.redisClient = redisClient;
    next();
},postRoutes);

// Error handling middleware
app.use(errorHandler);

// Start the server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});