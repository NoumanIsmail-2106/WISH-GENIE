import fs from "node:fs";
import path from "node:path";
import multer from "multer";
import { ApiError } from "../utils/ApiError.js";
const dir = path.resolve(process.env.UPLOAD_DIR || "uploads");
fs.mkdirSync(dir, {
  recursive: true
});
const storage = multer.diskStorage({
  destination: dir,
  filename: (_req, file, done) => done(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname).toLowerCase()}`)
});
const upload = multer({
  storage,
  limits: {
    fileSize: Number(process.env.MAX_FILE_SIZE_MB || 5) * 1024 * 1024
  },
  fileFilter: (_req, file, done) => done(null, /^image\/(jpeg|png|webp|gif)$/.test(file.mimetype))
});
export const imageUpload = upload.single("image");
export const uploadError = (error, _req, _res, next) => next(error instanceof multer.MulterError ? new ApiError(422, error.message) : error);
