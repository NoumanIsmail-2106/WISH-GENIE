import jwt from "jsonwebtoken";
export const accessToken = user => jwt.sign({
  sub: user.id,
  role: user.role
}, process.env.JWT_ACCESS_SECRET, {
  expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m"
});
export const refreshToken = user => jwt.sign({
  sub: user.id,
  role: user.role
}, process.env.JWT_REFRESH_SECRET, {
  expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || "7d"
});
