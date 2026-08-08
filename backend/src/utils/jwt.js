/**
 * JWT Utility Placeholder
 */
const generateToken = (payload) => {
  return 'placeholder-jwt-token';
};

const verifyToken = (token) => {
  return { id: 1, email: 'admin@factorypulse.com', role: 'admin' };
};

module.exports = { generateToken, verifyToken };
//jwt