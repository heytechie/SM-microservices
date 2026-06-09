const express = require('express');
const {createPost} = require('../controllers/post.controller');
const router = express.Router();
const {authenticateReq} = require('../middleware/auth.middleware');

//middleware-> this will tell if user is authenticated or not
router.use(authenticateReq);
router.post('/create', createPost);


module.exports = router;