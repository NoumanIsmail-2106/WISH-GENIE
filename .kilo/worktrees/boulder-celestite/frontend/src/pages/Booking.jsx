import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  FaCalendarAlt,
  FaCheckCircle,
  FaDownload,
  FaEnvelope,
  FaMapMarkerAlt,
  FaPhone,
  FaSpinner,
  FaUser,
} from "react-icons/fa";
import toast from "react-hot-toast";
import client from "../api/client";
import { downloadProfessionalBookingPdf } from "../utils/bookingPdf";

const servicesProgressKey = "wishgenie_services_progress";
const money = (value) => `PKR ${Number(value || 0).toLocaleString()}`;
const dateInput = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};
const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "-"
    : date.toLocaleDateString("en-PK", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};
const asArray = (value) => (Array.isArray(value) ? value : []);
const numberValue = (value) => Number(value || 0);
const compact = (values) =>
  values.filter(
    (value) => value !== undefined && value !== null && value !== "",
  );
const readJson = (storage, key, fallback = null) => {
  try {
    const value = storage?.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};
const userKeyFor = (user) => user?.id || user?._id || user?.email || "guest";
const plannerStorageKey = (prefix, user) => `${prefix}_${userKeyFor(user)}`;
const latestByDate = (items) =>
  asArray(items)
    .filter(Boolean)
    .sort((a, b) => Number(b.id || 0) - Number(a.id || 0))[0] || null;
const categoryLabels = {
  venues: "Venue",
  decor: "Decor",
  catering: "Catering",
  dressup: "Dress",
  jewellery: "Jewellery",
  footwear: "Footwear",
  makeup: "Makeup",
  henna: "Henna",
  entry: "Couple Entry",
  facial: "Facial",
  cakes: "Cake",
  dj: "DJ",
  sound: "Sound",
  "home-decor": "Home Decor",
  "home-decor-ai": "Home Decor",
  "home-decor-custom": "Home Decor",
  "home-menu-ai": "Home Menu",
  "home-menu-custom": "Home Menu",
  "discounted-pack": "Discounted Package",
  "celebration-package": "Celebration Package",
};
const bookingStatusLabels = {
  pending: "Pending Review",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  completed: "Completed",
};
const trackingStatusLabels = {
  processing: "Processing",
  shipped: "Shipped",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled",
};
const categoryOrder = [
  "venues",
  "decor",
  "home-decor",
  "home-decor-ai",
  "home-decor-custom",
  "catering",
  "home-menu-ai",
  "home-menu-custom",
  "dressup",
  "jewellery",
  "footwear",
  "makeup",
  "henna",
  "entry",
  "facial",
  "cakes",
  "dj",
  "sound",
];
const exclusiveCategories = new Set([
  "venues",
  "decor",
  "catering",
  "home-decor",
  "home-menu-ai",
  "home-menu-custom",
  "dressup",
  "cakes",
]);
const hiddenOptionKeys = new Set([
  "_id",
  "id",
  "image",
  "images",
  "url",
  "icon",
  "intro",
  "step",
  "source",
  "category",
  "price",
  "selectedPrice",
  "purchasePrice",
  "createdAt",
  "updatedAt",
]);

const collectLocalCheckoutState = (user) => {
  if (typeof window === "undefined") return {};
  const savedPlannerPlans = readJson(
    localStorage,
    plannerStorageKey("wishgenie_saved_plans", user),
    [],
  );
  return {
    savedPlan: readJson(localStorage, "wishgenie_saved_plan", null),
    servicesProgress: readJson(localStorage, servicesProgressKey, {}) || {},
    activePlanner:
      readJson(
        sessionStorage,
        plannerStorageKey("wishgenie_active_planner", user),
        {},
      ) || {},
    savedPlanner: latestByDate(savedPlannerPlans),
  };
};
const clearLocalPlanningState = (user) => {
  if (typeof window === "undefined") return;
  const exactKeys = [
    "wishgenie_saved_plan",
    servicesProgressKey,
    plannerStorageKey("wishgenie_saved_plans", user),
    plannerStorageKey("wishgenie_active_planner", user),
  ];
  exactKeys.forEach((key) => {
    try {
      localStorage.removeItem(key);
      sessionStorage.removeItem(key);
    } catch {}
  });
  try {
    Object.keys(sessionStorage)
      .filter((key) =>
        key.startsWith(
          plannerStorageKey("wishgenie_active_planner_image", user),
        ),
      )
      .forEach((key) => sessionStorage.removeItem(key));
  } catch {}
  if (window.__wishgeniePlannerImages) window.__wishgeniePlannerImages = {};
  window.dispatchEvent(new CustomEvent("wishgenie:planning-updated"));
};

const humanizeKey = (key) =>
  String(key || "")
    .replace(/([A-Z])/g, " $1")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^./, (letter) => letter.toUpperCase());

const humanizeValue = (value) => {
  if (value === true) return "Yes";
  if (value === false || value === null || value === undefined || value === "")
    return "";
  if (Array.isArray(value))
    return value.map(humanizeValue).filter(Boolean).join(", ");
  if (typeof value === "object") {
    return (
      value.name ||
      value.title ||
      value.theme ||
      value.label ||
      value.address ||
      Object.entries(value)
        .filter(
          ([key, item]) =>
            !hiddenOptionKeys.has(key) &&
            item !== false &&
            item !== null &&
            item !== undefined &&
            item !== "",
        )
        .map(([key, item]) => `${humanizeKey(key)}: ${humanizeValue(item)}`)
        .filter(Boolean)
        .join(", ")
    );
  }
  return String(value);
};

const categoryLabel = (category) =>
  categoryLabels[category] || humanizeKey(category || "Service");
const serviceName = (item) =>
  item?.name ||
  item?.title ||
  item?.theme ||
  item?.packageName ||
  item?.style?.name ||
  item?.kit?.name ||
  categoryLabel(item?.category);
const servicePrice = (item) =>
  numberValue(
    item?.selectedPrice ??
      item?.totalPayable ??
      item?.totalPrice ??
      item?.price,
  );
const isCakeItem = (item) => {
  const category = String(item?.category || "").toLowerCase();
  return (
    category === "cakes" ||
    item?.source === "cake-builder" ||
    item?.cakeDesignId ||
    Boolean(item?.customization?.prompt && item?.customization?.weight)
  );
};
const serviceKey = (item) => {
  const category = item?.category || "service";
  if (item?.id || item?._id || item?.cakeDesignId)
    return `${category}:${item.id || item._id || item.cakeDesignId}`;
  if (exclusiveCategories.has(category)) return `category:${category}`;
  return `${category}:${serviceName(item)}`;
};
const normalizeService = (item, category) => {
  if (!item) return null;
  const nextCategory = item.category || category || "service";
  const name = serviceName({
    ...item,
    category: nextCategory,
  });
  const selectedPrice = servicePrice(item);
  return {
    ...item,
    id: String(
      item.id || item._id || item.cakeDesignId || `${nextCategory}-${name}`,
    ),
    category: nextCategory,
    name,
    title: item.title || name,
    price: numberValue(item.price || selectedPrice),
    selectedPrice,
  };
};
const serviceFromPlannerItem = (item, category) => {
  if (!item) return null;
  const name = serviceName({
    ...item,
    category,
  });
  const selectedPrice = numberValue(
    item.selectedPrice ?? item.totalPrice ?? item.price,
  );
  return normalizeService(
    {
      ...item,
      id: item.id || `${category}-${name}`,
      category,
      name,
      title: name,
      selectedPrice,
      price: selectedPrice,
      customization: item,
    },
    category,
  );
};
const mergeServices = (...sources) => {
  const order = [];
  const map = new Map();
  sources
    .flatMap((source) =>
      Array.isArray(source) ? source : source ? [source] : [],
    )
    .forEach((item) => {
      const normalized = normalizeService(item);
      if (!normalized) return;
      const key = serviceKey(normalized);
      if (!map.has(key)) order.push(key);
      map.set(key, {
        ...(map.get(key) || {}),
        ...normalized,
        customization: {
          ...(map.get(key)?.customization || {}),
          ...(normalized.customization || {}),
        },
      });
    });
  return order.map((key) => map.get(key)).filter(Boolean);
};
const sortServices = (services) =>
  [...services].sort((a, b) => {
    const aIndex = categoryOrder.indexOf(a.category);
    const bIndex = categoryOrder.indexOf(b.category);
    return (aIndex === -1 ? 99 : aIndex) - (bIndex === -1 ? 99 : bIndex);
  });
const sumServices = (services) =>
  asArray(services).reduce((sum, item) => sum + servicePrice(item), 0);
const describeObject = (item) => {
  if (!item) return "";
  return compact([
    item.name || item.title || item.theme || item.packageName,
    item.description,
    item.address || item.location,
    item.capacity ? `${item.capacity} guests` : "",
    item.cuisine,
    asArray(item.items).length ? `Menu: ${item.items.join(", ")}` : "",
  ]).join(" - ");
};
const optionLinesFromObject = (object) =>
  Object.entries(object || {})
    .filter(
      ([key, value]) =>
        !hiddenOptionKeys.has(key) &&
        value !== false &&
        value !== null &&
        value !== undefined &&
        value !== "",
    )
    .map(([key, value]) => {
      const rendered = humanizeValue(value);
      return rendered ? `${humanizeKey(key)}: ${rendered}` : "";
    })
    .filter(Boolean);
const cakeDetailLines = (item) => {
  const details = item?.customization || item?.dressOptions || {};
  return compact([
    details.prompt ? `Prompt: ${details.prompt}` : "",
    details.weight ? `Weight: ${details.weight}` : "",
    details.theme ? `Theme: ${details.theme}` : "",
    details.cakeType ? `Cake type: ${details.cakeType}` : "",
    details.flavour || details.flavor
      ? `Flavour: ${details.flavour || details.flavor}`
      : "",
    details.customNotes ? `Custom notes: ${details.customNotes}` : "",
    details.userSelection ? `Selection: ${details.userSelection}` : "",
  ]);
};
const serviceDetailLines = (item) => {
  const details = [];
  if (item?.description) details.push(`Description: ${item.description}`);
  if (item?.selectedPackage)
    details.push(`Package: ${humanizeValue(item.selectedPackage)}`);
  if (item?.location || item?.address)
    details.push(`Location: ${item.location || item.address}`);
  if (item?.items?.length) details.push(`Menu: ${item.items.join(", ")}`);
  if (item?.colors?.length) details.push(`Colors: ${item.colors.join(", ")}`);
  if (item?.elements?.length)
    details.push(`Elements: ${item.elements.join(", ")}`);
  if (item?.dressOptions) {
    details.push(
      `Mode: ${item.dressOptions.fulfillment === "rent" ? "Rent" : "Purchase"}`,
    );
    details.push(`Size: ${item.dressOptions.size}`);
    details.push(`Color: ${item.dressOptions.color}`);
    details.push(`Quantity: ${item.dressOptions.quantity}`);
    if (item.dressOptions.fulfillment === "rent") {
      details.push(`Rental duration: ${item.dressOptions.rentalDuration}`);
      details.push(`Pickup method: ${item.dressOptions.pickupMethod}`);
      details.push(
        `Refundable deposit: ${money(item.dressOptions.refundableSecurityDeposit)}`,
      );
    }
  }
  if (isCakeItem(item)) details.push(...cakeDetailLines(item));
  details.push(...optionLinesFromObject(item?.customization));
  return [...new Set(details.filter(Boolean))];
};
const primaryCakeFrom = (...sources) =>
  sources
    .flatMap((source) =>
      Array.isArray(source) ? source : source ? [source] : [],
    )
    .find(isCakeItem) || null;
const bookingStatusText = (booking) =>
  booking?.status === "cancelled" || booking?.trackingStatus === "cancelled"
    ? "Cancelled"
    : bookingStatusLabels[booking?.status] ||
      trackingStatusLabels[booking?.trackingStatus] ||
      "Pending Review";
const canCancelBooking = (booking) =>
  Boolean(booking?._id) && !["cancelled", "completed"].includes(booking.status);
const dedupeRows = (rows) => {
  const seen = new Set();
  return compact(rows).filter((row) => {
    if (!row?.label || !row?.value) return false;
    const key = row.label.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

const buildSummary = (plan, localSources) => {
  const savedPlan = localSources.savedPlan || {};
  const servicesProgress = localSources.servicesProgress || {};
  const activePlanner = localSources.activePlanner || {};
  const savedPlanner = localSources.savedPlanner || {};
  const servicesEventContext = servicesProgress.eventContext || {};
  const venue =
    plan?.venue ||
    activePlanner.guidedSelectedVenue ||
    activePlanner.venueData ||
    savedPlanner.venueData ||
    savedPlan.venueData ||
    null;
  const decor =
    plan?.decor ||
    activePlanner.decorData ||
    savedPlanner.decorData ||
    savedPlan.decorData ||
    null;
  const catering =
    plan?.catering ||
    activePlanner.cateringData ||
    savedPlanner.cateringData ||
    savedPlan.cateringData ||
    null;
  const derivedServices = [
    serviceFromPlannerItem(venue, "venues"),
    serviceFromPlannerItem(
      decor,
      activePlanner.mode === "home" || savedPlan.isHome
        ? "home-decor"
        : "decor",
    ),
    serviceFromPlannerItem(catering, "catering"),
  ].filter(Boolean);
  const merged = mergeServices(
    plan?.services,
    activePlanner.selectedServices,
    savedPlanner.services,
    savedPlan.services,
    servicesEventContext.services,
    servicesProgress.selectedServices,
    servicesEventContext.cake,
    servicesProgress.cakeBuilderCake,
    derivedServices,
  );
  const explicitCake = normalizeService(
    primaryCakeFrom(
      plan?.cake,
      savedPlan.cake,
      servicesEventContext.cake,
      servicesProgress.cakeBuilderCake,
      merged,
    ),
    "cakes",
  );
  const services = explicitCake
    ? merged.filter((item) => serviceKey(item) !== serviceKey(explicitCake))
    : merged;
  const selectedItems = sortServices(mergeServices(services, explicitCake));
  const sourceTotal = numberValue(
    plan?.totalAmount ||
      savedPlan.total ||
      savedPlan.totalCost ||
      savedPlanner.totalCost,
  );
  const sourceTotalItems = plan?.totalAmount
    ? mergeServices(plan?.services, plan?.cake)
    : savedPlanner.totalCost
      ? mergeServices(savedPlanner.services, savedPlanner.cake)
      : savedPlan.total || savedPlan.totalCost
        ? mergeServices(savedPlan.services, savedPlan.cake)
        : [];
  const baseTotal = Math.max(0, sourceTotal - sumServices(sourceTotalItems));
  const totalAmount = baseTotal + sumServices(selectedItems);
  const rawTitle =
    plan?.title ||
    activePlanner.event ||
    savedPlanner.event ||
    savedPlan.event ||
    savedPlan.title;
  const title = rawTitle || "WishGenie event plan";
  const mode =
    plan?.mode ||
    activePlanner.mode ||
    savedPlanner.mode ||
    savedPlan.mode ||
    (savedPlanner.isHome || savedPlan.isHome ? "home" : "");
  const guests =
    plan?.guests ||
    activePlanner.guestCount ||
    savedPlanner.guestCount ||
    savedPlan.guestCount ||
    savedPlan.guests ||
    "";
  return {
    _id: plan?._id,
    title,
    religion:
      plan?.religion ||
      activePlanner.religion ||
      savedPlanner.religion ||
      savedPlan.religion ||
      "",
    source: plan?.source || savedPlan.source || "planner",
    mode,
    venueChoice:
      activePlanner.venueChoice ||
      savedPlanner.venueChoice ||
      savedPlan.venueChoice ||
      "",
    city: plan?.city || savedPlan.city || savedPlanner.city || "",
    country: plan?.country || savedPlan.country || savedPlanner.country || "",
    eventDate: plan?.eventDate || savedPlan.eventDate || savedPlan.date || "",
    guests,
    budget:
      plan?.budget ||
      activePlanner.budget ||
      savedPlanner.budget ||
      savedPlan.budget ||
      0,
    venue,
    decor,
    catering,
    services,
    cake: explicitCake,
    cakeSelectionMode:
      plan?.cakeSelectionMode ||
      explicitCake?.customization?.userSelection ||
      servicesProgress.cakeBuilderSelectionMode ||
      "",
    selectedItems,
    baseTotal,
    totalAmount,
    hasPlanningData: Boolean(
      rawTitle || selectedItems.length || venue || decor || catering,
    ),
  };
};
const buildFlowRows = (summary) => {
  const dress = summary.selectedItems.find(
    (item) => item.category === "dressup",
  );
  const cake = summary.cake || summary.selectedItems.find(isCakeItem);
  const menuItems = asArray(summary.catering?.items).join(", ");
  return compact([
    summary.religion
      ? { label: "Selected Religion", value: humanizeValue(summary.religion) }
      : null,
    summary.title
      ? { label: "Selected Event Type", value: summary.title }
      : null,
    summary.mode
      ? {
          label: "Home Event or Venue Event",
          value: summary.mode === "home" ? "Home Event" : "Venue Event",
        }
      : null,
    summary.venueChoice
      ? { label: "Venue Choice", value: humanizeValue(summary.venueChoice) }
      : null,
    summary.venue
      ? { label: "Selected Venue", value: describeObject(summary.venue) }
      : null,
    summary.decor
      ? { label: "Decor Selection", value: describeObject(summary.decor) }
      : null,
    summary.catering
      ? { label: "Catering Selection", value: describeObject(summary.catering) }
      : null,
    menuItems ? { label: "Menu Selection", value: menuItems } : null,
    dress
      ? {
          label: "Dress Selection",
          value: `${dress.name}${dress.dressOptions?.fulfillment ? ` - ${humanizeValue(dress.dressOptions.fulfillment)}` : ""}`,
        }
      : null,
    cake ? { label: "Cake Selection", value: cake.name } : null,
    summary.selectedItems.filter(
      (item) =>
        ![
          "venues",
          "decor",
          "home-decor",
          "home-decor-ai",
          "home-decor-custom",
          "catering",
          "home-menu-ai",
          "home-menu-custom",
          "dressup",
          "cakes",
        ].includes(item.category),
    ).length
      ? {
          label: "Additional Services",
          value: summary.selectedItems
            .filter(
              (item) =>
                ![
                  "venues",
                  "decor",
                  "home-decor",
                  "home-decor-ai",
                  "home-decor-custom",
                  "catering",
                  "home-menu-ai",
                  "home-menu-custom",
                  "dressup",
                  "cakes",
                ].includes(item.category),
            )
            .map((item) => item.name)
            .join(", "),
        }
      : null,
  ]);
};
const planPayloadFrom = (summary, form, total) => ({
  title: summary.title || "WishGenie event plan",
  religion: summary.religion,
  source: summary.source || "planner",
  mode: summary.mode || undefined,
  city: form.city || summary.city,
  country: form.country || summary.country,
  eventDate: form.eventDate || summary.eventDate || undefined,
  guests: Number(summary.guests || 0),
  budget: Number(summary.budget || total || 0),
  venue: summary.venue,
  decor: summary.decor,
  catering: summary.catering,
  services: summary.services,
  cake: summary.cake,
  cakeSelectionMode: summary.cakeSelectionMode,
  totalAmount: total,
  currentStage: "booking-summary",
  status: "saved",
  active: true,
});
const pdfServicesFrom = (services) =>
  asArray(services).map((service) => ({
    category: categoryLabel(service.category),
    name: service.name || service.title || categoryLabel(service.category),
    description: service.description,
    options: serviceDetailLines(service),
    price: service.selectedPrice || service.price,
  }));
const storedBookingPdfSummary = (booking) => {
  const plan = booking?.plan || {};
  const planning = booking?.planningSummary || {};
  const venue = booking?.venue || plan.venue || null;
  const decor = booking?.decor || plan.decor || null;
  const catering = booking?.catering || plan.catering || null;
  const services = sortServices(
    mergeServices(
      serviceFromPlannerItem(venue, "venues"),
      serviceFromPlannerItem(
        decor,
        plan.mode === "home" || planning.mode === "home"
          ? "home-decor"
          : "decor",
      ),
      serviceFromPlannerItem(catering, "catering"),
      plan.services,
      booking?.services,
      plan.cake,
      booking?.cake,
    ),
  );
  const eventRows = dedupeRows([
    ...asArray(planning.flow),
    planning.religion || plan.religion
      ? {
          label: "Selected Religion",
          value: humanizeValue(planning.religion || plan.religion),
        }
      : null,
    planning.title || plan.title
      ? { label: "Selected Event Type", value: planning.title || plan.title }
      : null,
    planning.mode || plan.mode
      ? {
          label: "Home Event or Venue Event",
          value:
            (planning.mode || plan.mode) === "home"
              ? "Home Event"
              : "Venue Event",
        }
      : null,
    planning.venueChoice
      ? { label: "Venue Choice", value: humanizeValue(planning.venueChoice) }
      : null,
    venue ? { label: "Selected Venue", value: describeObject(venue) } : null,
    decor ? { label: "Decor Selection", value: describeObject(decor) } : null,
    catering
      ? { label: "Catering Selection", value: describeObject(catering) }
      : null,
    catering?.items?.length
      ? { label: "Menu Selection", value: catering.items.join(", ") }
      : null,
    planning.guests || plan.guests
      ? {
          label: "Guest Count",
          value: `${planning.guests || plan.guests} guests`,
        }
      : null,
    plan.budget ? { label: "Budget", value: money(plan.budget) } : null,
  ]);
  return {
    bookingId: booking?.bookingId || booking?.trackingId || "Pending",
    status: bookingStatusText(booking),
    title: planning.title || plan.title || "WishGenie event booking",
    description:
      plan.description ||
      booking?.specialRequest ||
      "Complete WishGenie event booking.",
    customer: booking?.customer || {
      fullName: booking?.user?.name,
      email: booking?.user?.email,
    },
    bookingDate: booking?.createdAt,
    eventDate: booking?.eventDate || plan.eventDate,
    eventRows,
    services: pdfServicesFrom(services),
    subtotal: numberValue(booking?.subtotal || sumServices(services)),
    tax: numberValue(booking?.tax),
    total: numberValue(
      booking?.totalAmount ||
        booking?.subtotal ||
        plan.totalAmount ||
        sumServices(services),
    ),
    notes: booking?.specialRequest,
  };
};

export default function Booking() {
  const navigate = useNavigate();
  const user = useMemo(
    () => readJson(localStorage, "wishgenie_user", null),
    [],
  );
  const [localSources, setLocalSources] = useState(() =>
    collectLocalCheckoutState(user),
  );
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [booking, setBooking] = useState(null);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    phone: "",
    country: "",
    city: "",
    address: "",
    specialRequest: "",
    preferredContact: "Email",
    eventDate: "",
  });
  const summary = useMemo(
    () => buildSummary(plan, localSources),
    [plan, localSources],
  );
  const total = numberValue(summary.totalAmount);
  const flowRows = useMemo(() => buildFlowRows(summary), [summary]);

  useEffect(() => {
    if (!user?.isLoggedIn) return;
    Promise.all([client.get("/plans"), client.get("/auth/me")])
      .then(([plans, me]) => {
        const selected =
          (plans.data || []).find(
            (item) => item.active && ["saved", "draft"].includes(item.status),
          ) || null;
        setPlan(selected);
        const local = collectLocalCheckoutState(user);
        setLocalSources(local);
        const draftSummary = buildSummary(selected, local);
        const account = me.data || user;
        setForm((current) => ({
          ...current,
          fullName: account.name || "",
          email: account.email || "",
          country: account.location?.country || draftSummary.country || "",
          city: account.location?.city || draftSummary.city || "",
          eventDate: dateInput(draftSummary.eventDate),
        }));
      })
      .catch(() => toast.error("We could not load your planning summary."))
      .finally(() => setLoading(false));
  }, [user]);

  useEffect(() => {
    setForm((current) => ({
      ...current,
      country: current.country || summary.country || "",
      city: current.city || summary.city || "",
      eventDate: current.eventDate || dateInput(summary.eventDate),
    }));
  }, [summary.country, summary.city, summary.eventDate]);

  const ensureSyncedPlan = async () => {
    const payload = planPayloadFrom(summary, form, total);
    if (summary._id) {
      const updated = await client.patch(`/plans/${summary._id}`, payload);
      setPlan(updated.data);
      return updated.data;
    }
    try {
      const created = await client.post("/plans", payload);
      setPlan(created.data);
      return created.data;
    } catch (error) {
      if (error.status !== 409) throw error;
      const refreshed = await client.get("/plans");
      const selected =
        (refreshed.data || []).find(
          (item) => item.active && ["saved", "draft"].includes(item.status),
        ) || null;
      if (!selected?._id) throw error;
      const updated = await client.patch(`/plans/${selected._id}`, payload);
      setPlan(updated.data);
      return updated.data;
    }
  };

  const downloadSummary = (created = booking) => {
    const bookingSummary = {
      bookingId: created?.bookingId || created?.trackingId || "Pending",
      status: bookingStatusText(created),
      title: summary.title,
      description: form.specialRequest || "Complete WishGenie event booking.",
      customer: created?.customer || {
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        address: `${form.address}, ${form.city}, ${form.country}`,
        preferredContact: form.preferredContact,
      },
      bookingDate: created?.createdAt || new Date().toISOString(),
      eventDate: created?.eventDate || form.eventDate,
      eventRows: dedupeRows([
        ...flowRows,
        {
          label: "Location",
          value: [form.city || summary.city, form.country || summary.country]
            .filter(Boolean)
            .join(", "),
        },
        summary.guests
          ? { label: "Guest Count", value: `${summary.guests} guests` }
          : null,
        summary.budget
          ? { label: "Budget", value: money(summary.budget) }
          : null,
        summary.cakeSelectionMode
          ? { label: "Cake Choice", value: summary.cakeSelectionMode }
          : null,
      ]),
      services: pdfServicesFrom(summary.selectedItems),
      subtotal: numberValue(created?.subtotal || total),
      tax: numberValue(created?.tax),
      total: numberValue(created?.totalAmount || total),
      notes: form.specialRequest,
    };
    return downloadProfessionalBookingPdf({
      summary: bookingSummary,
    });
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!summary.hasPlanningData)
      return toast.error("Please save or select an event plan before booking.");
    if (
      !form.fullName ||
      !form.email ||
      !form.phone ||
      !form.country ||
      !form.city ||
      !form.address ||
      !form.eventDate
    )
      return toast.error("Please complete every required booking detail.");
    setSubmitting(true);
    try {
      const syncedPlan = await ensureSyncedPlan();
      const response = await client.post("/bookings", {
        planId: syncedPlan?._id,
        subtotal: total,
        eventDate: form.eventDate,
        specialRequest: form.specialRequest,
        services: summary.services,
        cake: summary.cake,
        cakeSelectionMode: summary.cakeSelectionMode,
        venue: summary.venue,
        decor: summary.decor,
        catering: summary.catering,
        planningSummary: {
          title: summary.title,
          religion: summary.religion,
          mode: summary.mode,
          venueChoice: summary.venueChoice,
          guests: summary.guests,
          flow: flowRows,
        },
        customer: {
          fullName: form.fullName,
          email: form.email,
          phone: form.phone,
          address: `${form.address}, ${form.city}, ${form.country}`,
          preferredContact: form.preferredContact,
        },
      });
      setBooking(response.data);
      clearLocalPlanningState(user);
      setPlan(null);
      setLocalSources({});
      toast.success("Your WishGenie plan is booked.");
      navigate("/profile");
    } catch (error) {
      toast.error(error.message || "We could not confirm this booking.");
    } finally {
      setSubmitting(false);
    }
  };
  const cancelConfirmedBooking = async () => {
    if (
      !booking?._id ||
      !window.confirm(
        "Cancel this booking? This will update your booking status and let you start a new event plan.",
      )
    )
      return;
    setSubmitting(true);
    try {
      const response = await client.patch(`/bookings/${booking._id}/cancel`);
      setBooking(response.data);
      toast.success(
        "Booking cancelled. You can start planning a new event anytime.",
      );
    } catch (error) {
      toast.error(error.message || "We could not cancel this booking.");
    } finally {
      setSubmitting(false);
    }
  };

  const cancelPlan = async () => {
    if (
      !summary.hasPlanningData ||
      !window.confirm(
        "Cancel this incomplete plan? This will clear your current event, venue, decor, catering, cake, and service selections.",
      )
    )
      return;
    setSubmitting(true);
    try {
      if (summary._id) await client.patch(`/plans/${summary._id}/cancel`);
      clearLocalPlanningState(user);
      setPlan(null);
      setLocalSources({});
      toast.success("Your incomplete plan was cancelled.");
      navigate("/plan-event");
    } catch (error) {
      toast.error(error.message || "We could not cancel this plan.");
    } finally {
      setSubmitting(false);
    }
  };

  if (!user?.isLoggedIn) return <Navigate to="/login" replace />;
  if (loading)
    return (
      <div className="grid min-h-screen place-items-center bg-[#fffaf8] pt-24">
        <FaSpinner className="animate-spin text-3xl text-maroon" />
      </div>
    );
  if (booking)
    return (
      <div className="min-h-screen bg-[#fffaf8] pb-16 pt-28">
        <main className="mx-auto max-w-2xl px-5">
          <section className="rounded-t-[3rem] rounded-br-[3rem] border-2 border-gold bg-white/80 p-8 text-center shadow-[0_18px_45px_rgba(139,42,92,.12)]">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-gold/15 text-3xl text-maroon">
              <FaCheckCircle />
            </span>
            <p className="mt-5 text-xs font-semibold uppercase tracking-[.16em] text-maroon">
              {booking.status === "cancelled"
                ? "Booking cancelled"
                : "Booking confirmed"}
            </p>
            <h1 className="mt-1 font-berkshire text-3xl text-text-dark">
              {booking.status === "cancelled"
                ? "Your Booking Has Been Cancelled"
                : "Your WishGenie Plan Is Booked"}
            </h1>
            <p className="mt-3 text-sm text-text-soft">
              Booking ID:{" "}
              <b className="text-maroon">
                {booking.bookingId || booking.trackingId}
              </b>
            </p>
            <p className="mt-1 text-sm text-text-soft">
              Status:{" "}
              <b>
                {booking.status === "cancelled"
                  ? "Cancelled"
                  : "Pending Review"}
              </b>
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <button
                onClick={() => navigate("/dashboard")}
                className="rounded-full border-2 border-gold bg-maroon px-5 py-2.5 text-sm font-semibold text-white"
              >
                Go to Dashboard
              </button>
              <button
                onClick={() => navigate("/plan-event")}
                className="rounded-full border-2 border-gold bg-gold/15 px-5 py-2.5 text-sm font-semibold text-maroon"
              >
                <FaCalendarAlt className="mr-2 inline" />
                Continue Event
              </button>
              <button
                onClick={() => downloadSummary()}
                className="rounded-full border-2 border-maroon px-5 py-2.5 text-sm font-semibold text-maroon"
              >
                <FaDownload className="mr-2 inline" />
                Download PDF
              </button>
              {booking.status !== "cancelled" && (
                <button
                  disabled={submitting}
                  onClick={cancelConfirmedBooking}
                  className="rounded-full border-2 border-red-200 px-5 py-2.5 text-sm font-semibold text-red-700 disabled:opacity-60"
                >
                  {submitting ? "Cancelling..." : "Cancel Booking"}
                </button>
              )}
            </div>
          </section>
        </main>
      </div>
    );

  return (
    <div className="min-h-screen bg-[#fffaf8] pb-16 pt-28">
      <main className="mx-auto max-w-6xl px-5">
        <header className="mb-7 text-center">
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-maroon">
            Final step
          </p>
          <h1 className="font-berkshire text-3xl text-text-dark">
            Confirm Your Booking
          </h1>
          <p className="mt-2 text-sm text-text-soft">
            Review your complete planning journey before checkout.
          </p>
          <button
            type="button"
            onClick={() => navigate("/plan-event")}
            className="mt-5 inline-flex items-center justify-center gap-2 rounded-full border-2 border-gold bg-white/80 px-5 py-2.5 text-sm font-semibold text-maroon shadow-[0_10px_24px_rgba(139,42,92,.12)] transition hover:-translate-y-0.5 hover:bg-gold/15"
          >
            <FaCalendarAlt />
            Continue Event
          </button>
          {summary.hasPlanningData && (
            <button
              type="button"
              disabled={submitting}
              onClick={cancelPlan}
              className="ml-3 mt-5 inline-flex items-center justify-center gap-2 rounded-full border-2 border-red-200 bg-white/80 px-5 py-2.5 text-sm font-semibold text-red-700 shadow-[0_10px_24px_rgba(139,42,92,.08)] transition hover:-translate-y-0.5 hover:bg-red-50 disabled:opacity-60"
            >
              Cancel Plan
            </button>
          )}
        </header>
        {!summary.hasPlanningData ? (
          <section className="rounded-2xl border border-maroon/15 bg-white p-8 text-center">
            <h2 className="font-berkshire text-2xl">No saved event plan yet</h2>
            <p className="mt-2 text-sm text-text-soft">
              Complete and save an Event Planner or Events-page plan before
              booking.
            </p>
            <Link
              to="/plan-event"
              className="mt-5 inline-flex rounded-full border-2 border-gold bg-maroon px-5 py-2.5 text-sm font-semibold text-white"
            >
              Start planning
            </Link>
          </section>
        ) : (
          <div className="grid gap-7 lg:grid-cols-2">
            <section className="space-y-5">
              <article className="rounded-2xl border border-gold/50 bg-white/75 p-6 shadow-sm">
                <h2 className="font-berkshire text-2xl">
                  <FaCheckCircle className="mr-2 inline text-gold" />
                  Complete Planning Flow
                </h2>
                <ol className="mt-4 space-y-3 text-sm">
                  {flowRows.map((row, index) => (
                    <li
                      key={row.label}
                      className="grid grid-cols-[2rem_1fr] gap-3 rounded-xl border border-maroon/10 bg-white/65 p-3"
                    >
                      <span className="grid h-7 w-7 place-items-center rounded-full bg-gold/15 text-xs font-bold text-maroon">
                        {index + 1}
                      </span>
                      <span>
                        <span className="block font-semibold text-text-dark">
                          {row.label}
                        </span>
                        <span className="mt-1 block text-text-soft">
                          {row.value}
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>
                <dl className="mt-5 space-y-3 text-sm">
                  <Row
                    label="Location"
                    value={
                      [summary.city, summary.country]
                        .filter(Boolean)
                        .join(", ") || "Not selected"
                    }
                  />
                  <Row
                    label="Guest count"
                    value={
                      summary.guests
                        ? `${summary.guests} guests`
                        : "Not selected"
                    }
                  />
                  <Row
                    label="Event date"
                    value={form.eventDate || "Not selected"}
                  />
                  {summary.cakeSelectionMode && (
                    <Row
                      label="Cake choice"
                      value={summary.cakeSelectionMode}
                    />
                  )}
                </dl>
              </article>
              <article className="rounded-2xl border border-maroon/15 bg-white p-6">
                <h2 className="font-berkshire text-2xl">
                  Selected items and services
                </h2>
                {summary.selectedItems.length ? (
                  <div className="mt-4 space-y-3">
                    {summary.selectedItems.map((service, index) => (
                      <ServiceSummary
                        key={`${service.id || service.name}-${index}`}
                        service={service}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-text-soft">
                    No additional services or cake were selected.
                  </p>
                )}
                <div className="mt-5 flex justify-between border-t-2 border-gold/50 pt-4 text-lg">
                  <b>Grand total</b>
                  <b className="text-maroon">{money(total)}</b>
                </div>
              </article>
            </section>
            <form
              onSubmit={submit}
              className="rounded-2xl border border-gold/50 bg-white/75 p-6 shadow-sm"
            >
              <h2 className="font-berkshire text-2xl">Your booking details</h2>
              <p className="mt-1 text-sm text-text-soft">
                Your name and email are prefilled from your authenticated
                profile.
              </p>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Field
                  icon={FaUser}
                  label="Full name"
                  value={form.fullName}
                  onChange={(value) =>
                    setForm({
                      ...form,
                      fullName: value,
                    })
                  }
                  required
                />
                <Field
                  icon={FaEnvelope}
                  label="Email"
                  type="email"
                  value={form.email}
                  onChange={(value) =>
                    setForm({
                      ...form,
                      email: value,
                    })
                  }
                  required
                />
                <Field
                  icon={FaPhone}
                  label="Phone"
                  value={form.phone}
                  onChange={(value) =>
                    setForm({
                      ...form,
                      phone: value,
                    })
                  }
                  required
                />
                <Field
                  icon={FaCalendarAlt}
                  label="Event date"
                  type="date"
                  value={form.eventDate}
                  onChange={(value) =>
                    setForm({
                      ...form,
                      eventDate: value,
                    })
                  }
                  required
                />
                <Field
                  icon={FaMapMarkerAlt}
                  label="Country"
                  value={form.country}
                  onChange={(value) =>
                    setForm({
                      ...form,
                      country: value,
                    })
                  }
                  required
                />
                <Field
                  icon={FaMapMarkerAlt}
                  label="City"
                  value={form.city}
                  onChange={(value) =>
                    setForm({
                      ...form,
                      city: value,
                    })
                  }
                  required
                />
              </div>
              <label className="mt-4 block text-sm font-semibold">
                Address
                <textarea
                  required
                  value={form.address}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      address: event.target.value,
                    })
                  }
                  rows="3"
                  className="mt-1.5 w-full rounded-xl border border-maroon/20 bg-white p-3 font-normal outline-none focus:border-gold"
                />
              </label>
              <label className="mt-4 block text-sm font-semibold">
                Preferred contact method
                <select
                  value={form.preferredContact}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      preferredContact: event.target.value,
                    })
                  }
                  className="mt-1.5 w-full rounded-xl border border-maroon/20 bg-white p-3 font-normal outline-none focus:border-gold"
                >
                  <option>Email</option>
                  <option>Phone</option>
                </select>
              </label>
              <label className="mt-4 block text-sm font-semibold">
                Optional notes
                <textarea
                  value={form.specialRequest}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      specialRequest: event.target.value,
                    })
                  }
                  rows="3"
                  className="mt-1.5 w-full rounded-xl border border-maroon/20 bg-white p-3 font-normal outline-none focus:border-gold"
                />
              </label>
              <button
                disabled={submitting}
                className="mt-6 w-full rounded-full border-2 border-gold bg-maroon px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <FaSpinner className="mr-2 inline animate-spin" />
                    Confirming...
                  </>
                ) : (
                  "Confirm Booking"
                )}
              </button>
            </form>
          </div>
        )}
      </main>
    </div>
  );
}

function StoredBookingsPanel({
  bookings,
  cancelingId,
  onCancel,
  onDownload,
  onPlanNew,
}) {
  if (!bookings.length) return null;
  return (
    <section className="mb-7 rounded-2xl border border-gold/50 bg-white/75 p-6 shadow-sm">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.14em] text-maroon">
            Your confirmed bookings
          </p>
          <h2 className="font-berkshire text-2xl text-text-dark">
            Booking Management
          </h2>
        </div>
        <p className="text-sm text-text-soft">
          Cancel active bookings or download the latest professional PDF
          summary.
        </p>
      </div>
      <div className="mt-5 grid gap-3 lg:grid-cols-2">
        {bookings.map((item) => (
          <StoredBookingCard
            key={item._id}
            booking={item}
            canceling={cancelingId === item._id}
            onCancel={onCancel}
            onDownload={onDownload}
            onPlanNew={onPlanNew}
          />
        ))}
      </div>
    </section>
  );
}

function StoredBookingCard({
  booking,
  canceling,
  onCancel,
  onDownload,
  onPlanNew,
}) {
  const summary = storedBookingPdfSummary(booking);
  const status = bookingStatusText(booking);
  const isCancelled = status === "Cancelled";
  return (
    <article className="rounded-2xl border border-maroon/15 bg-white p-4 text-sm shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-maroon">
            Booking ID
          </p>
          <h3 className="font-berkshire text-xl text-text-dark">
            {summary.bookingId}
          </h3>
          <p className="mt-1 text-text-soft">{summary.title}</p>
        </div>
        <span
          className={`rounded-full border px-3 py-1 text-xs font-semibold ${isCancelled ? "border-red-200 bg-red-50 text-red-700" : "border-gold/60 bg-gold/15 text-maroon"}`}
        >
          {status}
        </span>
      </div>
      <dl className="mt-4 grid gap-2 text-xs text-text-soft sm:grid-cols-2">
        <Row label="Booking date" value={formatDate(summary.bookingDate)} />
        <Row label="Event date" value={formatDate(summary.eventDate)} />
        <Row
          label="Services"
          value={
            summary.services.length
              ? `${summary.services.length} selected`
              : "None stored"
          }
        />
        <Row label="Total" value={money(summary.total)} />
      </dl>
      <div className="mt-4 flex flex-wrap gap-2 border-t border-maroon/10 pt-4">
        <button
          type="button"
          onClick={() => onDownload(booking)}
          className="rounded-full border-2 border-maroon px-4 py-2 text-xs font-semibold text-maroon"
        >
          <FaDownload className="mr-1 inline" />
          Download PDF
        </button>
        {canCancelBooking(booking) ? (
          <button
            type="button"
            disabled={canceling}
            onClick={() => onCancel(booking)}
            className="rounded-full border-2 border-red-200 px-4 py-2 text-xs font-semibold text-red-700 disabled:opacity-60"
          >
            {canceling ? (
              <>
                <FaSpinner className="mr-1 inline animate-spin" />
                Cancelling
              </>
            ) : (
              "Cancel Booking"
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={onPlanNew}
            className="rounded-full border-2 border-gold bg-gold/15 px-4 py-2 text-xs font-semibold text-maroon"
          >
            Plan New Event
          </button>
        )}
      </div>
    </article>
  );
}

function ServiceSummary({ service }) {
  const details = serviceDetailLines(service);
  return (
    <article className="rounded-xl border border-maroon/10 bg-white/70 p-4 text-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-maroon">
            {categoryLabel(service.category)}
          </p>
          <h3 className="mt-1 font-semibold text-text-dark">
            {service.name || service.category || "Service"}
          </h3>
        </div>
        <b className="shrink-0 text-maroon">
          {money(service.selectedPrice || service.price)}
        </b>
      </div>
      {details.length > 0 && (
        <ul className="mt-3 space-y-1 text-xs leading-5 text-text-soft">
          {details.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
    </article>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-4 border-b border-maroon/10 pb-2">
      <dt className="text-text-soft">{label}</dt>
      <dd className="text-right font-semibold">{value}</dd>
    </div>
  );
}

function Field({
  icon: Icon,
  label,
  type = "text",
  value,
  onChange,
  required,
}) {
  return (
    <label className="block text-sm font-semibold">
      {label}
      <span className="float-right text-gold">
        <Icon />
      </span>
      <input
        required={required}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 w-full rounded-xl border border-maroon/20 bg-white p-3 font-normal outline-none focus:border-gold"
      />
    </label>
  );
}
