import { Router } from "express";
import { protect, authorize, optionalAuth } from "../middleware/auth.js";
import SiteContent from "../models/SiteContent.js";
import Event from "../models/Event.js";
import Gallery from "../models/Gallery.js";
import Service from "../models/Service.js";
import Cake from "../models/Cake.js";
import { ApiError } from "../utils/ApiError.js";

const router = Router();

const publicFilter = req =>
  req.user?.role === "admin" ? {} : { status: "published" };

router.get("/", optionalAuth, async (req, res) => {
  const filter = publicFilter(req);
  const items = await SiteContent.find(filter).sort("key");
  res.json({
    success: true,
    data: items,
  });
});

router.get("/:key", optionalAuth, async (req, res) => {
  const item = await SiteContent.findOne({
    key: req.params.key,
    ...publicFilter(req),
  });
  if (!item) throw new ApiError(404, "Content block not found");
  res.json({
    success: true,
    data: item,
  });
});

router.put("/:key", protect, authorize("admin"), async (req, res) => {
  const item = await SiteContent.findOneAndUpdate(
    { key: req.params.key },
    {
      key: req.params.key,
      title: req.body.title || req.params.key,
      data: req.body.data || {},
      status: req.body.status || "published",
    },
    { new: true, upsert: true, runValidators: true },
  );
  res.json({
    success: true,
    data: item,
  });
});

router.delete("/:key", protect, authorize("admin"), async (req, res) => {
  await SiteContent.deleteOne({ key: req.params.key });
  res.status(204).send();
});

const searchLimit = value => Math.min(Math.max(Number(value) || 8, 1), 20);

const cleanSearch = value =>
  String(value || "")
    .trim()
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const searchRoutes = Router();

searchRoutes.get("/", optionalAuth, async (req, res) => {
  const query = cleanSearch(req.query.q);
  if (!query) {
    return res.json({
      success: true,
      data: [],
    });
  }

  const limit = searchLimit(req.query.limit);
  const regex = new RegExp(query, "i");
  const published = publicFilter(req);

  const [events, services, cakes, gallery] = await Promise.all([
    Event.find({
      ...published,
      $or: [
        { title: regex },
        { description: regex },
        { category: regex },
        { occasion: regex },
        { tags: regex },
      ],
    })
      .sort("-featured -createdAt")
      .limit(limit),
    Service.find({
      ...published,
      $or: [
        { name: regex },
        { description: regex },
        { category: regex },
        { "metadata.features": regex },
      ],
    })
      .sort("-featured -createdAt")
      .limit(limit),
    Cake.find({
      ...published,
      $or: [
        { name: regex },
        { description: regex },
        { prompt: regex },
        { occasion: regex },
        { theme: regex },
      ],
    })
      .sort("-createdAt")
      .limit(limit),
    Gallery.find({
      ...published,
      $or: [
        { title: regex },
        { description: regex },
        { prompt: regex },
        { category: regex },
        { tags: regex },
      ],
    })
      .sort("-createdAt")
      .limit(limit),
  ]);

  const data = [
    ...events.map(item => ({
      id: item.id,
      name: item.title,
      category: "event",
      type: item.category,
      path: `/events?category=${encodeURIComponent(item.category || "all")}`,
    })),
    ...services.map(item => ({
      id: item.id,
      name: item.name,
      category: "service",
      type: item.category,
      path: `/services?category=${encodeURIComponent(item.category || "")}`,
    })),
    ...cakes.map(item => ({
      id: item.id,
      name: item.name,
      category: "cake",
      type: item.occasion || item.theme || "cake",
      path: "/cake-builder",
    })),
    ...gallery.map(item => ({
      id: item.id,
      name: item.title,
      category: "gallery",
      type: item.category,
      path: "/gallery",
    })),
  ].slice(0, limit);

  res.json({
    success: true,
    data,
  });
});

export default router;
