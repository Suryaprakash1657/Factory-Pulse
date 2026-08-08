/**
 * Middleware to authorize requests based on user roles.
 * Must be used after authMiddleware.
 * @param {...string} roles - The list of allowed roles.
 */
const roleMiddleware = (...roles) => {
  return (req, res, next) => {
    try {
      if (!req.user) {
        const error = new Error('Authentication required');
        error.statusCode = 401;
        throw error;
      }

      if (!roles.includes(req.user.role)) {
        const error = new Error('Forbidden: You do not have permission to perform this action');
        error.statusCode = 403;
        throw error;
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

module.exports = roleMiddleware;
//rolemiddleware