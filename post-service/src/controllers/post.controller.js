const logger = require('../utils/logger');
const Post = require('../models/post.model');
const {validatePostCreation} = require('../utils/validation');


const invalidateCache = async (req,input)=>{
    const cacheKey = `post:${input}`;
    await req.redisClient.del(cacheKey);
     logger.info('Cache invalidated for key', cacheKey);
    const keys = await req.redisClient.keys("post:*");
    if(keys.length > 0){
        await req.redisClient.del(keys);
        logger.info('Cache invalidated for key', keys);
    }
}

const createPost = async(req,res)=>{
    logger.info('Creating a new post for user', req.userId);
    try{
        const {error} = await validatePostCreation(req.body);
        if(error){
            logger.warn('Validation error while creating post', error.details[0].message);
            return res.status(400).json({message: error.details[0].message});
        }
       const {content, mediaIds} = req.body;
       const newPost = new Post({
        user:req.user.userId,
        content,
        mediaIds
       })
       await newPost.save();
       await invalidateCache(req,newPost._id.toString());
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
    try{
         const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const startIndex = (page - 1) * limit;

        const cacheKey = `post:${page}:${limit}`;
        const cachedPosts = await req.redisClient.get(cacheKey);

        if(cachedPosts){
            console.log('Cache hit for key', cachedPosts);
            logger.info('Returning cached posts');
            return res.json(JSON.parse(cachedPosts));
        }
        const posts = await Post.find().skip(startIndex).limit(limit).sort({ createdAt: -1 });
        const totalNoPosts = await Post.countDocuments();

        const result = {
            posts,
            currentPage: page,
            totalPages: Math.ceil(totalNoPosts / limit),
            totalPosts: totalNoPosts
            
        }

        //save post in redis cache
        await req.redisClient.setex(cacheKey, 300, JSON.stringify(result));

        res.json(result);
    }catch(error){
        logger.error('Error fetching posts', error);
        res.status(500).json({message:'Failed to fetch posts'});
    }
}


const getPost = async(req,res)=>{
    logger.info('Fetching post with id', req.params.id);
    try{
       const postId = req.params.id;
       const cacheKey = `post:${postId}`;
       const cachedPost = await req.redisClient.get(cacheKey);
         if(cachedPost){
            logger.info('Cache hit for key', cacheKey);
            return res.json(JSON.parse(cachedPost));
        }
        const post = await Post.findById(postId);
        if(!post){
            logger.warn('Post not found with id', postId);
            return res.status(404).json({message:'Post not found'});
        }
        await req.redisClient.setex(cacheKey, 3600, JSON.stringify(post));
        res.json({
            success:true,
            post
        })
    }catch(error){
        logger.error('Error fetching post with id', req.params.id, error);
        res.status(500).json({message:'Failed to fetch post'});
    }
}

const deletePost = async(req,res)=>{
    logger.info('Deleting post with id', req.params.id);
    try{
        const postId = req.params.id;
        const post = await Post.findById(postId);
        if(!post){
            logger.warn('Post not found with id', postId);
            return res.status(404).json({message:'Post not found'});
        }
       await invalidateCache(req,postId);
       await Post.findByIdAndDelete(postId);
         logger.info('Post deleted successfully with id', postId);
        res.json({success:true, message:'Post deleted successfully'})
    }catch(error){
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