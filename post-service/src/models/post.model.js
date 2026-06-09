const mongoose = require('mongoose');

const postScema = new mongoose.Schema({
    user:{
        type:mongoose.Schema.Types.ObjectId,
        ref:'User',
        required:true
    },
    content:{
        type:String,
        required:true
    },
    mediaIds :[{
        type:String
    }],
    createdAt:{
        type:Date,
        default:Date.now
    }

},{timestamps:true});


postScema.index({content:'text'});

const Post = mongoose.models.Post || mongoose.model('Post',postScema);

module.exports = Post;