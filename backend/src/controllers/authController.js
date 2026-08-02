import { validationResult } from "express-validator";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { accessToken, refreshToken } from "../utils/tokens.js";
const invalid = req => {
  const result = validationResult(req);
  if (!result.isEmpty()) throw new ApiError(422, "Validation failed", result.array());
};
const payload = async user => {
  user.lastLoginAt = new Date();
  const refresh = refreshToken(user);
  user.refreshTokens = [...(user.refreshTokens || []).slice(-4), refresh];
  await user.save();
  return {
    user: user.toJSON(),
    accessToken: accessToken(user),
    refreshToken: refresh
  };
};
export const register = async (req, res) => {
  invalid(req);
  const {
    name,
    email,
    password,
    eventType
  } = req.body;
  if (await User.exists({
    email: email.toLowerCase()
  })) throw new ApiError(409, "Email is already registered");
  const user = new User({
    name,
    email,
    eventType
  });
  await user.setPassword(password);
  res.status(201).json({
    success: true,
    message: "Account created",
    data: await payload(user)
  });
};
export const login = async (req, res) => {
  invalid(req);
  const user = await User.findOne({
    email: req.body.email.toLowerCase()
  }).select("+passwordHash +refreshTokens");
  if (!user || !user.passwordHash || !(await user.verifyPassword(req.body.password))) throw new ApiError(401, "Invalid email or password");
  if (!user.isActive) throw new ApiError(403, "Account is inactive");
  res.json({
    success: true,
    message: "Login successful",
    data: await payload(user)
  });
};
export const logout = async (req, res) => {
  const token = req.body.refreshToken;
  if (token) {
    const user = await User.findById(req.user.id).select("+refreshTokens");
    if (user) {
      user.refreshTokens = (user.refreshTokens || []).filter(item => item !== token);
      await user.save();
    }
  }
  res.status(204).send();
};
export const refresh = async (req, res) => {
  const token = req.body?.refreshToken;
  if (!token) throw new ApiError(401, "Session refresh token is required");
  let tokenPayload;
  try {
    tokenPayload = jwt.verify(token, process.env.JWT_REFRESH_SECRET);
  } catch {
    throw new ApiError(401, "Your session has expired. Please log in again.");
  }
  const user = await User.findById(tokenPayload.sub).select("+refreshTokens");
  if (!user || !user.isActive || !(user.refreshTokens || []).includes(token)) {
    throw new ApiError(401, "Your session is no longer valid. Please log in again.");
  }
  const nextRefreshToken = refreshToken(user);
  user.refreshTokens = [...(user.refreshTokens || []).filter(item => item !== token).slice(-4), nextRefreshToken];
  await user.save();
  res.json({
    success: true,
    data: {
      user: user.toJSON(),
      accessToken: accessToken(user),
      refreshToken: nextRefreshToken
    }
  });
};
export const me = async (req, res) => res.json({
  success: true,
  data: req.user
});
export const updateMe = async (req, res) => {
  const user = await User.findByIdAndUpdate(req.user.id, {
    $set: {
      name: req.body.name,
      eventType: req.body.eventType,
      location: req.body.location,
      profileImage: req.body.profileImage
    }
  }, {
    new: true,
    runValidators: true
  });
  res.json({
    success: true,
    data: user
  });
};
export const changePassword = async (req, res) => {
  invalid(req);
  const user = await User.findById(req.user.id).select("+passwordHash");
  if (!user.passwordHash || !(await user.verifyPassword(req.body.currentPassword))) throw new ApiError(400, "Current password is incorrect");
  await user.setPassword(req.body.newPassword);
  await user.save();
  res.json({
    success: true,
    message: "Password updated"
  });
};
