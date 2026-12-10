import ApiError from '../../common/utils/ApiError.js';
import { verifyAccessToken } from '../../common/utils/jwt.utils.js';
import User from './auth.model.js';

export const authenticate = async (req, res, next) => {
  try {
    let token;
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    }

    if (!token) throw ApiError.unauthorized('Authentication token required');

    const decoded = verifyAccessToken(token);

    const user = await User.findById(decoded.id);
    if (!user) throw ApiError.unauthorized('User no longer exists');

    req.user = user; // Attach user to request — available in all downstream handlers
    next();
  } catch (error) {
    
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return next(ApiError.unauthorized('Invalid or expired token'));
    }
    next(error);
  }
};