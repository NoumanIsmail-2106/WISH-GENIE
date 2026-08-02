import { Router } from "express";
import multer from "multer";
import rateLimit from "express-rate-limit";
import path from "node:path";
import { protect } from "../middleware/auth.js";
import * as ai from "../controllers/aiController.js";
import { ApiError } from "../utils/ApiError.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: Number(process.env.AI_UPLOAD_MAX_FILE_SIZE_MB || 10) * 1024 * 1024
  }
});

const uploadError = (error, _req, _res, next) => next(error instanceof multer.MulterError ? new ApiError(422, error.message) : error);
const imageOnly = (req, res, next) => req.file && !/^image\/(png|jpe?g|webp)$/.test(req.file.mimetype) ? next(new ApiError(422, "Reference images must be PNG, JPEG, or WebP files.")) : next();
const audioOnly = (req, res, next) => {
  if (!req.file) return next();
  const extension = path.extname(req.file.originalname || "").toLowerCase();
  const supportedExtension = [".webm", ".mp3", ".wav", ".m4a", ".mp4", ".mpeg", ".mpga", ".ogg", ".flac"].includes(extension);
  const supportedMimeType = /^audio\//.test(req.file.mimetype) || req.file.mimetype === "video/webm";
  return supportedMimeType || supportedExtension ? next() : next(new ApiError(422, "Audio must be WebM, MP3, WAV, M4A, MP4, MPEG, OGG, or FLAC."));
};

const router = Router();
router.use(protect);
router.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AI_RATE_LIMIT || 120),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many AI requests. Please wait a few minutes and try again."
  }
}));
router.post("/text", ai.generateText);
router.post("/image/generate", ai.generateImage);
router.post("/image/edit", upload.single("image"), uploadError, imageOnly, ai.editImage);
router.post("/audio/transcribe", upload.single("audio"), uploadError, audioOnly, ai.transcribeAudio);
router.post("/audio/speech", ai.generateSpeech);

export default router;
