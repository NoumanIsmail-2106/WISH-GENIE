import { Router } from "express";
import { body } from "express-validator";
import * as auth from "../controllers/authController.js";
import { protect } from "../middleware/auth.js";
const router = Router();
router.post("/register", [body("name").trim().notEmpty(), body("email").isEmail(), body("password").isLength({
  min: 6
})], auth.register);
router.post("/login", [body("email").isEmail(), body("password").notEmpty()], auth.login);
router.post("/refresh", auth.refresh);
router.post("/logout", protect, auth.logout);
router.get("/me", protect, auth.me);
router.patch("/me", protect, auth.updateMe);
router.patch("/me/password", protect, [body("currentPassword").notEmpty(), body("newPassword").isLength({
  min: 6
})], auth.changePassword);
export default router;
