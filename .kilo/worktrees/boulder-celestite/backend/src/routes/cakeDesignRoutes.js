import { Router } from "express";
import rateLimit from "express-rate-limit";
import { optionalAuth, protect } from "../middleware/auth.js";
import * as cakeDesign from "../controllers/cakeDesignController.js";

const router = Router();

router.get("/", optionalAuth, cakeDesign.listGeneratedCakeDesigns);
router.post("/generate", protect, rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.CAKE_AI_RATE_LIMIT || 30),
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many cake generation requests. Please wait a few minutes and try again."
  }
}), cakeDesign.generateCakeDesign);
router.post("/:id/select", protect, cakeDesign.selectCakeDesign);

export default router;
