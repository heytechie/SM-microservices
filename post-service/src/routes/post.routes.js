const express = require('express');
const {createPost,getAllPosts,getPost,deletePost} = require('../controllers/post.controller');
const router = express.Router();
const {authenticateReq} = require('../middleware/auth.middleware');

//middleware-> this will tell if user is authenticated or not
router.use(authenticateReq);
router.post('/create', createPost);
router.get('/', getAllPosts);
router.get('/:id', getPost);
router.delete('/:id', deletePost);


module.exports = router;