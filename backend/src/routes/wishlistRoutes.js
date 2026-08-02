import { Router } from "express";
import Wishlist from "../models/Wishlist.js";
import { protect } from "../middleware/auth.js";
const router = Router();
router.use(protect);
router.get("/", async (req, res) => {
  const entries = await Wishlist.find({
    user: req.user.id
  });
  const data = {
    events: [],
    services: [],
    cakes: []
  };
  entries.forEach(entry => data[entry.type].push({
    id: entry.itemId,
    ...entry.metadata,
    savedAt: entry.createdAt,
    wishlistId: entry.id
  }));
  res.json({
    success: true,
    data
  });
});
router.post("/", async (req, res) => {
  const entry = await Wishlist.findOneAndUpdate({
    user: req.user.id,
    type: req.body.type,
    itemId: req.body.itemId
  }, {
    metadata: req.body.metadata || {}
  }, {
    new: true,
    upsert: true,
    runValidators: true
  });
  res.status(201).json({
    success: true,
    data: entry
  });
});
router.delete("/:type/:itemId", async (req, res) => {
  await Wishlist.deleteOne({
    user: req.user.id,
    type: req.params.type,
    itemId: req.params.itemId
  });
  res.status(204).send();
});
router.delete("/", async (req, res) => {
  await Wishlist.deleteMany({
    user: req.user.id
  });
  res.status(204).send();
});
export default router;
