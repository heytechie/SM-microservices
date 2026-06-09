const logger = require('../utils/logger');
const Post = require('../models/post.model');


const createPost = async(req,res)=>{
    logger.info('Creating a new post for user', req.userId);
    try{
       const {content, mediaIds} = req.body;
       const newPost = new Post({
        user:req.user.userId,
        content,
        mediaIds
       })
       await newPost.save();
       logger.info('Post created successfully with id', newPost._id);
       res.status(201).json({message:'Post created successfully', postId:newPost._id
       })
    }catch(error){
        logger.error('Error creating post for user', req.userId, error);
        res.status(500).json({message:'Failed to create post'});
    }
}

const getAllPosts = async(req,res)=>{
    logger.info('Fetching all posts');
    try{}catch(error){
        logger.error('Error fetching posts', error);
        res.status(500).json({message:'Failed to fetch posts'});
    }
}


const getPost = async(req,res)=>{
    logger.info('Fetching post with id', req.params.id);
    try{}catch(error){
        logger.error('Error fetching post with id', req.params.id, error);
        res.status(500).json({message:'Failed to fetch post'});
    }
}

const deletePost = async(req,res)=>{
    logger.info('Deleting post with id', req.params.id);
    try{}catch(error){
        logger.error('Error deleting post with id', req.params.id, error);
        res.status(500).json({message:'Failed to delete post'});
    }
}

module.exports = {
    createPost,
    getAllPosts,
    getPost,
    deletePost
}