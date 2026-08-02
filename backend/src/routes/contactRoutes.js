import { Router } from "express";
import { body, validationResult } from "express-validator";
import ContactMessage from "../models/ContactMessage.js";
import { protect, authorize, optionalAuth } from "../middleware/auth.js";
import { ApiError } from "../utils/ApiError.js";
const router = Router();
const validate = req => {
  const result = validationResult(req);
  if (!result.isEmpty()) throw new ApiError(422, "Please provide valid contact details", result.array());
};
router.post("/", optionalAuth, [body("name").trim().notEmpty(), body("email").isEmail(), body("message").trim().isLength({
  min: 20,
  max: 4000
})], async (req, res) => {
  validate(req);
  const message = await ContactMessage.create({
    ...req.body,
    user: req.user?.id
  });
  res.status(201).json({
    success: true,
    data: message
  });
});
router.get("/my", protect, async (req, res) => res.json({
  success: true,
  data: await ContactMessage.find({
    user: req.user.id
  }).populate("repliedBy", "name email").sort("-createdAt")
}));
router.get("/", protect, authorize("admin"), async (_req, res) => res.json({
  success: true,
  data: await ContactMessage.find().populate("user", "name email").sort("-createdAt")
}));
router.patch("/:id", protect, authorize("admin"), async (req, res) => {
  const message = await ContactMessage.findByIdAndUpdate(req.params.id, {
    status: req.body.status
  }, {
    new: true,
    runValidators: true
  });
  if (!message) throw new ApiError(404, "Contact message not found");
  res.json({
    success: true,
    data: message
  });
});
export default router;
