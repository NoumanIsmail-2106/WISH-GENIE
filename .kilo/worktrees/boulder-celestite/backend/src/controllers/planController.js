import SavedPlan from "../models/SavedPlan.js";
import Booking from "../models/Booking.js";
import { ApiError } from "../utils/ApiError.js";
const eventKeyFor = title => String(title || "event").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const generateBookingId = async () => {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const id = `WG-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const exists = await Booking.exists({
      $or: [{
        bookingId: id
      }, {
        trackingId: id
      }]
    });
    if (!exists) return id;
  }
  throw new ApiError(500, "Could not generate a unique booking ID. Please try again.");
};
export const listPlans = async (req, res) => res.json({
  success: true,
  data: await SavedPlan.find({
    user: req.user.id
  }).sort("-updatedAt")
});
export const createPlan = async (req, res) => {
  const eventKey = req.body.eventKey || eventKeyFor(req.body.title);
  const activePlan = await SavedPlan.findOne({
    user: req.user.id,
    active: true,
    status: {
      $in: ["draft", "saved"]
    }
  });
  if (activePlan) throw new ApiError(409, "You already have an active event plan. Continue it or replace it before starting another one.");
  const plan = await SavedPlan.create({
    ...req.body,
    eventKey,
    active: true,
    user: req.user.id
  });
  res.status(201).json({
    success: true,
    data: plan
  });
};
export const updatePlan = async (req, res) => {
  const plan = await SavedPlan.findOneAndUpdate({
    _id: req.params.id,
    user: req.user.id
  }, req.body, {
    new: true,
    runValidators: true
  });
  if (!plan) throw new ApiError(404, "Plan not found");
  res.json({
    success: true,
    data: plan
  });
};
export const deletePlan = async (req, res) => {
  const plan = await SavedPlan.findOneAndDelete({
    _id: req.params.id,
    user: req.user.id
  });
  if (!plan) throw new ApiError(404, "Plan not found");
  res.status(204).send();
};
export const createBooking = async (req, res) => {
  const plan = req.body.planId ? await SavedPlan.findOne({
    _id: req.body.planId,
    user: req.user.id
  }) : null;
  const subtotal = Number(req.body.subtotal ?? plan?.totalAmount ?? 0);
  const services = Array.isArray(req.body.services) ? req.body.services : plan?.services || [];
  const cake = req.body.cake ?? plan?.cake;
  const cakeSelectionMode = req.body.cakeSelectionMode ?? plan?.cakeSelectionMode;
  const bookingId = await generateBookingId();
  const booking = await Booking.create({
    user: req.user.id,
    plan: plan?.id,
    customer: req.body.customer,
    eventDate: req.body.eventDate,
    specialRequest: req.body.specialRequest,
    planningSummary: req.body.planningSummary,
    venue: req.body.venue ?? plan?.venue,
    decor: req.body.decor ?? plan?.decor,
    catering: req.body.catering ?? plan?.catering,
    services,
    cake,
    cakeSelectionMode,
    subtotal,
    tax: Math.round(subtotal * 0.18),
    totalAmount: Math.round(subtotal * 1.18),
    bookingId,
    trackingId: bookingId,
    currentLocation: "Order confirmed",
    estimatedDeliveryAt: req.body.estimatedDeliveryAt || req.body.eventDate,
    rentalDetails: services.filter(service => service?.dressOptions?.fulfillment === "rent").map(service => ({
      serviceId: service.id,
      name: service.name,
      ...service.dressOptions
    }))
  });
  if (plan) {
    await SavedPlan.updateOne({
      _id: plan._id,
      user: req.user.id
    }, {
      $set: {
        active: false,
        status: "archived",
        currentStage: "booked"
      }
    });
  }
  res.status(201).json({
    success: true,
    data: booking
  });
};
export const listBookings = async (req, res) => {
  const filter = req.user.role === "admin" ? {} : {
    user: req.user.id
  };
  res.json({
    success: true,
    data: await Booking.find(filter).populate("user", "name email").populate("plan").sort("-createdAt")
  });
};
export const updateBooking = async (req, res) => {
  const filter = req.user.role === "admin" ? {
    _id: req.params.id
  } : {
    _id: req.params.id,
    user: req.user.id
  };
  const booking = await Booking.findOneAndUpdate(filter, req.body, {
    new: true,
    runValidators: true
  });
  if (!booking) throw new ApiError(404, "Booking not found");
  if (booking.status === "completed" && booking.plan) await SavedPlan.updateOne({
    _id: booking.plan,
    user: booking.user
  }, {
    $set: {
      active: false,
      status: "archived"
    }
  });
  res.json({
    success: true,
    data: booking
  });
};
export const cancelBooking = async (req, res) => {
  const booking = await Booking.findOne({
    _id: req.params.id,
    user: req.user.id
  });
  if (!booking) throw new ApiError(404, "Booking not found");
  if (booking.status === "completed") throw new ApiError(400, "Completed bookings cannot be cancelled.");
  booking.status = "cancelled";
  booking.trackingStatus = "cancelled";
  booking.currentLocation = "Booking cancelled";
  await booking.save();
  if (booking.plan) await SavedPlan.updateOne({
    _id: booking.plan,
    user: req.user.id
  }, {
    $set: {
      active: false,
      status: "archived"
    }
  });
  res.json({
    success: true,
    data: booking
  });
};
export const cancelPlan = async (req, res) => {
  const plan = await SavedPlan.findOneAndUpdate({
    _id: req.params.id,
    user: req.user.id,
    status: {
      $in: ["draft", "saved"]
    }
  }, {
    $set: {
      active: false,
      status: "discarded",
      currentStage: "cancelled"
    }
  }, {
    new: true,
    runValidators: true
  });
  if (!plan) throw new ApiError(404, "Active plan not found");
  res.json({
    success: true,
    data: plan
  });
};
export const trackBooking = async (req, res) => {
  const booking = await Booking.findOne({
    user: req.user.id,
    $or: [{
      trackingId: req.params.trackingId
    }, {
      bookingId: req.params.trackingId
    }]
  });
  if (!booking) throw new ApiError(404, "Tracking ID not found");
  res.json({
    success: true,
    data: booking
  });
};
