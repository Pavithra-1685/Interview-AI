const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const userModel = require('../models/user.model');
const tokenBlacklistModel = require('../models/blacklist.model');

const cookieOptions = {
  httpOnly: true,
  maxAge: 24 * 60 * 60 * 1000, // 1 day
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.CROSS_SITE_COOKIES === 'true' ? 'none' : 'lax'
};

const { maxAge: _maxAge, ...clearCookieOptions } = cookieOptions;

/**
 * @name registerUserController
 * @desc Register a new user, expects username, email and password in the request body
 * @access Public
 */
async function registerUserController(req,res){
  try {
    const {username,email,password} = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({
        message: "Please provide username, email and password"
      })
    }  


    const isUserAlreadyExists = await userModel.findOne({
      $or: [ { username }, { email } ]
    })

    if (isUserAlreadyExists) {
      return res.status(400).json({
        message: "Account already exists with this email address or username"
      })
    }

    const hash = await bcrypt.hash(password, 10);

    const user = await userModel.create({
      username,
      email,
      password: hash
    });

    const token = jwt.sign(
      { id: user._id, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.cookie('token', token, cookieOptions)

    res.status(201).json({
      message: "User registered successfully",
      user: {
        id: user._id,
        username: user.username,
        email: user.email
      }
      
    })
  } catch (error) {
    console.error("Registration error:", error);
    res.status(500).json({
      message: "An error occurred during registration.",
      error: error.message
    });
  }
} 

/**
 * @name loginUserController
 * @desc Login an existing user, expects email and password in the request body
 * @access Public
 */

async function loginUserController(req,res){
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "Please provide email and password"
      })
    }

    const user = await userModel.findOne({ email });

    if (!user) {
      return res.status(400).json({
        message: "Invalid email or password"
      })
    }
    
    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(400).json({
        message: "Invalid email or password"
      })
    }

    const token = jwt.sign(
      { id: user._id, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.cookie('token', token, cookieOptions);

    res.status(200).json({
      message: "Login successful",
      user: {
        id: user._id,
        username: user.username,
        email: user.email
      }
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      message: "An error occurred during login.",
      error: error.message
    });
  }
}

/**
 * @name logoutUserController
 * @desc Logout a user
 * @access Public
 */

async function logoutUserController(req,res){
  try {
    const token = req.cookies.token;

    if (token) {
      await tokenBlacklistModel.create({ token });
    }

    res.clearCookie('token', clearCookieOptions);
    res.status(200).json({
      message: "Logout successful"
    });
  } catch (error) {
    console.error("Logout error:", error);
    res.status(500).json({
      message: "An error occurred during logout."
    });
  }
}

/**
 * @name getMeController
 * @desc Get the logged-in user's information
 * @access Private
 */
async function getMeController(req, res) {
  try {
    const user = await userModel.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    res.status(200).json({
      message: "User information retrieved successfully",
      user: {
        id: user._id, 
        username: user.username,
        email: user.email
      }
    });
  } catch (error) {
    console.error("Get user error:", error);
    res.status(500).json({
      message: "An error occurred while retrieving user information."
    });
  }
}

module.exports = {
  registerUserController,
  loginUserController,
  logoutUserController,
  getMeController
}