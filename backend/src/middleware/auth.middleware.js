const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/constants');
const UserModel = require('../models/user.model');

/**
 * Middleware to authenticate requests using JWT tokens.
 * Supports both Authorization Header (Bearer token) and Cookie extraction.
 */
const authMiddleware = async (req, res, next) => {
  try {
    let token = null;

    // 1. Extract from Authorization Header
    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    } 
    // 2. Extract from Cookies
    else if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      const error = new Error('Authentication token required');
      error.statusCode = 401;
      throw error;
    }

    // Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        const error = new Error('Authentication token expired');
        error.statusCode = 401;
        throw error;
      }
      const error = new Error('Invalid authentication token');
      error.statusCode = 401;
      throw error;
    }

    // Retrieve user details from database (omitting password hash)
    const user = await UserModel.findById(decoded.id);
    if (!user) {
      const error = new Error('User not found or session invalidated');
      error.statusCode = 401;
      throw error;
    }

    // Attach user to the request object
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = authMiddleware;
//authmiddleware