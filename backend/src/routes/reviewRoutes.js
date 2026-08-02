import { Router } from "express";
import Review from "../models/Review.js";
import { protect, authorize, optionalAuth } from "../middleware/auth.js";
import { ApiError } from "../utils/ApiError.js";
const router = Router();
router.get("/", optionalAuth, async (req, res) => {
  const filter = req.user?.role === "admin" ? {} : req.user ? {
    $or: [{
      status: "approved"
    }, {
      user: req.user.id
    }]
  } : {
    status: "approved"
  };
  if (req.query.eventType) filter.eventType = req.query.eventType;
  res.json({
    success: true,
    data: await Review.find(filter).populate("user", "name profileImage").populate("adminReplyBy", "name").populate("adminLikedBy", "name").sort("-createdAt")
  });
});
router.get("/my", protect, async (req, res) => res.json({
  success: true,
  data: await Review.find({ user: req.user.id }).populate("user", "name profileImage").populate("adminReplyBy", "name").populate("adminLikedBy", "name").sort("-createdAt")
}));
router.post("/", protect, async (req, res) => {
  const review = await Review.create({
    ...req.body,
    user: req.user.id
  });
  const populated = await Review.findById(review._id)
    .populate("user", "name profileImage")
    .populate("adminReplyBy", "name")
    .populate("adminLikedBy", "name");
  res.status(201).json({
    success: true,
    data: populated
  });
});
router.patch("/:id", protect, async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review || review.user.toString() !== req.user.id && req.user.role !== "admin") throw new ApiError(404, "Review not found");
  Object.assign(review, req.body);
  await review.save();
  const populated = await Review.findById(review._id)
    .populate("user", "name profileImage")
    .populate("adminReplyBy", "name")
    .populate("adminLikedBy", "name");
  res.json({
    success: true,
    data: populated
  });
});
router.delete("/:id", protect, async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review || review.user.toString() !== req.user.id && req.user.role !== "admin") throw new ApiError(404, "Review not found");
  await review.deleteOne();
  res.status(204).send();
});
router.post("/:id/helpful", protect, async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw new ApiError(404, "Review not found");
  const id = req.user.id;
  review.helpfulBy = review.helpfulBy.map(String).includes(id) ? review.helpfulBy.filter(item => item.toString() !== id) : [...review.helpfulBy, id];
  await review.save();
  res.json({
    success: true,
    data: {
      helpfulCount: review.helpfulBy.length
    }
  });
});
router.patch("/:id/reply", protect, authorize("admin"), async (req, res) => {
  const review = await Review.findByIdAndUpdate(req.params.id, {
    adminReply: req.body.adminReply,
    adminReplyBy: req.user.id,
    adminReplyAt: new Date(),
    status: req.body.status || "approved"
  }, {
    new: true
  }).populate("user", "name profileImage").populate("adminReplyBy", "name").populate("adminLikedBy", "name");
  if (!review) throw new ApiError(404, "Review not found");
  res.json({
    success: true,
    data: review
  });
});
router.delete("/:id/reply", protect, authorize("admin"), async (req, res) => {
  const review = await Review.findByIdAndUpdate(req.params.id, {
    $unset: {
      adminReply: "",
      adminReplyBy: "",
      adminReplyAt: ""
    }
  }, {
    new: true
  }).populate("user", "name profileImage").populate("adminReplyBy", "name").populate("adminLikedBy", "name");
  if (!review) throw new ApiError(404, "Review not found");
  res.json({
    success: true,
    data: review
  });
});
export default router;
