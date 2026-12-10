import jwt from "jsonwebtoken";
import ApiError from "../utils/ApiError.js";
import User from "../../module/auth/auth.model.js";

export const authenticated = async (req, res, next) => {
  
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(ApiError.unauthorized("No token provided"));
  }

  const token = authHeader.split(" ")[1]; 


   if (!token) {
        throw ApiError.unauthorized("Authentication token required");
      }
  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);

        const user = await User.findById(decoded.id);
    
        if (!user) {
          throw ApiError.unauthorized("User account no longer exists");
        }
    
        req.user = user;
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return next(ApiError.unauthorized("Access token expired"));
    }
    return next(ApiError.unauthorized("Invalid token"));
  }
};