const UserModel = require('../models/user.model');
const AuthModel = require('../models/auth.model');

class AuthService {
  /**
   * Registers a new user, hashes their password, stores them in PostgreSQL, and generates a JWT.
   * @param {object} userData - Contains name, email, password, and optionally role.
   * @returns {Promise<{user: object, token: string}>} The user object (excluding password hash) and the JWT token.
   */
  static async register(userData) {
    const { name, email, password, role } = userData;

    // Check if the user already exists
    const existingUser = await UserModel.findByEmail(email);
    if (existingUser) {
      const error = new Error('Email is already registered');
      error.statusCode = 400;
      throw error;
    }

    // Hash password securely using bcrypt
    const passwordHash = await AuthModel.hashPassword(password);

    // Persist new user to the database, forcing 'Operator' role
    const newUser = await UserModel.create({
      name,
      email,
      passwordHash,
      role: 'Operator'
    });

    // Generate JWT token
    const token = AuthModel.generateToken(newUser);

    // Safely remove the password hash from response object
    const { passwordHash: _, ...userWithoutPassword } = newUser;

    return { user: userWithoutPassword, token };
  }

  /**
   * Authenticates a user by validating their credentials and returns their profile with a new JWT.
   * @param {object} credentials - Contains email and password.
   * @returns {Promise<{user: object, token: string}>} The user object (excluding password hash) and the JWT token.
   */
  static async login(credentials) {
    const { email, password } = credentials;

    // Find the user by email
    const user = await UserModel.findByEmail(email);
    if (!user) {
      const error = new Error('Invalid email or password');
      error.statusCode = 401;
      throw error;
    }

    // Compare passwords securely
    const isMatch = await AuthModel.comparePassword(password, user.passwordHash);
    if (!isMatch) {
      const error = new Error('Invalid email or password');
      error.statusCode = 401;
      throw error;
    }

    // Generate JWT token
    const token = AuthModel.generateToken(user);

    // Safely remove password hash
    const { passwordHash: _, ...userWithoutPassword } = user;

    return { user: userWithoutPassword, token };
  }
}

module.exports = AuthService;
//authservice