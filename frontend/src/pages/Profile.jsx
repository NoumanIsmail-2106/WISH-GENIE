import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  FaBoxOpen,
  FaCalendarAlt,
  FaCheckCircle,
  FaChevronDown,
  FaDownload,
  FaEnvelope,
  FaHeart,
  FaLock,
  FaMapMarkerAlt,
  FaPhone,
  FaSignOutAlt,
  FaSpinner,
  FaStar,
  FaTimes,
  FaTruck,
  FaUser
} from "react-icons/fa";
import toast from "react-hot-toast";
import client from "../api/client";
import { downloadProfessionalBookingPdf } from "../utils/bookingPdf";
import { listMyReviews } from "../api/catalogApi";

const money = value => `PKR ${Number(value || 0).toLocaleString()}`;
const compact = values => values.filter(value => value !== undefined && value !== null && value !== "");
const asArray = value => Array.isArray(value) ? value : [];
const numberValue = value => Number(value || 0);
const formatDate = value => {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
};
const formatDateTime = value => {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
};
const trackingStatusLabel = {
  processing: "Processing",
  shipped: "Shipped",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  cancelled: "Cancelled"
};
const bookingStatusLabel = {
  pending: "Pending Review",
  confirmed: "Confirmed",
  cancelled: "Cancelled",
  completed: "Completed"
};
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
  "celebration-package": "Celebration Package"
};
const categoryOrder = ["venues", "decor", "home-decor", "home-decor-ai", "home-decor-custom", "catering", "home-menu-ai", "home-menu-custom", "dressup", "jewellery", "footwear", "makeup", "henna", "entry", "facial", "cakes", "dj", "sound"];
const exclusiveCategories = new Set(["venues", "decor", "catering", "home-decor", "home-menu-ai", "home-menu-custom", "dressup", "cakes"]);
const hiddenOptionKeys = new Set(["_id", "id", "image", "images", "url", "icon", "intro", "step", "source", "category", "price", "selectedPrice", "purchasePrice", "createdAt", "updatedAt"]);

const humanizeKey = key => String(key || "").replace(/([A-Z])/g, " $1").replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim().replace(/^./, letter => letter.toUpperCase());
const humanizeValue = value => {
  if (value === true) return "Yes";
  if (value === false || value === null || value === undefined || value === "") return "";
  if (Array.isArray(value)) return value.map(humanizeValue).filter(Boolean).join(", ");
  if (typeof value === "object") {
    return value.name || value.title || value.theme || value.label || value.address || Object.entries(value).filter(([key, item]) => !hiddenOptionKeys.has(key) && item !== false && item !== null && item !== undefined && item !== "").map(([key, item]) => `${humanizeKey(key)}: ${humanizeValue(item)}`).filter(Boolean).join(", ");
  }
  return String(value);
};
const categoryLabel = category => categoryLabels[category] || humanizeKey(category || "Service");
const serviceImage = item => item?.image || item?.url || item?.images?.[0] || item?.customization?.image || item?.customization?.cake?.image || item?.customization?.style?.image || "";
const serviceName = item => item?.name || item?.title || item?.theme || item?.packageName || item?.style?.name || item?.kit?.name || categoryLabel(item?.category);
const servicePrice = item => numberValue(item?.selectedPrice ?? item?.totalPayable ?? item?.totalPrice ?? item?.price);
const isCakeItem = item => {
  const category = String(item?.category || "").toLowerCase();
  return category === "cakes" || item?.source === "cake-builder" || item?.cakeDesignId || Boolean(item?.customization?.prompt && item?.customization?.weight);
};
const serviceKey = item => {
  const category = item?.category || "service";
  if (item?.id || item?._id || item?.cakeDesignId) return `${category}:${item.id || item._id || item.cakeDesignId}`;
  if (exclusiveCategories.has(category)) return `category:${category}`;
  return `${category}:${serviceName(item)}`;
};
const normalizeService = (item, category) => {
  if (!item) return null;
  const nextCategory = item.category || category || "service";
  const name = serviceName({
    ...item,
    category: nextCategory
  });
  const selectedPrice = servicePrice(item);
  return {
    ...item,
    id: String(item.id || item._id || item.cakeDesignId || `${nextCategory}-${name}`),
    category: nextCategory,
    name,
    title: item.title || name,
    price: numberValue(item.price || selectedPrice),
    selectedPrice,
    image: serviceImage(item)
  };
};
const serviceFromPlannerItem = (item, category) => {
  if (!item) return null;
  const selectedPrice = numberValue(item.selectedPrice ?? item.totalPrice ?? item.price);
  return normalizeService({
    ...item,
    id: item.id || `${category}-${serviceName({ ...item, category })}`,
    category,
    name: serviceName({ ...item, category }),
    selectedPrice,
    price: selectedPrice,
    customization: item
  }, category);
};
const mergeServices = (...sources) => {
  const order = [];
  const map = new Map();
  sources.flatMap(source => Array.isArray(source) ? source : source ? [source] : []).forEach(item => {
    const normalized = normalizeService(item);
    if (!normalized) return;
    const key = serviceKey(normalized);
    if (!map.has(key)) order.push(key);
    map.set(key, {
      ...(map.get(key) || {}),
      ...normalized,
      customization: {
        ...(map.get(key)?.customization || {}),
        ...(normalized.customization || {})
      }
    });
  });
  return order.map(key => map.get(key)).filter(Boolean);
};
const sortServices = services => [...services].sort((a, b) => {
  const aIndex = categoryOrder.indexOf(a.category);
  const bIndex = categoryOrder.indexOf(b.category);
  return (aIndex === -1 ? 99 : aIndex) - (bIndex === -1 ? 99 : bIndex);
});
const describeObject = item => {
  if (!item) return "";
  return compact([item.name || item.title || item.theme || item.packageName, item.description, item.address || item.location, item.capacity ? `${item.capacity} guests` : "", item.cuisine, asArray(item.items).length ? `Menu: ${item.items.join(", ")}` : ""]).join(" - ");
};
const optionLinesFromObject = object => Object.entries(object || {}).filter(([key, value]) => !hiddenOptionKeys.has(key) && value !== false && value !== null && value !== undefined && value !== "").map(([key, value]) => {
  const rendered = humanizeValue(value);
  return rendered ? `${humanizeKey(key)}: ${rendered}` : "";
}).filter(Boolean);
const cakeDetailLines = item => {
  const details = item?.customization || {};
  return compact([details.prompt ? `Prompt: ${details.prompt}` : "", details.weight ? `Weight: ${details.weight}` : "", details.theme ? `Theme: ${details.theme}` : "", details.cakeType ? `Cake type: ${details.cakeType}` : "", details.flavour || details.flavor ? `Flavour: ${details.flavour || details.flavor}` : "", details.customNotes ? `Custom notes: ${details.customNotes}` : "", details.userSelection ? `Selection: ${details.userSelection}` : ""]);
};
const serviceDetailLines = item => {
  const details = [];
  if (item?.description) details.push(`Description: ${item.description}`);
  if (item?.selectedPackage) details.push(`Package: ${humanizeValue(item.selectedPackage)}`);
  if (item?.location || item?.address) details.push(`Location: ${item.location || item.address}`);
  if (item?.items?.length) details.push(`Menu: ${item.items.join(", ")}`);
  if (item?.colors?.length) details.push(`Colors: ${item.colors.join(", ")}`);
  if (item?.elements?.length) details.push(`Elements: ${item.elements.join(", ")}`);
  if (item?.dressOptions) {
    details.push(`Mode: ${item.dressOptions.fulfillment === "rent" ? "Rent" : "Purchase"}`);
    details.push(`Size: ${item.dressOptions.size}`);
    details.push(`Color: ${item.dressOptions.color}`);
    details.push(`Quantity: ${item.dressOptions.quantity}`);
    if (item.dressOptions.fulfillment === "rent") {
      details.push(`Rental duration: ${item.dressOptions.rentalDuration}`);
      details.push(`Pickup method: ${item.dressOptions.pickupMethod}`);
      details.push(`Refundable deposit: ${money(item.dressOptions.refundableSecurityDeposit)}`);
    }
  }
  if (isCakeItem(item)) details.push(...cakeDetailLines(item));
  details.push(...optionLinesFromObject(item?.customization));
  return [...new Set(details.filter(Boolean))];
};
const statusText = booking => booking.status === "cancelled" ? "Cancelled" : bookingStatusLabel[booking.status] || trackingStatusLabel[booking.trackingStatus] || "Pending Review";
const statusClass = booking => booking.status === "cancelled" || booking.trackingStatus === "cancelled" ? "border-red-200 bg-red-50 text-red-700" : booking.trackingStatus === "delivered" || booking.status === "completed" ? "border-green-200 bg-green-50 text-green-700" : "border-gold/60 bg-gold/15 text-maroon";
const canCancel = booking => !["cancelled", "completed"].includes(booking.status);

const summaryFromBooking = booking => {
  const plan = booking?.plan || {};
  const planning = booking?.planningSummary || {};
  const venue = booking?.venue || plan.venue || null;
  const decor = booking?.decor || plan.decor || null;
  const catering = booking?.catering || plan.catering || null;
  const services = sortServices(mergeServices(
    serviceFromPlannerItem(venue, "venues"),
    serviceFromPlannerItem(decor, plan.mode === "home" || planning.mode === "home" ? "home-decor" : "decor"),
    serviceFromPlannerItem(catering, "catering"),
    plan.services,
    booking?.services,
    plan.cake,
    booking?.cake
  ));
  const eventRows = compact([
    { label: "Event Type", value: planning.title || plan.title || plan.name || "WishGenie event" },
    planning.religion || plan.religion ? { label: "Religion", value: humanizeValue(planning.religion || plan.religion) } : null,
    planning.mode || plan.mode ? { label: "Home/Venue", value: (planning.mode || plan.mode) === "home" ? "Home Event" : "Venue Event" } : null,
    planning.venueChoice ? { label: "Venue Choice", value: humanizeValue(planning.venueChoice) } : null,
    venue ? { label: "Venue", value: describeObject(venue) } : null,
    decor ? { label: "Decor", value: describeObject(decor) } : null,
    catering ? { label: "Catering", value: describeObject(catering) } : null,
    catering?.items?.length ? { label: "Menu", value: catering.items.join(", ") } : null,
    plan.city || plan.country ? { label: "Location", value: [plan.city, plan.country].filter(Boolean).join(", ") } : null,
    planning.guests || plan.guests ? { label: "Guest Count", value: `${planning.guests || plan.guests} guests` } : null,
    plan.budget ? { label: "Budget", value: money(plan.budget) } : null
  ]);
  return {
    bookingId: booking?.bookingId || booking?.trackingId || "Assigned after confirmation",
    title: planning.title || plan.title || "WishGenie event",
    description: plan.description || booking?.specialRequest || "Complete WishGenie event booking.",
    eventRows,
    services,
    subtotal: numberValue(booking?.subtotal || services.reduce((sum, service) => sum + servicePrice(service), 0)),
    tax: numberValue(booking?.tax),
    total: numberValue(booking?.totalAmount || booking?.subtotal || plan.totalAmount),
    customer: booking?.customer || {},
    bookingDate: booking?.createdAt,
    eventDate: booking?.eventDate || plan.eventDate,
    status: statusText(booking)
  };
};

const sanitizePdf = value => String(value ?? "").replace(/[^\x20-\x7E]/g, " ").replace(/\s+/g, " ").trim();
const pdfEscape = value => sanitizePdf(value).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
const rgb = color => color.map(value => (value / 255).toFixed(3)).join(" ");
const pdfText = (x, y, value, size = 10, font = "F1", color = [45, 27, 61]) => `BT ${rgb(color)} rg /${font} ${size} Tf ${x} ${y} Td (${pdfEscape(value)}) Tj ET\n`;
const pdfRect = (x, y, width, height, color) => `q ${rgb(color)} rg ${x} ${y} ${width} ${height} re f Q\n`;
const wrapText = (value, max = 92) => {
  const words = sanitizePdf(value).split(" ");
  const lines = [];
  let line = "";
  words.forEach(word => {
    if ((line + " " + word).trim().length > max) {
      if (line) lines.push(line);
      line = word;
    } else {
      line = `${line} ${word}`.trim();
    }
  });
  if (line) lines.push(line);
  return lines.length ? lines : [""];
};
const createPdfBlob = pages => {
  const objects = [];
  objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[3] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>";
  objects[4] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>";
  const kids = [];
  pages.forEach((content, index) => {
    const contentObject = 5 + index * 2;
    const pageObject = contentObject + 1;
    kids.push(`${pageObject} 0 R`);
    objects[contentObject] = `<< /Length ${content.length} >>\nstream\n${content}\nendstream`;
    objects[pageObject] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObject} 0 R >>`;
  });
  objects[2] = `<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${pages.length} >>`;
  let body = "%PDF-1.4\n";
  const offsets = [0];
  for (let index = 1; index < objects.length; index += 1) {
    offsets[index] = body.length;
    body += `${index} 0 obj\n${objects[index]}\nendobj\n`;
  }
  const xrefAt = body.length;
  body += `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let index = 1; index < objects.length; index += 1) {
    body += `${String(offsets[index]).padStart(10, "0")} 00000 n \n`;
  }
  body += `trailer\n<< /Size ${objects.length} /Root 1 0 R >>\nstartxref\n${xrefAt}\n%%EOF`;
  return new Blob([body], {
    type: "application/pdf"
  });
};
const downloadBookingPdf = booking => {
  const summary = summaryFromBooking(booking);
  return downloadProfessionalBookingPdf({
    summary: {
      ...summary,
      services: summary.services.map(service => ({
        category: categoryLabel(service.category),
        name: service.name,
        description: service.description,
        options: serviceDetailLines(service),
        price: service.selectedPrice || service.price
      }))
    }
  });
};

export default function Profile() {
  const navigate = useNavigate();
  const user = (() => {
    try {
      return JSON.parse(localStorage.getItem("wishgenie_user") || "null");
    } catch {
      return null;
    }
  })();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("bookings");
  const [loading, setLoading] = useState(true);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [canceling, setCanceling] = useState(false);
  const [data, setData] = useState({
    bookings: [],
    wishlist: {
      events: [],
      services: [],
      cakes: []
    },
    plans: [],
    reviews: [],
    messages: []
  });
  const [trackingId, setTrackingId] = useState("");
  const [tracking, setTracking] = useState(null);
  const [trackError, setTrackError] = useState("");
  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: ""
  });
  const [message, setMessage] = useState("");
  const load = () => {
    setLoading(true);
    return Promise.all([client.get("/bookings"), client.get("/wishlist"), client.get("/plans"), listMyReviews(), client.get("/contact/my")]).then(([bookings, wishlist, plans, reviews, messages]) => setData({
      bookings: bookings.data || [],
      wishlist: wishlist.data || {
        events: [],
        services: [],
        cakes: []
      },
      plans: plans.data || [],
      reviews: reviews.data || [],
      messages: messages.data || []
    })).finally(() => setLoading(false));
  };
  useEffect(() => {
    if (user?.isLoggedIn) load().catch(() => setLoading(false));
  }, []);
  const wishItems = useMemo(() => Object.values(data.wishlist).flat(), [data.wishlist]);
  if (!user?.isLoggedIn) return <Navigate to="/login" replace />;
  if (user.role === "admin") return <Navigate to="/admin/dashboard" replace />;
  const updateBookingInState = updated => {
    setData(current => ({
      ...current,
      bookings: current.bookings.map(booking => booking._id === updated._id ? {
        ...booking,
        ...updated,
        plan: booking.plan
      } : booking)
    }));
    setSelectedBooking(current => current?._id === updated._id ? {
      ...current,
      ...updated,
      plan: current.plan
    } : current);
  };
  const track = async (id = trackingId) => {
    if (!id) return;
    setTrackError("");
    try {
      const response = await client.get(`/bookings/track/${encodeURIComponent(id)}`);
      setTracking(response.data);
      setTrackingId(id);
    } catch {
      setTracking(null);
      setTrackError("We could not find an order with that booking ID.");
    }
  };
  const confirmCancel = async () => {
    if (!cancelTarget) return;
    setCanceling(true);
    try {
      const response = await client.patch(`/bookings/${cancelTarget._id}/cancel`);
      updateBookingInState(response.data);
      setCancelTarget(null);
      toast.success("Booking cancelled. You can start planning a new event anytime.");
    } catch (error) {
      toast.error(error.message || "We could not cancel this booking.");
    } finally {
      setCanceling(false);
    }
  };
  const resetPassword = async event => {
    event.preventDefault();
    setMessage("");
    try {
      await client.patch("/auth/me/password", passwords);
      setPasswords({
        currentPassword: "",
        newPassword: ""
      });
      setMessage("Password updated successfully.");
    } catch (error) {
      setMessage(error.message || "Could not update password.");
    }
  };
  const logout = () => {
    localStorage.removeItem("wishgenie_access_token");
    localStorage.removeItem("wishgenie_refresh_token");
    localStorage.removeItem("wishgenie_user");
    localStorage.removeItem("wishgenie_wishlist");
    navigate("/login", {
      replace: true
    });
  };
  const activePlans = data.plans.filter(plan => !["completed", "archived", "discarded"].includes(plan.status));
  return <div className="min-h-screen bg-[#fffaf8] pb-16 pt-28"><main className="mx-auto max-w-6xl px-5"><header className="rounded-t-[3rem] rounded-br-[3rem] border-2 border-gold/30 bg-white/85 p-7 shadow-sm backdrop-blur-md"><div className="flex flex-wrap items-center justify-between gap-5"><div className="flex items-center gap-4"><div className="grid h-16 w-16 place-items-center rounded-full border-2 border-gold/50 bg-gradient-to-br from-maroon to-maroon-light text-2xl font-semibold text-white shadow-md shadow-maroon/20">{user.name?.charAt(0)?.toUpperCase()}</div><div><p className="text-xs font-semibold uppercase tracking-wider text-maroon">My WishGenie Profile</p><h1 className="font-berkshire text-3xl text-text-dark">{user.name}</h1><p className="text-sm text-text-soft">{user.email}</p></div></div><div className="flex flex-wrap gap-2.5"><button onClick={() => document.getElementById("settings")?.scrollIntoView({
              behavior: "smooth"
            })} className="rounded-full border-2 border-maroon/30 bg-white/80 px-4 py-2 text-sm font-semibold text-maroon transition-all hover:border-maroon hover:bg-maroon/5"><FaLock className="mr-2 inline text-gold" />Settings</button><button onClick={logout} className="rounded-full border-2 border-gold bg-gradient-to-r from-maroon to-maroon-light px-5 py-2 text-sm font-semibold text-white shadow-sm transition-all hover:shadow-md"><FaSignOutAlt className="mr-2 inline" />Logout</button></div></div></header><section className="mt-7"><button onClick={() => setOpen(!open)} className="group flex w-full items-center justify-between rounded-2xl border-2 border-gold/40 bg-gradient-to-r from-white via-[#fffdfa] to-white p-5 text-left shadow-sm backdrop-blur-sm transition-all duration-300 hover:border-gold hover:shadow-md" aria-expanded={open}><div className="flex items-center gap-3.5"><div className="grid h-10 w-10 place-items-center rounded-xl bg-gold/15 text-maroon transition-transform duration-300 group-hover:scale-105"><FaUser className="h-5 w-5 text-gold" /></div><div><span className="font-berkshire text-2xl text-text-dark">Your Dashboard</span><p className="text-xs text-text-soft">Manage your bookings, reviews, messages, and saved items</p></div></div><motion.div animate={{
              rotate: open ? 180 : 0
            }} transition={{
              duration: 0.3,
              ease: "easeInOut"
            }} className="grid h-9 w-9 place-items-center rounded-full bg-gold/10 text-gold transition-colors duration-300 group-hover:bg-gold/20"><FaChevronDown className="h-4 w-4" /></motion.div></button><AnimatePresence initial={false}>{open && <motion.div initial={{
              opacity: 0,
              height: 0,
              scale: 0.98
            }} animate={{
              opacity: 1,
              height: "auto",
              scale: 1
            }} exit={{
              opacity: 0,
              height: 0,
              scale: 0.98
            }} transition={{
              duration: 0.3,
              ease: [0.16, 1, 0.3, 1]
            }} className="overflow-hidden"><div className="mt-3 rounded-2xl border border-maroon/15 bg-white/95 p-5 shadow-sm backdrop-blur-sm"><div className="flex flex-wrap items-center gap-2 sm:gap-3 border-b border-maroon/10 pb-4">{[["bookings", "Your Bookings", FaBoxOpen], ["reviews", "My Reviews", FaStar], ["messages", "My Messages", FaEnvelope], ["wishlist", "Wishlist", FaHeart], ["cart", "Cart", FaTruck]].map(([id, label, Icon]) => <button key={id} onClick={() => setTab(id)} className={`inline-flex items-center justify-center gap-2 h-11 px-4 sm:px-5 text-xs sm:text-sm font-semibold rounded-full whitespace-nowrap transition-all duration-200 shrink-0 min-w-0 ${tab === id ? "border-2 border-gold bg-gradient-to-r from-maroon to-maroon-light text-white shadow-md shadow-maroon/20 scale-[1.02]" : "border border-maroon/20 bg-white/90 text-maroon hover:border-gold/60 hover:bg-maroon/5 hover:text-maroon-dark"}`}><Icon className={`h-4 w-4 flex-shrink-0 ${tab === id ? "text-gold" : "text-maroon/70"}`} /><span className="truncate">{label}</span></button>)}</div>{tab === "bookings" && <div className="mt-5">{loading ? <div className="grid min-h-40 place-items-center"><FaSpinner className="animate-spin text-2xl text-maroon" /></div> : data.bookings.length ? <div className="grid gap-5 lg:grid-cols-2">{data.bookings.map(booking => <BookingCard key={booking._id} booking={booking} onDetails={setSelectedBooking} onDownload={downloadBookingPdf} onCancel={setCancelTarget} onTrack={track} onPlanNew={() => navigate("/plan-event")} />)}</div> : <p className="rounded-xl border border-dashed border-maroon/20 bg-[#fffaf8]/60 p-8 text-center text-sm text-text-soft">No orders or bookings yet.</p>}</div>}{tab === "reviews" && <ReviewsPanel reviews={data.reviews} loading={loading} />}{tab === "messages" && <MessagesPanel messages={data.messages} loading={loading} />}{tab === "wishlist" && <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{wishItems.length ? wishItems.map(item => <article key={`${item.id}-${item.savedAt}`} className="rounded-xl border border-maroon/15 bg-white p-4 shadow-sm transition-all hover:border-gold/40 hover:shadow"><p className="font-semibold text-text-dark">{item.title || item.name}</p><p className="mt-1 text-sm text-text-soft">{item.category || "Saved item"}</p></article>) : <p className="col-span-full rounded-xl border border-dashed border-maroon/20 bg-[#fffaf8]/60 p-8 text-center text-sm text-text-soft">Your wishlist is empty.</p>}</div>}{tab === "cart" && <div className="mt-5">{activePlans.length ? activePlans.map(plan => <div key={plan._id} className="flex items-center justify-between border-b border-maroon/10 py-3 text-sm last:border-0"><b className="text-text-dark">{plan.title || "Incomplete event plan"}</b><span className="font-semibold text-maroon">PKR {(plan.totalAmount || 0).toLocaleString()}</span></div>) : <p className="rounded-xl border border-dashed border-maroon/20 bg-[#fffaf8]/60 p-8 text-center text-sm text-text-soft">No incomplete orders in your cart.</p>}</div>}</div></motion.div>}</AnimatePresence></section><section className="mt-7 grid gap-5 lg:grid-cols-[1.2fr_.8fr]"><div className="rounded-2xl border border-maroon/15 bg-white p-6"><h2 className="font-berkshire text-2xl">Track an order</h2><div className="mt-4 flex gap-2"><input value={trackingId} onChange={event => setTrackingId(event.target.value)} placeholder="Enter booking ID" className="min-w-0 flex-1 rounded-full border-2 border-maroon/20 px-4 py-2 text-sm focus:border-gold focus:outline-none" /><button onClick={() => track()} className="rounded-full border-2 border-gold bg-maroon px-4 py-2 text-sm font-semibold text-white">Track</button></div>{trackError && <p className="mt-3 text-sm text-red-600">{trackError}</p>}{tracking && <div className="mt-5 rounded-xl bg-gold/10 p-4 text-sm"><p><b>{statusText(tracking)}</b></p><p className="mt-2"><FaMapMarkerAlt className="mr-2 inline text-maroon" />{tracking.currentLocation || "Location will update after dispatch."}</p><p className="mt-2">Estimated delivery: {formatDate(tracking.estimatedDeliveryAt)}</p></div>}</div><form id="settings" onSubmit={resetPassword} className="rounded-2xl border border-maroon/15 bg-white p-6"><h2 className="font-berkshire text-2xl">Settings</h2><input required type="password" value={passwords.currentPassword} onChange={event => setPasswords({
            ...passwords,
            currentPassword: event.target.value
          })} placeholder="Current password" className="mt-4 w-full rounded-xl border border-maroon/20 p-3 text-sm" /><input required minLength="6" type="password" value={passwords.newPassword} onChange={event => setPasswords({
            ...passwords,
            newPassword: event.target.value
          })} placeholder="New password" className="mt-3 w-full rounded-xl border border-maroon/20 p-3 text-sm" /><button className="mt-3 rounded-full border-2 border-gold bg-maroon px-4 py-2 text-sm font-semibold text-white">Reset password</button>{message && <p className="mt-3 text-sm text-text-soft">{message}</p>}</form></section></main><AnimatePresence>{selectedBooking && <BookingDetailsModal booking={selectedBooking} onClose={() => setSelectedBooking(null)} onDownload={downloadBookingPdf} onCancel={setCancelTarget} />}{cancelTarget && <motion.div initial={{
        opacity: 0
      }} animate={{
        opacity: 1
      }} exit={{
        opacity: 0
      }} className="fixed inset-0 z-[70] grid place-items-center bg-black/60 p-4 backdrop-blur-sm"><motion.section initial={{
          opacity: 0,
          scale: 0.94,
          y: 18
        }} animate={{
          opacity: 1,
          scale: 1,
          y: 0
        }} exit={{
          opacity: 0,
          scale: 0.94,
          y: 18
        }} className="w-full max-w-md rounded-t-[2.5rem] rounded-br-[2.5rem] border-2 border-gold bg-[#fffaf8] p-6 text-center shadow-2xl"><h2 className="font-berkshire text-2xl text-text-dark">Cancel this booking?</h2><p className="mt-3 text-sm text-text-soft">This will mark booking <b className="text-maroon">{summaryFromBooking(cancelTarget).bookingId}</b> as cancelled in your account and free you to start a new event plan.</p><div className="mt-6 flex flex-col gap-3 sm:flex-row"><button disabled={canceling} onClick={() => setCancelTarget(null)} className="flex-1 rounded-full border-2 border-maroon px-5 py-2 text-sm font-semibold text-maroon disabled:opacity-60">Keep Booking</button><button disabled={canceling} onClick={confirmCancel} className="flex-1 rounded-full border-2 border-gold bg-maroon px-5 py-2 text-sm font-semibold text-white disabled:opacity-60">{canceling ? "Cancelling..." : "Cancel Booking"}</button></div></motion.section></motion.div>}</AnimatePresence></div>;
}

function MessagesPanel({ messages, loading }) {
  if (loading) return <div className="grid min-h-40 place-items-center"><FaSpinner className="animate-spin text-2xl text-maroon" /></div>;
  if (!messages.length) return <p className="mt-5 rounded-xl border border-dashed border-maroon/20 p-8 text-center text-sm text-text-soft">No support messages yet. Messages sent from the Contact page will appear here.</p>;
  return <div className="mt-5 grid gap-4 lg:grid-cols-2">{messages.map(message => <article key={message._id} className="rounded-2xl border border-maroon/15 bg-white/85 p-5 text-sm shadow-sm"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-maroon">{message.queryType || "General"}</p><h3 className="mt-1 font-semibold text-text-dark">{message.subject || "Contact message"}</h3><p className="mt-1 text-xs text-text-soft">Sent {formatDateTime(message.createdAt)}</p></div><span className={`rounded-full border px-3 py-1 text-xs font-semibold ${message.status === "replied" ? "border-green-200 bg-green-50 text-green-700" : message.status === "new" ? "border-gold/60 bg-gold/15 text-maroon" : "border-maroon/10 bg-white text-text-soft"}`}>{message.status === "replied" ? "Replied" : message.status === "read" ? "Read" : message.status === "closed" ? "Closed" : "Unread"}</span></div><p className="mt-4 rounded-xl border border-maroon/10 bg-[#fffaf8] p-3 leading-6 text-text-soft">{message.message}</p>{message.adminReply ? <div className="mt-4 rounded-xl border border-gold/40 bg-gold/10 p-3"><p className="text-xs font-semibold uppercase tracking-wide text-maroon">WishGenie Admin</p><p className="mt-2 leading-6 text-text-dark">{message.adminReply}</p><p className="mt-2 text-xs text-text-soft">Replied {formatDateTime(message.adminReplyAt)}</p></div> : <p className="mt-4 rounded-xl border border-dashed border-maroon/15 p-3 text-xs text-text-soft">No admin reply yet.</p>}</article>)}</div>;
}

function ReviewsPanel({ reviews, loading }) {
  if (loading) return <div className="grid min-h-40 place-items-center"><FaSpinner className="animate-spin text-2xl text-maroon" /></div>;
  if (!reviews.length) return <p className="mt-5 rounded-xl border border-dashed border-maroon/20 p-8 text-center text-sm text-text-soft">No reviews yet. Reviews you submit from the Reviews page will appear here.</p>;
  return <div className="mt-5 grid gap-4 lg:grid-cols-2">{reviews.map(review => <article key={review._id} className="rounded-2xl border border-maroon/15 bg-white/85 p-5 text-sm shadow-sm"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-maroon">{review.eventType || "General"}</p><h3 className="mt-1 font-semibold text-text-dark">{review.title || "My Review"}</h3><p className="mt-1 text-xs text-text-soft">Submitted {formatDateTime(review.createdAt)}</p></div><span className={`rounded-full border px-3 py-1 text-xs font-semibold ${review.status === "approved" ? "border-green-200 bg-green-50 text-green-700" : review.status === "pending" ? "border-gold/60 bg-gold/15 text-maroon" : "border-red-200 bg-red-50 text-red-700"}`}>{review.status === "approved" ? "Approved" : review.status === "pending" ? "Pending" : "Rejected"}</span></div><div className="mt-3 flex items-center gap-1 text-gold">{Array.from({ length: 5 }).map((_, i) => <FaStar key={i} className={i < review.rating ? "text-gold" : "text-gold/30"} />)}</div><p className="mt-3 rounded-xl border border-maroon/10 bg-[#fffaf8] p-3 leading-6 text-text-soft">{review.comment}</p>{review.adminReply ? <div className="mt-4 rounded-xl border border-gold/40 bg-gold/10 p-3"><p className="text-xs font-semibold uppercase tracking-wide text-maroon">WishGenie Admin {review.adminReplyBy?.name ? `(${review.adminReplyBy.name})` : ""}</p><p className="mt-2 leading-6 text-text-dark">{review.adminReply}</p><p className="mt-2 text-xs text-text-soft">Replied {formatDateTime(review.adminReplyAt)}</p></div> : <p className="mt-4 rounded-xl border border-dashed border-maroon/15 p-3 text-xs text-text-soft">No admin reply yet.</p>}{review.adminLikedBy && <div className="mt-3 flex items-center gap-2 text-xs font-semibold text-maroon"><FaHeart className="text-red-500" />WishGenie Admin liked your review{review.adminLikedAt ? ` on ${formatDateTime(review.adminLikedAt)}` : ""}</div>}</article>)}</div>;
}

function BookingCard({ booking, onDetails, onDownload, onCancel, onTrack, onPlanNew }) {
  const summary = summaryFromBooking(booking);
  const previewItems = summary.services.slice(0, 6);
  return <motion.article initial={{
    opacity: 0,
    y: 18
  }} animate={{
    opacity: 1,
    y: 0
  }} className="rounded-t-[2.5rem] rounded-br-[2.5rem] border-2 border-maroon/15 bg-white/85 p-5 shadow-sm"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-maroon">Booking ID</p><h3 className="font-berkshire text-2xl text-text-dark">{summary.bookingId}</h3><p className="mt-1 text-sm text-text-soft">{summary.title}</p></div><span className={`rounded-full border px-3 py-1 text-xs font-semibold ${statusClass(booking)}`}>{summary.status}</span></div><div className="mt-4 grid gap-2 text-xs text-text-soft sm:grid-cols-2">{summary.eventRows.slice(0, 6).map(row => <p key={row.label}><b className="text-text-dark">{row.label}:</b> {row.value}</p>)}</div>{previewItems.length > 0 && <div className="mt-4 grid gap-2">{previewItems.map(item => <ServiceMini key={serviceKey(item)} item={item} />)}{summary.services.length > previewItems.length && <p className="text-xs font-semibold text-maroon">+{summary.services.length - previewItems.length} more selected services</p>}</div>}<div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-maroon/10 pt-4"><p className="font-berkshire text-xl text-maroon">{money(summary.total)}</p><div className="flex flex-wrap gap-2"><button onClick={() => onDetails(booking)} className="rounded-full border-2 border-maroon px-4 py-2 text-xs font-semibold text-maroon">Details</button><button onClick={() => onDownload(booking)} className="rounded-full border-2 border-gold bg-gold/15 px-4 py-2 text-xs font-semibold text-maroon"><FaDownload className="mr-1 inline" />PDF</button><button disabled={!summary.bookingId} onClick={() => onTrack(summary.bookingId)} className="rounded-full border-2 border-gold bg-maroon px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">Track</button>{canCancel(booking) ? <button onClick={() => onCancel(booking)} className="rounded-full border-2 border-red-200 px-4 py-2 text-xs font-semibold text-red-700">Cancel</button> : <button onClick={onPlanNew} className="rounded-full border-2 border-gold px-4 py-2 text-xs font-semibold text-maroon">Plan New</button>}</div></div></motion.article>;
}

function ServiceMini({ item }) {
  return <div className="flex items-center gap-3 rounded-xl border border-maroon/10 bg-[#fffaf8] p-2">{item.image && <img src={item.image} alt={item.name} className="h-12 w-12 flex-none rounded-lg object-cover" />}<div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-text-dark">{item.name}</p><p className="text-xs text-text-soft">{categoryLabel(item.category)}</p></div><b className="text-xs text-maroon">{money(item.selectedPrice || item.price)}</b></div>;
}

function BookingDetailsModal({ booking, onClose, onDownload, onCancel }) {
  const summary = summaryFromBooking(booking);
  return <motion.div initial={{
    opacity: 0
  }} animate={{
    opacity: 1
  }} exit={{
    opacity: 0
  }} className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}><motion.section initial={{
      opacity: 0,
      scale: 0.95,
      y: 22
    }} animate={{
      opacity: 1,
      scale: 1,
      y: 0
    }} exit={{
      opacity: 0,
      scale: 0.95,
      y: 22
    }} onClick={event => event.stopPropagation()} className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-t-[3rem] rounded-br-[3rem] border-4 border-gold bg-[#fffaf8] shadow-2xl"><header className="sticky top-0 z-10 flex flex-wrap items-start justify-between gap-4 border-b border-gold/30 bg-[#fffaf8]/95 px-6 py-5 backdrop-blur"><div><p className="text-xs font-semibold uppercase tracking-wide text-maroon">Booking details</p><h2 className="font-berkshire text-3xl text-text-dark">{summary.title}</h2><p className="mt-1 text-sm text-text-soft">Booking ID: <b className="text-maroon">{summary.bookingId}</b></p></div><div className="flex flex-wrap gap-2"><button onClick={() => onDownload(booking)} className="rounded-full border-2 border-gold bg-gold/15 px-4 py-2 text-xs font-semibold text-maroon"><FaDownload className="mr-1 inline" />Download PDF</button>{canCancel(booking) && <button onClick={() => onCancel(booking)} className="rounded-full border-2 border-red-200 px-4 py-2 text-xs font-semibold text-red-700">Cancel Booking</button>}<button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full text-maroon hover:bg-maroon/10" aria-label="Close booking details"><FaTimes /></button></div></header><div className="grid gap-6 p-6 lg:grid-cols-[0.9fr_1.1fr]"><section className="space-y-4"><InfoPanel title="Event Information" rows={summary.eventRows} /><InfoPanel title="User Information" rows={[{ label: "Name", value: summary.customer.fullName || "-" }, { label: "Email", value: summary.customer.email || "-" }, { label: "Phone", value: summary.customer.phone || "-" }, { label: "Address", value: summary.customer.address || "-" }, { label: "Preferred Contact", value: summary.customer.preferredContact || "-" }]} /><InfoPanel title="Booking Summary" rows={[{ label: "Booking Date", value: formatDate(summary.bookingDate) }, { label: "Event Date", value: formatDate(summary.eventDate) }, { label: "Booking Status", value: summary.status }, { label: "Subtotal", value: money(summary.subtotal) }, summary.tax ? { label: "Tax", value: money(summary.tax) } : null, { label: "Total Amount", value: money(summary.total) }].filter(Boolean)} /></section><section><h3 className="font-berkshire text-2xl text-text-dark">Selected Services</h3><div className="mt-4 space-y-3">{summary.services.length ? summary.services.map(service => <ServiceDetail key={serviceKey(service)} service={service} />) : <p className="rounded-xl border border-dashed border-maroon/20 p-5 text-sm text-text-soft">No services were stored with this booking.</p>}</div></section></div></motion.section></motion.div>;
}

function InfoPanel({ title, rows }) {
  return <article className="rounded-2xl border border-maroon/15 bg-white/80 p-5"><h3 className="font-berkshire text-xl text-text-dark">{title}</h3><dl className="mt-3 space-y-2 text-sm">{rows.map(row => <div key={row.label} className="border-b border-maroon/10 pb-2 last:border-0"><dt className="text-xs font-semibold uppercase tracking-wide text-maroon">{row.label}</dt><dd className="mt-0.5 text-text-soft">{row.value || "-"}</dd></div>)}</dl></article>;
}

function ServiceDetail({ service }) {
  const details = serviceDetailLines(service);
  return <article className="rounded-2xl border border-maroon/10 bg-white/80 p-4"><div className="flex gap-4">{service.image && <img src={service.image} alt={service.name} className="h-20 w-20 flex-none rounded-xl object-cover" />}<div className="min-w-0 flex-1"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-maroon">{categoryLabel(service.category)}</p><h4 className="font-semibold text-text-dark">{service.name}</h4></div><b className="text-maroon">{money(service.selectedPrice || service.price)}</b></div>{details.length > 0 && <ul className="mt-3 space-y-1 text-xs leading-5 text-text-soft">{details.map(line => <li key={line}>{line}</li>)}</ul>}</div></div></article>;
}
