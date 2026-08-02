import { Router } from "express";
import Booking from "../models/Booking.js";
import Cake from "../models/Cake.js";
import ContactMessage from "../models/ContactMessage.js";
import Event from "../models/Event.js";
import Gallery from "../models/Gallery.js";
import PlannerSuggestion from "../models/PlannerSuggestion.js";
import Review from "../models/Review.js";
import SavedPlan from "../models/SavedPlan.js";
import Service from "../models/Service.js";
import SiteContent from "../models/SiteContent.js";
import User from "../models/User.js";
import Wishlist from "../models/Wishlist.js";
import { protect, authorize } from "../middleware/auth.js";
import { ApiError } from "../utils/ApiError.js";

const router = Router();
router.use(protect, authorize("admin"));

const escapeRegex = value => String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const paging = req => {
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 25), 1), 500);
  return { page, limit, skip: (page - 1) * limit };
};
const meta = (page, limit, total) => ({
  page,
  limit,
  total,
  pages: Math.max(Math.ceil(total / limit), 1)
});
const safeSort = (value, fallback = "-createdAt") => String(value || fallback).replace(/,/g, " ");
const daySeries = Model => {
  const since = new Date();
  since.setDate(since.getDate() - 30);
  return Model.aggregate([
    { $match: { createdAt: { $gte: since } } },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
        value: { $sum: 1 }
      }
    },
    { $sort: { _id: 1 } }
  ]);
};
const countBy = (Model, field, match = {}) => Model.aggregate([
  { $match: match },
  { $group: { _id: `$${field}`, value: { $sum: 1 } } },
  { $sort: { value: -1 } }
]);
const firstArrayCount = result => result?.[0]?.value || 0;
const userLabel = user => user ? `${user.name || "User"} ${user.email || ""}` : "";

router.get("/dashboard", async (_req, res) => {
  const since = new Date();
  since.setDate(since.getDate() - 30);
  const [
    users,
    newUsers,
    activeUsers,
    events,
    publishedEvents,
    services,
    publishedServices,
    galleryItems,
    siteContent,
    reviews,
    pendingReviews,
    contactMessages,
    unreadMessages,
    wishlistItems,
    bookings,
    pendingBookings,
    confirmedBookings,
    cancelledBookings,
    completedBookings,
    plans,
    savedPlans,
    generatedAIEventPlans,
    homeEvents,
    venueEvents,
    plannerSuggestions,
    cakeOrders,
    aiCakes,
    recentUsers,
    recentMessages,
    recentPlans,
    registrations,
    bookingsOverTime,
    popularEvents,
    selectedServices,
    bookingStatuses,
    planModes,
    serviceCategories,
    galleryCategories
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ createdAt: { $gte: since } }),
    User.countDocuments({ isActive: true }),
    Event.countDocuments(),
    Event.countDocuments({ status: "published" }),
    Service.countDocuments(),
    Service.countDocuments({ status: "published" }),
    Gallery.countDocuments(),
    SiteContent.countDocuments(),
    Review.countDocuments(),
    Review.countDocuments({ status: "pending" }),
    ContactMessage.countDocuments(),
    ContactMessage.countDocuments({ status: "new" }),
    Wishlist.countDocuments(),
    Booking.countDocuments(),
    Booking.countDocuments({ status: "pending" }),
    Booking.countDocuments({ status: "confirmed" }),
    Booking.countDocuments({ status: "cancelled" }),
    Booking.countDocuments({ status: "completed" }),
    SavedPlan.countDocuments(),
    SavedPlan.countDocuments({ status: "saved" }),
    SavedPlan.countDocuments({ source: "planner" }),
    SavedPlan.countDocuments({ mode: "home" }),
    SavedPlan.countDocuments({ mode: "venue" }),
    PlannerSuggestion.countDocuments(),
    Booking.countDocuments({ cake: { $exists: true, $ne: null } }),
    Cake.countDocuments({ source: { $in: ["ai", "ai-generated", "user-generated"] } }),
    User.find().sort("-createdAt").limit(8).select("name email role isActive lastLoginAt createdAt"),
    ContactMessage.find().populate("user", "name email").sort("-createdAt").limit(5),
    SavedPlan.find().populate("user", "name email").sort("-updatedAt").limit(5),
    daySeries(User),
    daySeries(Booking),
    countBy(Event, "category").then(items => items.slice(0, 6)),
    SavedPlan.aggregate([
      { $unwind: "$services" },
      { $group: { _id: "$services.category", value: { $sum: 1 } } },
      { $sort: { value: -1 } },
      { $limit: 8 }
    ]),
    countBy(Booking, "status"),
    countBy(SavedPlan, "mode"),
    countBy(Service, "category"),
    countBy(Gallery, "category")
  ]);

  res.json({
    success: true,
    data: {
      counts: {
        users,
        newUsers,
        existingUsers: Math.max(users - newUsers, 0),
        activeUsers,
        events,
        publishedEvents,
        services,
        publishedServices,
        galleryItems,
        siteContent,
        reviews,
        pendingReviews,
        contactMessages,
        unreadMessages,
        wishlistItems,
        bookings,
        orders: bookings,
        pendingBookings,
        confirmedBookings,
        cancelledBookings,
        completedBookings,
        plans,
        savedPlans,
        generatedAIEventPlans,
        eventsCreatedThroughPlanner: generatedAIEventPlans,
        homeEvents,
        venueEvents,
        plannerSuggestions,
        cakeOrders,
        aiCakes,
        eventCards: events,
        serviceCards: services
      },
      recentUsers,
      recentMessages,
      recentPlans,
      analytics: {
        registrations,
        bookingsOverTime,
        popularEvents,
        selectedServices,
        bookingStatuses,
        planModes,
        serviceCategories,
        galleryCategories
      }
    }
  });
});

router.get("/users", async (req, res) => {
  const { page, limit, skip } = paging(req);
  const filter = {};
  if (req.query.search) {
    const term = new RegExp(escapeRegex(req.query.search), "i");
    filter.$or = [{ name: term }, { email: term }, { eventType: term }];
  }
  if (req.query.role) filter.role = req.query.role;
  if (req.query.active) filter.isActive = req.query.active === "true";
  const sort = safeSort(req.query.sort);
  const [users, total] = await Promise.all([
    User.find(filter).select("-passwordHash -refreshTokens").sort(sort).skip(skip).limit(limit),
    User.countDocuments(filter)
  ]);
  const ids = users.map(user => user._id);
  const [bookingCounts, planCounts, reviewCounts, cakeCounts, serviceSelections] = await Promise.all([
    Booking.aggregate([{ $match: { user: { $in: ids } } }, { $group: { _id: "$user", value: { $sum: 1 } } }]),
    SavedPlan.aggregate([
      { $match: { user: { $in: ids } } },
      {
        $project: {
          user: 1,
          servicesCount: { $size: { $ifNull: ["$services", []] } }
        }
      },
      { $group: { _id: "$user", plans: { $sum: 1 }, services: { $sum: "$servicesCount" } } }
    ]),
    Review.aggregate([{ $match: { user: { $in: ids } } }, { $group: { _id: "$user", value: { $sum: 1 } } }]),
    Cake.aggregate([{ $match: { $or: [{ createdBy: { $in: ids } }, { selectedBy: { $in: ids } }] } }, { $group: { _id: { $ifNull: ["$createdBy", "$selectedBy"] }, value: { $sum: 1 } } }]),
    SavedPlan.aggregate([
      { $match: { user: { $in: ids } } },
      { $unwind: "$services" },
      { $group: { _id: "$user", names: { $addToSet: { $ifNull: ["$services.name", "$services.title"] } } } }
    ])
  ]);
  const toMap = (items, key = "value") => new Map(items.map(item => [String(item._id), item[key] || 0]));
  const bookingsByUser = toMap(bookingCounts);
  const plansByUser = new Map(planCounts.map(item => [String(item._id), item]));
  const reviewsByUser = toMap(reviewCounts);
  const cakesByUser = toMap(cakeCounts);
  const servicesByUser = new Map(serviceSelections.map(item => [String(item._id), item.names.filter(Boolean).slice(0, 8)]));

  res.json({
    success: true,
    data: users.map(user => {
      const id = String(user._id);
      const plan = plansByUser.get(id) || {};
      return {
        ...user.toObject(),
        bookingCount: bookingsByUser.get(id) || 0,
        savedPlanCount: plan.plans || 0,
        eventsPlannedCount: plan.plans || 0,
        selectedServicesCount: plan.services || 0,
        selectedServices: servicesByUser.get(id) || [],
        cakeOrdersCount: cakesByUser.get(id) || 0,
        reviewsCount: reviewsByUser.get(id) || 0
      };
    }),
    meta: meta(page, limit, total)
  });
});

router.get("/users/:id", async (req, res) => {
  const user = await User.findById(req.params.id).select("-passwordHash -refreshTokens");
  if (!user) throw new ApiError(404, "User not found");
  const [bookings, plans, reviews, cakes] = await Promise.all([
    Booking.find({ user: user._id }).populate("plan").sort("-createdAt").limit(25),
    SavedPlan.find({ user: user._id }).populate("event").sort("-updatedAt").limit(25),
    Review.find({ user: user._id }).sort("-createdAt").limit(25),
    Cake.find({ $or: [{ createdBy: user._id }, { selectedBy: user._id }] }).sort("-createdAt").limit(25)
  ]);
  res.json({
    success: true,
    data: { user, bookings, plans, reviews, cakes }
  });
});

router.patch("/users/:id", async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, {
    role: req.body.role,
    isActive: req.body.isActive,
    eventType: req.body.eventType,
    profileImage: req.body.profileImage,
    location: req.body.location
  }, { new: true, runValidators: true }).select("-passwordHash -refreshTokens");
  if (!user) throw new ApiError(404, "User not found");
  res.json({ success: true, data: user });
});

router.get("/plans", async (req, res) => {
  const { page, limit, skip } = paging(req);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.mode) filter.mode = req.query.mode;
  if (req.query.source) filter.source = req.query.source;
  if (req.query.search) {
    const term = new RegExp(escapeRegex(req.query.search), "i");
    filter.$or = [{ title: term }, { eventKey: term }, { religion: term }, { city: term }, { country: term }];
  }
  const [items, total] = await Promise.all([
    SavedPlan.find(filter).populate("user", "name email").populate("event").sort(safeSort(req.query.sort, "-updatedAt")).skip(skip).limit(limit),
    SavedPlan.countDocuments(filter)
  ]);
  res.json({ success: true, data: items, meta: meta(page, limit, total) });
});

router.get("/plans/:id", async (req, res) => {
  const plan = await SavedPlan.findById(req.params.id).populate("user", "name email").populate("event");
  if (!plan) throw new ApiError(404, "Plan not found");
  res.json({ success: true, data: plan });
});

router.patch("/plans/:id", async (req, res) => {
  const plan = await SavedPlan.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }).populate("user", "name email").populate("event");
  if (!plan) throw new ApiError(404, "Plan not found");
  res.json({ success: true, data: plan });
});

router.get("/bookings", async (req, res) => {
  const { page, limit, skip } = paging(req);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search) {
    const term = new RegExp(escapeRegex(req.query.search), "i");
    filter.$or = [
      { bookingId: term },
      { trackingId: term },
      { "customer.fullName": term },
      { "customer.email": term },
      { "customer.phone": term }
    ];
  }
  const [items, total] = await Promise.all([
    Booking.find(filter).populate("user", "name email").populate("plan").sort(safeSort(req.query.sort)).skip(skip).limit(limit),
    Booking.countDocuments(filter)
  ]);
  res.json({ success: true, data: items, meta: meta(page, limit, total) });
});

router.get("/bookings/:id", async (req, res) => {
  const booking = await Booking.findById(req.params.id).populate("user", "name email").populate("plan");
  if (!booking) throw new ApiError(404, "Booking not found");
  res.json({ success: true, data: booking });
});

router.patch("/bookings/:id", async (req, res) => {
  const booking = await Booking.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true }).populate("user", "name email").populate("plan");
  if (!booking) throw new ApiError(404, "Booking not found");
  res.json({ success: true, data: booking });
});

router.patch("/bookings/:id/cancel", async (req, res) => {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new ApiError(404, "Booking not found");
  if (booking.status === "completed") throw new ApiError(400, "Completed bookings cannot be cancelled.");
  booking.status = "cancelled";
  booking.trackingStatus = "cancelled";
  booking.currentLocation = "Booking cancelled by admin";
  await booking.save();
  if (booking.plan) {
    await SavedPlan.updateOne({ _id: booking.plan }, { $set: { active: false, status: "archived" } });
  }
  res.json({ success: true, data: await booking.populate("user", "name email") });
});

router.get("/messages", async (req, res) => {
  const { page, limit, skip } = paging(req);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search) {
    const term = new RegExp(escapeRegex(req.query.search), "i");
    filter.$or = [{ name: term }, { email: term }, { subject: term }, { message: term }, { queryType: term }];
  }
  const [items, total, counts] = await Promise.all([
    ContactMessage.find(filter).populate("user", "name email").sort(safeSort(req.query.sort)).skip(skip).limit(limit),
    ContactMessage.countDocuments(filter),
    countBy(ContactMessage, "status")
  ]);
  res.json({ success: true, data: items, meta: { ...meta(page, limit, total), counts } });
});

router.patch("/messages/:id", async (req, res) => {
  const $set = {};
  const $unset = {};
  if (req.body.status) $set.status = req.body.status;
  if (req.body.status === "read") $set.readAt = new Date();
  if (typeof req.body.adminReply === "string") {
    if (req.body.adminReply.trim()) {
      $set.adminReply = req.body.adminReply.trim();
      $set.adminReplyAt = new Date();
      $set.repliedBy = req.user.id;
      $set.status = "replied";
    } else {
      $unset.adminReply = "";
      $unset.adminReplyAt = "";
      $unset.repliedBy = "";
      if (!$set.status) $set.status = "read";
    }
  }
  const update = {};
  if (Object.keys($set).length) update.$set = $set;
  if (Object.keys($unset).length) update.$unset = $unset;
  const message = await ContactMessage.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true }).populate("user", "name email").populate("repliedBy", "name email");
  if (!message) throw new ApiError(404, "Contact message not found");
  res.json({ success: true, data: message });
});

router.delete("/messages/:id", async (req, res) => {
  const message = await ContactMessage.findByIdAndDelete(req.params.id);
  if (!message) throw new ApiError(404, "Contact message not found");
  res.status(204).send();
});

router.get("/reviews", async (req, res) => {
  const { page, limit, skip } = paging(req);
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.eventType) filter.eventType = req.query.eventType;
  if (req.query.search) {
    const term = new RegExp(escapeRegex(req.query.search), "i");
    filter.$or = [{ title: term }, { comment: term }, { eventType: term }, { targetType: term }];
  }
  const [items, total, counts] = await Promise.all([
    Review.find(filter).populate("user", "name email profileImage").populate("adminReplyBy", "name").populate("adminLikedBy", "name").sort(safeSort(req.query.sort)).skip(skip).limit(limit),
    Review.countDocuments(filter),
    countBy(Review, "status")
  ]);
  res.json({ success: true, data: items, meta: { ...meta(page, limit, total), counts } });
});

router.patch("/reviews/:id", async (req, res) => {
  const update = {};
  ["status", "featured", "title", "comment", "rating", "eventType", "targetType", "adminReply"].forEach(field => {
    if (req.body[field] !== undefined) update[field] = req.body[field];
  });
  if (typeof req.body.adminReply === "string") {
    update.adminReplyBy = req.user.id;
    update.adminReplyAt = req.body.adminReply.trim() ? new Date() : undefined;
    if (req.body.adminReply.trim() && !update.status) update.status = "approved";
  }
  if (typeof req.body.adminLikedBy !== "undefined") {
    update.adminLikedBy = req.body.adminLikedBy;
    update.adminLikedAt = req.body.adminLikedBy ? new Date() : undefined;
  }
  const review = await Review.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true }).populate("user", "name email profileImage").populate("adminReplyBy", "name").populate("adminLikedBy", "name");
  if (!review) throw new ApiError(404, "Review not found");
  res.json({ success: true, data: review });
});

router.delete("/reviews/:id/reply", async (req, res) => {
  const review = await Review.findByIdAndUpdate(req.params.id, {
    $unset: { adminReply: "", adminReplyBy: "", adminReplyAt: "" }
  }, { new: true }).populate("user", "name email profileImage");
  if (!review) throw new ApiError(404, "Review not found");
  res.json({ success: true, data: review });
});

router.post("/reviews/:id/admin-like", async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw new ApiError(404, "Review not found");
  const liked = String(review.adminLikedBy || "") !== req.user.id;
  review.adminLikedBy = liked ? req.user.id : undefined;
  review.adminLikedAt = liked ? new Date() : undefined;
  await review.save();
  await review.populate("user", "name email profileImage");
  await review.populate("adminReplyBy", "name");
  await review.populate("adminLikedBy", "name");
  res.json({ success: true, data: review });
});

export default router;
