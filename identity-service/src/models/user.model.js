const mongoose = require('mongoose');
const argon2 = require('argon2');

const userSchema = new mongoose.Schema({
    username:{
        type:String,
        required:true,
        unique:true,
        trim:true
    },
    email:{
        type:String,
        required:true,
        unique:true,
        trim:true,
        lowercase:true
    },
    password:{
        type:String,
        required:true,
    },
    createdAt:{
        type:Date,
        default:Date.now
    },
    profilePicture:{
        type:String,
        default:"https://images.unsplash.com/photo-1732928352958-6a5457878319?q=80&w=1470&auto=format&fit=crop&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D"
    }
},{
    timestamps:true
})

userSchema.pre('save',async function(next){
    if(this.isModified('password')){
        try{
            this.password = await argon2.hash(this.password);
        }catch(err){
            return next(err);
        }
    }
})

userSchema.methods.comparePassword = async function(candidatePassword){
    try{
        return await argon2.verify(this.password,candidatePassword);
    }catch(err){ 
        throw err;
    }
}

userSchema.index({username:'text'});

const User = mongoose.model('User',userSchema);

module.exports = User; 