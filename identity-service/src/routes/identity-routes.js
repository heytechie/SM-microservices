const express = require('express');
const router = express.Router();
const {registerUser,loginUser,refreshTokenGen,logoutUser} = require('../controller/identityController');

router.post('/register',registerUser);
router.post('/login',loginUser);
router.post('/refresh-token',refreshTokenGen);
router.post('/logout',logoutUser);


module.exports = router;