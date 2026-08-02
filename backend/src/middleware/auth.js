import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
export const protect = asyncHandler(async (req, _res, next) => {
  const token = req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.slice(7) : null;
  if (!token) throw new ApiError(401, "Authentication required");
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
  } catch (error) {
    throw new ApiError(401, error.name === "TokenExpiredError" ? "Your session has expired. Please log in again." : "Invalid session token");
  }
  const user = await User.findById(payload.sub).select("-passwordHash -refreshTokens");
  if (!user || !user.isActive) throw new ApiError(401, "Session is no longer valid");
  req.user = user;
  next();
});
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.slice(7) : null;
  if (!token) return next();
  try {
    const payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    req.user = await User.findById(payload.sub).select("-passwordHash -refreshTokens");
  } catch {}
  next();
});
export const authorize = (...roles) => (req, _res, next) => {
  if (!roles.includes(req.user?.role)) return next(new ApiError(403, "Insufficient permissions"));
  next();
};
