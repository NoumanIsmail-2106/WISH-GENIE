import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import morgan from "morgan";
import path from "node:path";
import authRoutes from "./routes/authRoutes.js";
import { resourceRoutes } from "./routes/resourceRoutes.js";
import planRoutes, { bookingRoutes } from "./routes/planRoutes.js";
import wishlistRoutes from "./routes/wishlistRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";
import cakeDesignRoutes from "./routes/cakeDesignRoutes.js";
import contentRoutes, { searchRoutes } from "./routes/contentRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import Event from "./models/Event.js";
import Gallery from "./models/Gallery.js";
import Service from "./models/Service.js";
import Cake from "./models/Cake.js";
import PlannerSuggestion from "./models/PlannerSuggestion.js";
import { protect, authorize } from "./middleware/auth.js";
import { imageUpload, uploadError } from "./middleware/upload.js";
import { notFound, errorHandler } from "./middleware/errors.js";
const app = express();
const configuredOrigins = (process.env.FRONTEND_URL || "http://localhost:5173").split(",").map(origin => origin.trim()).filter(Boolean);
const isLocalDevOrigin = origin => process.env.NODE_ENV !== "production" && /^https?:\/\/(localhost|127\.0\.0\.1):\d+$/i.test(origin || "");
app.use(helmet({
  crossOriginResourcePolicy: {
    policy: "cross-origin"
  }
}));
app.use(cors({
  origin(origin, callback) {
    if (!origin || configuredOrigins.includes(origin) || isLocalDevOrigin(origin)) return callback(null, true);
    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true
}));
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 200,
  standardHeaders: true
}));
app.use(express.json({
  limit: "2mb"
}));
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));
app.use("/uploads", express.static(path.resolve(process.env.UPLOAD_DIR || "uploads")));
app.get("/api/health", (_req, res) => res.json({
  success: true,
  data: {
    status: "ok"
  }
}));
app.use("/api/auth", authRoutes);
app.use("/api/events", resourceRoutes(Event, ["category", "tradition", "occasion", "status", "mode"]));
app.use("/api/gallery", resourceRoutes(Gallery, ["category", "status"]));
app.use("/api/services", resourceRoutes(Service, ["category", "status", "availability"]));
app.use("/api/cakes", resourceRoutes(Cake, ["occasion", "theme", "status"]));
app.use("/api/reviews", reviewRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/cake-designs", cakeDesignRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/plans", planRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/planner-suggestions", resourceRoutes(PlannerSuggestion, ["kind", "city", "status"]));
app.use("/api/content", contentRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/admin", adminRoutes);
app.post("/api/uploads/image", protect, authorize("admin"), imageUpload, uploadError, (req, res) => {
  if (!req.file) return res.status(422).json({
    success: false,
    message: "Image is required",
    errors: []
  });
  res.status(201).json({
    success: true,
    data: {
      url: `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`,
      filename: req.file.filename
    }
  });
});
app.use(notFound);
app.use(errorHandler);
export default app;
