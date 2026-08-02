import { useEffect, useMemo, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  FaBell,
  FaBirthdayCake,
  FaBoxOpen,
  FaCalendarAlt,
  FaChartBar,
  FaCheckCircle,
  FaChevronLeft,
  FaChevronRight,
  FaClipboardList,
  FaEdit,
  FaEnvelope,
  FaEye,
  FaHeart,
  FaImages,
  FaMapMarkerAlt,
  FaReply,
  FaSearch,
  FaSignOutAlt,
  FaSpinner,
  FaStar,
  FaThumbsUp,
  FaTimes,
  FaTrashAlt,
  FaUsers,
  FaWrench
} from "react-icons/fa";
import toast from "react-hot-toast";
import {
  adminBookings,
  adminMessages,
  adminOverview,
  adminPlans,
  adminReviews,
  adminUserDetails,
  adminUsers,
  cancelAdminBooking,
  createResource,
  deleteAdminMessage,
  deleteAdminReviewReply,
  deleteResource,
  toggleAdminReviewLike,
  updateAdminBooking,
  updateAdminMessage,
  updateAdminPlan,
  updateAdminReview,
  updateAdminUser,
  updateResource
} from "../api/adminApi";
import { listCakes, listEvents, listGallery, listPlannerSuggestions, listServices } from "../api/catalogApi";

const option = (value, label = value) => ({ value, label });
const text = (key, label, extra = {}) => ({ key, label, type: "text", ...extra });
const numberField = (key, label, extra = {}) => ({ key, label, type: "number", ...extra });
const textarea = (key, label, extra = {}) => ({ key, label, type: "textarea", ...extra });
const csv = (key, label, extra = {}) => ({ key, label, type: "csv", ...extra });
const json = (key, label, extra = {}) => ({ key, label, type: "json", ...extra });
const bool = (key, label, extra = {}) => ({ key, label, type: "boolean", ...extra });
const select = (key, label, options, extra = {}) => ({ key, label, type: "select", options, ...extra });

const modules = {
  events: {
    title: "Events",
    singular: "Event",
    load: listEvents,
    fields: [
      text("title", "Title", { required: true }),
      select("source", "Source", [option("catalog"), option("admin")]),
      text("slug", "Slug"),
      text("category", "Main category", { required: true }),
      text("mainCategory", "Display category"),
      text("eventType", "Event type"),
      text("religion", "Religion"),
      select("tradition", "Tradition", [option("general"), option("muslim"), option("christian"), option("")]),
      text("occasion", "Occasion"),
      select("mode", "Home or venue", [option("venue"), option("home"), option("both")]),
      text("indoorOutdoor", "Indoor or outdoor"),
      text("venueMode", "Venue event or home event"),
      csv("suitableHomeAreas", "Suitable home areas"),
      text("packageType", "Package type"),
      text("tier", "Tier"),
      text("city", "City"),
      text("country", "Country"),
      numberField("guestCapacity", "Guest capacity"),
      numberField("defaultGuests", "Default guests"),
      numberField("price", "Starting price", { required: true }),
      numberField("startingPrice", "Starting price override"),
      numberField("fullPrice", "Full price"),
      numberField("menuPriceDelta", "Menu price delta"),
      json("images", "Card images JSON"),
      json("galleryImages", "Gallery images JSON"),
      csv("tags", "Tags"),
      csv("features", "Features"),
      textarea("description", "Short description", { required: true }),
      textarea("fullDescription", "Full description"),
      csv("includedServices", "Included services"),
      numberField("displayOrder", "Display order"),
      select("status", "Status", [option("published"), option("draft")]),
      bool("featured", "Featured"),
      bool("active", "Active"),
      json("metadata", "Extra metadata JSON")
    ],
    tableFields: ["title", "source", "category", "occasion", "mode", "price", "status"]
  },
  services: {
    title: "Services",
    singular: "Service",
    load: listServices,
    fields: [
      text("name", "Name", { required: true }),
      select("source", "Source", [option("catalog"), option("admin")]),
      text("slug", "Slug"),
      text("category", "Category", { required: true }),
      text("subcategory", "Subcategory"),
      text("gender", "Gender"),
      text("religion", "Religion"),
      text("eventType", "Event type"),
      select("mode", "Purchase/rent mode", [option("purchase"), option("rent"), option("both"), option("")]),
      textarea("description", "Description"),
      csv("images", "Product images"),
      csv("galleryImages", "Gallery images"),
      numberField("price", "Base price", { required: true }),
      numberField("purchasePrice", "Purchase price"),
      numberField("rentalPrice", "Rental price"),
      text("rentalDuration", "Rental duration"),
      numberField("securityDeposit", "Security deposit"),
      text("pickupMethod", "Pickup method"),
      text("deliveryMethod", "Delivery method"),
      csv("sizes", "Sizes"),
      csv("colors", "Colors"),
      text("brand", "Brand"),
      text("material", "Material"),
      csv("features", "Features"),
      csv("cityAvailability", "City availability"),
      text("stockStatus", "Stock status"),
      select("availability", "Availability", [option("available"), option("limited"), option("unavailable")]),
      numberField("displayOrder", "Display order"),
      select("status", "Status", [option("published"), option("draft")]),
      bool("featured", "Featured"),
      bool("active", "Active"),
      json("metadata", "Extra metadata JSON")
    ],
    tableFields: ["name", "source", "category", "subcategory", "mode", "price", "status"]
  },
  cakes: {
    title: "Cake Cards",
    singular: "Cake",
    load: listCakes,
    fields: [
      text("name", "Cake title", { required: true }),
      textarea("description", "Description"),
      select("source", "Source", [option("catalog"), option("admin"), option("ai"), option("ai-generated"), option("user-generated")]),
      text("occasion", "Occasion"),
      text("category", "Category"),
      text("eventType", "Event type"),
      text("theme", "Theme"),
      text("cakeType", "Cake type"),
      text("flavor", "Flavor"),
      text("flavour", "Flavour"),
      text("weight", "Default weight"),
      csv("weightOptions", "Weight options"),
      numberField("price", "Price"),
      numberField("basePrice", "Base price"),
      numberField("estimatedPrice", "Estimated price"),
      numberField("customizationPrice", "Customization price"),
      csv("dietaryOptions", "Dietary options"),
      textarea("allergyInformation", "Allergy information"),
      csv("deliveryOptions", "Delivery options"),
      csv("pickupOptions", "Pickup options"),
      text("image", "Image"),
      text("imageUrl", "Generated image URL"),
      text("imagePath", "Generated image path"),
      csv("galleryImages", "Gallery images"),
      textarea("prompt", "Prompt"),
      textarea("originalPrompt", "Original prompt"),
      textarea("aiDescription", "AI description"),
      textarea("customNotes", "Custom notes"),
      csv("tags", "Tags"),
      select("status", "Status", [option("published"), option("draft")]),
      bool("featured", "Featured"),
      bool("active", "Active")
    ],
    tableFields: ["name", "source", "occasion", "theme", "price", "status"]
  },
  gallery: {
    title: "Gallery",
    singular: "Gallery card",
    load: listGallery,
    fields: [
      text("title", "Title", { required: true }),
      select("source", "Source", [option("catalog"), option("admin")]),
      textarea("description", "Description"),
      textarea("prompt", "AI prompt"),
      text("image", "Image", { required: true }),
      text("category", "Category"),
      text("type", "Type"),
      text("size", "Masonry size"),
      text("location", "Location"),
      text("date", "Display date"),
      numberField("rating", "Rating"),
      numberField("views", "Views"),
      numberField("width", "Image width"),
      numberField("height", "Image height"),
      text("eventType", "Event type"),
      text("religion", "Religion"),
      text("relatedEvent", "Related event ID"),
      text("relatedDecor", "Related decor ID"),
      text("relatedVenue", "Related venue ID"),
      text("relatedCatering", "Related catering ID"),
      text("relatedCake", "Related cake ID"),
      text("relatedPlannerStep", "Related planner step"),
      text("relatedCakeBuilderStep", "Related Cake Builder step"),
      numberField("displayOrder", "Display order"),
      bool("featured", "Featured"),
      bool("active", "Active"),
      csv("tags", "Tags"),
      json("metadata", "Extra metadata JSON"),
      select("status", "Status", [option("published"), option("draft")])
    ],
    tableFields: ["title", "source", "category", "type", "relatedPlannerStep", "status"]
  },
  "planner-suggestions": {
    title: "Planner Suggestions",
    singular: "Planner suggestion",
    load: listPlannerSuggestions,
    fields: [
      text("slug", "Slug"),
      select("source", "Source", [option("catalog"), option("admin")]),
      select("kind", "Kind", [option("venue"), option("catering"), option("decor"), option("homeDecor"), option("package")], { required: true }),
      text("name", "Name", { required: true }),
      textarea("description", "Description"),
      text("address", "Address"),
      text("category", "Category"),
      text("city", "City"),
      text("country", "Country"),
      numberField("price", "Price", { required: true }),
      numberField("capacity", "Capacity"),
      numberField("rating", "Rating"),
      text("image", "Image"),
      csv("features", "Features"),
      csv("menu", "Menu"),
      csv("colors", "Colors"),
      csv("items", "Items"),
      text("cuisine", "Cuisine"),
      text("packageGroup", "Package group"),
      json("packages", "Packages JSON"),
      text("badge", "Badge"),
      numberField("maxGuests", "Max guests"),
      text("duration", "Duration"),
      json("metadata", "Extra metadata JSON"),
      select("status", "Status", [option("published"), option("draft")])
    ],
    tableFields: ["name", "source", "kind", "category", "city", "price", "status"]
  }
};

const navigation = [
  ["overview", "Dashboard", FaChartBar],
  ["users", "Users", FaUsers],
  ["plans", "Event Plans", FaClipboardList],
  ["orders", "Orders & Tracking", FaMapMarkerAlt],
  ["events", "Events", FaCalendarAlt],
  ["services", "Services", FaWrench],
  ["cakes", "Cakes", FaBirthdayCake],
  ["gallery", "Gallery", FaImages],
  ["planner-suggestions", "AI Suggestions", FaStar],
  ["reviews", "Reviews", FaStar],
  ["messages", "Messages", FaEnvelope],
  ["analytics", "Analytics", FaChartBar],
  ["settings", "Settings", FaWrench]
];

const statusPalette = ["#8c1748", "#e4ad31", "#6f32a8", "#e85f91", "#559a72", "#aa9b9b"];
const hiddenFields = new Set(["_id", "__v", "createdAt", "updatedAt", "createdBy", "selectedBy"]);
const priceFields = new Set(["price", "purchasePrice", "rentalPrice", "securityDeposit", "subtotal", "tax", "totalAmount", "selectedPrice", "estimatedPrice", "basePrice", "fullPrice", "startingPrice"]);

const plural = value => String(value || "").replace(/([A-Z])/g, " $1").replace(/[-_]/g, " ").replace(/^./, letter => letter.toUpperCase());
const number = value => new Intl.NumberFormat().format(Number(value || 0));
const money = value => Number(value || 0) ? `PKR ${number(value)}` : "PKR 0";
const dateText = value => value ? new Intl.DateTimeFormat(undefined, { day: "2-digit", month: "short", year: "numeric" }).format(new Date(value)) : "-";
const dateTimeText = value => value ? new Intl.DateTimeFormat(undefined, { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(value)) : "-";
const shortText = (value, length = 72) => {
  const raw = typeof value === "string" ? value : value == null ? "" : Array.isArray(value) ? value.filter(Boolean).join(", ") : typeof value === "object" ? JSON.stringify(value) : String(value);
  return raw.length > length ? `${raw.slice(0, length - 3)}...` : raw || "-";
};
const getPath = (item, path) => String(path).split(".").reduce((value, key) => value?.[key], item);
const thumbFor = item => {
  const images = item?.images || item?.galleryImages;
  return item?.image || item?.imageUrl || item?.imagePath || item?.metadata?.image || item?.cake?.image || (Array.isArray(images) ? images[0]?.url || images[0] : "");
};
const rowTitle = row => row?.name || row?.title || row?.bookingId || row?.trackingId || row?.subject || row?.email || "Untitled record";
const statusClass = status => {
  const value = String(status || "").toLowerCase();
  if (["published", "confirmed", "approved", "read", "replied", "completed", "available"].includes(value)) return "border-green-200 bg-green-50 text-green-700";
  if (["cancelled", "rejected", "closed", "unavailable"].includes(value)) return "border-red-200 bg-red-50 text-red-700";
  if (["pending", "new", "draft", "limited"].includes(value)) return "border-[#ecd5a3] bg-[#fff7df] text-[#95640c]";
  return "border-[#ead8d3] bg-white text-[#6c5360]";
};
const serviceKey = service => service?._id || service?.id || service?.slug || service?.name || service?.title || Math.random().toString(36);
const userName = user => user?.name || user?.fullName || "Guest user";
const userEmail = user => user?.email || "-";

function Panel({ title, action, children, className = "" }) {
  return <section className={`overflow-hidden rounded-2xl border border-[#e8cfc6] bg-white/70 shadow-[0_10px_26px_rgba(112,34,66,.07)] backdrop-blur-sm ${className}`}>
    <div className="flex items-center justify-between gap-3 border-b border-[#f1dfd8] px-5 py-4">
      <h3 className="font-berkshire text-lg text-[#2f1829]">{title}</h3>{action}
    </div>{children}
  </section>;
}

function Empty({ text = "No data available yet." }) {
  return <div className="grid min-h-36 place-items-center px-5 text-center text-sm text-[#8d7180]">{text}</div>;
}

function AnimatedCount({ value }) {
  const reducedMotion = useReducedMotion();
  const target = Number(value || 0);
  const [display, setDisplay] = useState(reducedMotion ? target : 0);
  useEffect(() => {
    if (reducedMotion) {
      setDisplay(target);
      return;
    }
    let frame = 0;
    const frames = 24;
    const start = display;
    const delta = target - start;
    const timer = window.setInterval(() => {
      frame += 1;
      const progress = Math.min(frame / frames, 1);
      setDisplay(Math.round(start + delta * (1 - Math.pow(1 - progress, 3))));
      if (progress >= 1) window.clearInterval(timer);
    }, 20);
    return () => window.clearInterval(timer);
  }, [target, reducedMotion]);
  return number(display);
}

function ActivityChart({ analytics }) {
  const series = useMemo(() => {
    const make = items => (items || []).map(item => ({ date: item._id, value: Number(item.value || 0) }));
    const users = make(analytics?.registrations);
    const bookings = make(analytics?.bookingsOverTime);
    const dates = [...new Set([...users, ...bookings].map(item => item.date))].sort().slice(-6);
    return { dates, users, bookings };
  }, [analytics]);
  if (!series.dates.length) return <Empty text="Activity will appear here as users and bookings are created." />;
  const allValues = [...series.users, ...series.bookings].map(item => item.value);
  const max = Math.max(...allValues, 1);
  const coordinates = items => series.dates.map((date, index) => {
    const value = items.find(item => item.date === date)?.value || 0;
    return { x: 40 + index * (304 / Math.max(series.dates.length - 1, 1)), y: 153 - value / max * 111, value };
  });
  const line = items => coordinates(items).map(({ x, y }) => `${x},${y}`).join(" ");
  const area = items => `${line(items)} 344,153 40,153`;
  return <div className="p-5"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div className="flex flex-wrap gap-4 text-xs font-semibold text-[#634a58]">
    <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-[#8c1748]" />Users</span>
    <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-[#e4ad31]" />Bookings</span>
  </div><span className="rounded-full bg-[#fff3e9] px-3 py-1 text-[10px] font-semibold text-[#8d1748]">Live database totals</span></div><div className="rounded-xl border border-[#f1dfd9] bg-[linear-gradient(180deg,rgba(255,250,248,.95),rgba(255,245,242,.7))] p-3"><div className="h-56 w-full"><svg viewBox="0 0 385 188" className="h-full w-full overflow-visible" role="img" aria-label="Website activity graph based on live data"><defs><linearGradient id="usersArea" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#a62258" stopOpacity=".30" /><stop offset="1" stopColor="#a62258" stopOpacity="0" /></linearGradient><linearGradient id="bookingsArea" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#e5ae33" stopOpacity=".25" /><stop offset="1" stopColor="#e5ae33" stopOpacity="0" /></linearGradient></defs>
    {[42, 79, 116, 153].map(y => <g key={y}><line x1="40" x2="344" y1={y} y2={y} stroke="#eadbd6" strokeDasharray="3 5" /><text x="32" y={y + 3} textAnchor="end" fill="#9c7f88" fontSize="8">{Math.round(max * ((153 - y) / 111))}</text></g>)}
    <motion.polygon initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .55 }} points={area(series.users)} fill="url(#usersArea)" />
    <motion.polygon initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .55, delay: .15 }} points={area(series.bookings)} fill="url(#bookingsArea)" />
    <motion.polyline initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1 }} fill="none" points={line(series.users)} stroke="#8c1748" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    <motion.polyline initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, delay: .14 }} fill="none" points={line(series.bookings)} stroke="#e4ad31" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    {coordinates(series.users).map(({ x, y, value }, index) => <g key={`user-${series.dates[index]}`}><circle cx={x} cy={y} r="5" fill="#fffaf8" stroke="#8c1748" strokeWidth="2.5" /><title>{`Users: ${value}`}</title></g>)}
    {coordinates(series.bookings).map(({ x, y, value }, index) => <g key={`booking-${series.dates[index]}`}><circle cx={x} cy={y} r="4" fill="#fffaf8" stroke="#e4ad31" strokeWidth="2.3" /><title>{`Bookings: ${value}`}</title></g>)}
    {series.dates.map((date, index) => <text key={date} x={40 + index * (304 / Math.max(series.dates.length - 1, 1))} y="176" textAnchor="middle" fill="#765b67" fontSize="9">{new Date(date).toLocaleDateString(undefined, { month: "short", day: "numeric" })}</text>)}
  </svg></div></div></div>;
}

function StatusDonut({ items = [], label = "Total" }) {
  const statuses = useMemo(() => (items || []).filter(item => item._id).map(item => [item._id, item.value]), [items]);
  const total = statuses.reduce((sum, [, count]) => sum + count, 0);
  if (!total) return <Empty text={`${label} statuses will appear after records are created.`} />;
  let cursor = 0;
  const gradient = statuses.map(([, count], index) => {
    const start = cursor;
    cursor += count / total * 100;
    return `${statusPalette[index % statusPalette.length]} ${start}% ${cursor}%`;
  }).join(", ");
  return <div className="flex flex-col items-center gap-5 p-5 sm:flex-row"><div className="relative grid h-36 w-36 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(${gradient})` }}><div className="grid h-24 w-24 place-items-center rounded-full bg-[#fffaf8] text-center"><strong className="font-berkshire text-3xl text-[#3b2130]">{total}</strong><span className="text-[10px] text-[#8d7180]">{label}</span></div></div><div className="min-w-0 space-y-2 text-xs">{statuses.map(([status, count], index) => <div key={status} className="flex items-center justify-between gap-6"><span className="flex items-center gap-2 text-[#624754]"><i className="h-2.5 w-2.5 rounded-full" style={{ background: statusPalette[index % statusPalette.length] }} />{plural(status)}</span><b>{count}</b></div>)}</div></div>;
}

export default function AdminDashboard() {
  const navigate = useNavigate();
  const user = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem("wishgenie_user") || "null");
    } catch {
      return null;
    }
  }, []);
  const [section, setSection] = useState("overview");
  const [overview, setOverview] = useState(null);
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [messages, setMessages] = useState([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sort, setSort] = useState("-createdAt");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState([]);
  const [searching, setSearching] = useState(false);
  const [globalResults, setGlobalResults] = useState([]);

  const load = async (nextPage = page) => {
    setLoading(true);
    try {
      const params = { search: query || undefined, status: statusFilter || undefined, sort, page: nextPage, limit: 25 };
      if (section === "overview" || section === "analytics") {
        const [dashboard, bookingResponse, reviewResponse, messageResponse] = await Promise.all([
          adminOverview(),
          adminBookings({ limit: 6 }).catch(() => ({ data: [] })),
          adminReviews({ limit: 6 }).catch(() => ({ data: [] })),
          adminMessages({ limit: 6 }).catch(() => ({ data: [] }))
        ]);
        setOverview(dashboard.data);
        setBookings(bookingResponse.data || []);
        setReviews(reviewResponse.data || []);
        setMessages(messageResponse.data || []);
        setMeta(null);
      } else if (section === "users") {
        const response = await adminUsers({ search: query || undefined, active: statusFilter || undefined, sort, page: nextPage, limit: 25 });
        setRows(response.data || []);
        setMeta(response.meta || null);
      } else if (section === "plans") {
        const response = await adminPlans(params);
        setRows(response.data || []);
        setMeta(response.meta || null);
      } else if (section === "orders") {
        const response = await adminBookings(params);
        setRows(response.data || []);
        setMeta(response.meta || null);
      } else if (section === "reviews") {
        const response = await adminReviews(params);
        setRows(response.data || []);
        setMeta(response.meta || null);
      } else if (section === "messages") {
        const response = await adminMessages(params);
        setRows(response.data || []);
        setMeta(response.meta || null);
      } else if (section === "settings") {
        navigate("/admin/profile");
      } else {
        const response = await modules[section].load(params);
        setRows(response.data || []);
        setMeta(response.meta || null);
      }
    } catch (error) {
      toast.error(error.message || "Could not load admin data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(1);
  }, [section, sort]);

  useEffect(() => {
    if (!overview?.counts) return;
    const current = {
      users: Number(overview.counts.users || 0),
      bookings: Number(overview.counts.bookings || overview.counts.orders || 0),
      reviews: Number(overview.counts.reviews || 0),
      messages: Number(overview.counts.contactMessages || 0)
    };
    try {
      const saved = JSON.parse(localStorage.getItem("wishgenie_admin_seen_counts") || "null");
      if (!saved) {
        localStorage.setItem("wishgenie_admin_seen_counts", JSON.stringify(current));
        return;
      }
      const next = [
        ["New users", current.users - Number(saved.users || 0), FaUsers],
        ["New bookings", current.bookings - Number(saved.bookings || 0), FaCalendarAlt],
        ["New reviews", current.reviews - Number(saved.reviews || 0), FaStar],
        ["New messages", current.messages - Number(saved.messages || 0), FaEnvelope]
      ].filter(([, amount]) => amount > 0).map(([label, amount, Icon]) => ({ label, amount, Icon }));
      setUnreadNotifications(next);
    } catch {}
  }, [overview]);

  if (!user?.isLoggedIn || user.role !== "admin") return <Navigate to="/dashboard" replace />;

  const selectSection = id => {
    if (id === "settings") {
      navigate("/admin/profile");
      return;
    }
    setSection(id);
    setQuery("");
    setStatusFilter("");
    setPage(1);
    setRows([]);
    setGlobalResults([]);
  };

  const openEditor = (row = null) => {
    const schema = section === "users" ? userFields : modules[section]?.fields;
    setEditing(row || {});
    setForm(toForm(row, schema || []));
  };

  const save = async () => {
    const schema = section === "users" ? userFields : modules[section]?.fields;
    const payload = fromForm(form, schema || []);
    setSaving(true);
    try {
      if (section === "users") await updateAdminUser(editing._id, payload);
      else if (section === "plans") await updateAdminPlan(editing._id, payload);
      else if (section === "orders") await updateAdminBooking(editing._id, payload);
      else if (editing?._id) await updateResource(section, editing._id, payload);
      else await createResource(section, payload);
      setEditing(null);
      setForm({});
      toast.success("Saved successfully");
      await load(page);
      if (section !== "overview" && section !== "analytics") adminOverview().then(response => setOverview(response.data)).catch(() => {});
    } catch (error) {
      toast.error(error.message || "Could not save changes");
    } finally {
      setSaving(false);
    }
  };

  const remove = async row => {
    if (!window.confirm(`Delete ${rowTitle(row)}? This will remove it from the database.`)) return;
    try {
      if (section === "messages") await deleteAdminMessage(row._id);
      else await deleteResource(section, row._id);
      toast.success("Deleted");
      load(page);
    } catch (error) {
      toast.error(error.message || "Could not delete record");
    }
  };

  const publishToggle = async row => {
    try {
      await updateResource(section, row._id, { status: row.status === "published" ? "draft" : "published" });
      toast.success(row.status === "published" ? "Unpublished" : "Published");
      load(page);
    } catch (error) {
      toast.error(error.message || "Could not update status");
    }
  };

  const cancelBooking = async row => {
    if (!window.confirm(`Cancel booking ${row.bookingId || row.trackingId || row._id}?`)) return;
    try {
      await cancelAdminBooking(row._id);
      toast.success("Booking cancelled");
      load(page);
    } catch (error) {
      toast.error(error.message || "Could not cancel booking");
    }
  };

  const markMessage = async (row, status) => {
    try {
      await updateAdminMessage(row._id, { status });
      toast.success(status === "read" ? "Message marked as read" : "Message marked as unread");
      load(page);
    } catch (error) {
      toast.error(error.message || "Could not update message");
    }
  };

  const saveReview = async (row, payload) => {
    try {
      await updateAdminReview(row._id, payload);
      toast.success("Review updated");
      load(page);
    } catch (error) {
      toast.error(error.message || "Could not update review");
    }
  };

  const runSearch = async () => {
    const term = query.trim();
    if (!term) {
      setGlobalResults([]);
      return;
    }
    if (!["overview", "analytics"].includes(section)) {
      setPage(1);
      load(1);
      return;
    }
    setSearching(true);
    try {
      const [users, events, services, cakes, gallery] = await Promise.all([
        adminUsers({ search: term, limit: 4 }),
        listEvents({ search: term, limit: 4 }),
        listServices({ search: term, limit: 4 }),
        listCakes({ search: term, limit: 4 }),
        listGallery({ search: term, limit: 4 })
      ]);
      setGlobalResults([
        ...(users.data || []).slice(0, 3).map(item => ({ id: item._id, section: "users", label: item.name, detail: item.email, type: "User" })),
        ...(events.data || []).slice(0, 3).map(item => ({ id: item._id, section: "events", label: item.title, detail: item.category, type: "Event" })),
        ...(services.data || []).slice(0, 3).map(item => ({ id: item._id, section: "services", label: item.name, detail: item.category, type: "Service" })),
        ...(cakes.data || []).slice(0, 2).map(item => ({ id: item._id, section: "cakes", label: item.name, detail: item.source, type: "Cake" })),
        ...(gallery.data || []).slice(0, 2).map(item => ({ id: item._id, section: "gallery", label: item.title, detail: item.category, type: "Gallery" }))
      ]);
    } catch (error) {
      toast.error(error.message || "Search could not be completed");
    } finally {
      setSearching(false);
    }
  };

  const openDetails = async row => {
    if (section === "users") {
      try {
        const response = await adminUserDetails(row._id);
        setDetail({ section, row: response.data, title: rowTitle(row) });
      } catch (error) {
        toast.error(error.message || "Could not load user details");
      }
      return;
    }
    setDetail({ section, row, title: rowTitle(row) });
  };

  const logout = () => {
    localStorage.removeItem("wishgenie_access_token");
    localStorage.removeItem("wishgenie_refresh_token");
    localStorage.removeItem("wishgenie_user");
    window.location.assign("/login");
  };

  const count = overview?.counts || {};
  const statCards = [
    ["Total Users", count.users, FaUsers],
    ["New Users", count.newUsers, FaUsers],
    ["Active Users", count.activeUsers, FaUsers],
    ["Total Bookings", count.bookings || count.orders, FaMapMarkerAlt],
    ["Confirmed Bookings", count.confirmedBookings, FaCheckCircle],
    ["Cancelled Bookings", count.cancelledBookings, FaTimes],
    ["Saved Plans", count.savedPlans || count.plans, FaClipboardList],
    ["Planner Events", count.eventsCreatedThroughPlanner, FaCalendarAlt],
    ["Home Events", count.homeEvents, FaHeart],
    ["Venue Events", count.venueEvents, FaMapMarkerAlt],
    ["Selected Services", (overview?.analytics?.selectedServices || []).reduce((sum, item) => sum + Number(item.value || 0), 0), FaWrench],
    ["AI Cakes", count.aiCakes, FaBirthdayCake],
    ["Reviews", count.reviews, FaStar],
    ["Messages", count.contactMessages, FaEnvelope],
    ["Wishlist Activity", count.wishlistItems, FaHeart],
    ["Gallery Records", count.galleryItems, FaImages],
    ["Event Cards", count.eventCards, FaCalendarAlt],
    ["Service Cards", count.serviceCards, FaWrench]
  ];
  const title = section === "overview" ? "Dashboard" : section === "analytics" ? "Analytics" : section === "plans" ? "Event Plans" : section === "orders" ? "Orders & Tracking" : modules[section]?.title || plural(section);
  const isDashboard = section === "overview" || section === "analytics";
  const messageCount = overview?.counts?.unreadMessages || overview?.counts?.contactMessages || 0;

  const markNotificationsSeen = () => {
    const counts = overview?.counts || {};
    localStorage.setItem("wishgenie_admin_seen_counts", JSON.stringify({
      users: Number(counts.users || 0),
      bookings: Number(counts.bookings || counts.orders || 0),
      reviews: Number(counts.reviews || 0),
      messages: Number(counts.contactMessages || 0)
    }));
    setUnreadNotifications([]);
    setNotificationsOpen(open => !open);
  };

  const Sidebar = ({ mobile = false }) => <aside className={`${mobile ? "relative h-full w-80" : "fixed inset-y-0 left-0 hidden w-[264px] lg:flex"} admin-scroll z-40 flex-col overflow-y-auto border-r border-[#7d5369] bg-[#211324] text-white shadow-[12px_0_35px_rgba(40,17,33,.18)]`}>
    <div className="absolute inset-x-0 bottom-0 h-72 bg-[radial-gradient(ellipse_at_bottom,rgba(139,23,72,.42),transparent_66%)]" />
    <div className="relative px-5 pt-7 text-center"><motion.div animate={{ boxShadow: ["0 0 16px rgba(231,175,51,.42)", "0 0 31px rgba(231,175,51,.85)", "0 0 16px rgba(231,175,51,.42)"] }} transition={{ duration: 3.3, repeat: Infinity }} className="mx-auto grid h-36 w-36 place-items-center overflow-hidden rounded-full border-2 border-[#e5b54a] bg-[#3b1428] p-2"><img src="/logo.1.png" alt="WishGenie" className="h-full w-full rounded-full object-contain" /></motion.div><p className="mt-3 font-berkshire text-xl text-[#f3ce78]">WishGenie</p><p className="text-[10px] uppercase tracking-[.22em] text-[#f4d995]/75">Admin Panel</p></div>
    <nav className="relative mt-8 flex-1 space-y-1 px-3">{navigation.map(([id, label, Icon]) => <button key={id} type="button" onClick={() => selectSection(id)} className={`group flex w-full items-center gap-4 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition ${section === id || id === "analytics" && section === "analytics" ? "border-[#dba946]/65 bg-[linear-gradient(100deg,#8c1748,#4f1734)] text-white shadow-[0_0_22px_rgba(226,176,68,.34)]" : "border-transparent text-white/75 hover:border-[#dba946]/35 hover:bg-white/5 hover:text-[#f6d57d]"}`}><Icon className="shrink-0 text-[#edc15b]" />{label}{label === "Messages" && messageCount > 0 && <span className="ml-auto rounded-full bg-[#d73570] px-2 py-0.5 text-[10px] text-white">{messageCount}</span>}</button>)}</nav>
    <div className="relative space-y-2 border-t border-white/10 p-4"><Link to="/" className="flex items-center gap-4 rounded-xl px-4 py-2.5 text-sm font-semibold text-[#f7d884] transition hover:bg-white/5"><FaEye />View Website</Link><button type="button" onClick={logout} className="flex w-full items-center gap-4 rounded-xl px-4 py-2.5 text-left text-sm font-semibold text-white/80 transition hover:bg-[#8c1748]/35 hover:text-white"><FaSignOutAlt className="text-[#ee4c7e]" />Logout</button></div>
  </aside>;

  return <div className="admin-root min-h-screen overflow-x-hidden bg-[#fff9f6] text-[#3b2130]"><style>{adminStyles}</style><div className="fixed inset-0 -z-10 bg-[radial-gradient(circle_at_22%_13%,rgba(252,223,226,.72),transparent_29%),radial-gradient(circle_at_78%_20%,rgba(235,204,133,.17),transparent_24%),linear-gradient(120deg,#fffafa,#fff5f1)]" />
    <Sidebar />
    <main className="min-h-screen lg:ml-[264px]"><motion.header initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} className="sticky top-0 z-20 border-b border-[#edd9d4] bg-[#fffaf9]/92 px-5 py-4 backdrop-blur-xl md:px-7"><div className="flex flex-wrap items-center gap-3 sm:gap-4"><div className="min-w-0 flex-1"><h1 className="font-berkshire text-2xl leading-tight text-[#321827] sm:text-3xl">Welcome back, {user.name || "Administrator"} <span className="text-[#e1aa35]">*</span></h1><p className="mt-1 text-sm text-[#76606b]">Live content, users, bookings, and website data from MongoDB.</p></div><div className="order-last w-full sm:order-none sm:max-w-xs sm:flex-1 lg:max-w-sm"><label className="flex items-center gap-3 rounded-xl border border-[#eedbd7] bg-white px-4 py-3 text-sm text-[#9a7f89]"><FaSearch className="shrink-0 text-[#81133e]" /><input value={query} onChange={event => { setQuery(event.target.value); setGlobalResults([]); }} onKeyDown={event => event.key === "Enter" && runSearch()} placeholder="Search users, events, services..." className="min-w-0 w-full bg-transparent outline-none placeholder:text-[#aa8b94]" />{searching && <FaSpinner className="animate-spin text-[#8d1748]" />}</label></div><div className="relative"><button type="button" onClick={markNotificationsSeen} aria-label="View notifications" className="relative grid h-10 w-10 place-items-center rounded-full bg-[#fff3df] text-[#bb7b18] transition hover:bg-[#ffead1]"><FaBell />{unreadNotifications.length > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full border-2 border-[#fffaf9] bg-[#94133f] px-1 text-[10px] font-bold text-white">{unreadNotifications.reduce((total, item) => total + item.amount, 0)}</span>}</button><AnimatePresence>{notificationsOpen && <Notifications items={unreadNotifications} />}</AnimatePresence></div><div className="relative"><button type="button" onClick={() => setProfileOpen(open => !open)} className="flex items-center gap-2 rounded-xl p-1.5 text-left hover:bg-[#f8eae5]"><img src="/logo.1.png" alt="" className="h-10 w-10 rounded-full border-2 border-[#dca938] bg-[#39142b] object-contain" /><span className="hidden sm:block"><b className="block text-sm">{user.name || "Administrator"}</b><small className="text-xs text-[#816772]">Administrator</small></span></button><AnimatePresence>{profileOpen && <ProfileMenu logout={logout} />}</AnimatePresence></div><Link to="/admin/profile" className="hidden rounded-xl border-2 border-[#d6a333] bg-[linear-gradient(110deg,#7f1645,#a22657)] px-4 py-2 text-sm font-semibold text-white shadow-[0_5px_12px_rgba(132,24,69,.2)] transition hover:-translate-y-0.5 hover:shadow-[0_8px_18px_rgba(207,151,43,.35)] xl:block">Go to Profile</Link></div></motion.header>
      {globalResults.length > 0 && <GlobalResults results={globalResults} query={query} selectSection={selectSection} clear={() => setGlobalResults([])} />}
      <section className="p-5 md:p-7 xl:p-8">{loading ? <SkeletonGrid /> : isDashboard ? <DashboardView statCards={statCards} overview={overview} bookings={bookings} reviews={reviews} messages={messages} onNavigate={selectSection} section={section} /> : <ManagementView title={title} section={section} rows={rows} meta={meta} page={page} setPage={value => { setPage(value); load(value); }} query={query} setQuery={setQuery} statusFilter={statusFilter} setStatusFilter={setStatusFilter} sort={sort} setSort={setSort} load={() => { setPage(1); load(1); }} openEditor={openEditor} remove={remove} openDetails={openDetails} publishToggle={publishToggle} cancelBooking={cancelBooking} markMessage={markMessage} saveReview={saveReview} />}</section>
    </main>
    <AnimatePresence>{editing && <EditorModal title={title} section={section} editing={editing} form={form} setForm={setForm} save={save} saving={saving} close={() => setEditing(null)} />}{detail && <DetailsModal detail={detail} close={() => setDetail(null)} openEditor={openEditor} cancelBooking={cancelBooking} markMessage={markMessage} refresh={() => load(page)} rows={rows} setRows={setRows} />}</AnimatePresence>
  </div>;
}

const userFields = [
  select("role", "Role", [option("user"), option("admin")]),
  bool("isActive", "Active"),
  text("eventType", "Preferred event type"),
  text("profileImage", "Profile image"),
  json("location", "Location JSON")
];

function toForm(row, schema) {
  const form = {};
  schema.forEach(field => {
    const value = row?.[field.key];
    if (field.type === "boolean") form[field.key] = value ?? field.defaultValue ?? true;
    else if (field.type === "csv") form[field.key] = Array.isArray(value) ? value.join(", ") : value || "";
    else if (field.type === "json") form[field.key] = value === undefined || value === null ? field.defaultValue || (field.key === "metadata" ? "{}" : "[]") : JSON.stringify(value, null, 2);
    else if (field.type === "number") form[field.key] = value ?? "";
    else form[field.key] = value ?? field.defaultValue ?? (field.key === "status" ? "published" : "");
  });
  return form;
}

function fromForm(form, schema) {
  const payload = {};
  schema.forEach(field => {
    const raw = form[field.key];
    if (field.type === "boolean") payload[field.key] = Boolean(raw);
    else if (field.type === "number") {
      if (raw !== "" && raw !== null && raw !== undefined) payload[field.key] = Number(raw);
    } else if (field.type === "csv") {
      payload[field.key] = String(raw || "").split(",").map(item => item.trim()).filter(Boolean);
    } else if (field.type === "json") {
      if (String(raw || "").trim()) payload[field.key] = JSON.parse(raw);
    } else if (raw !== "") payload[field.key] = raw;
  });
  return payload;
}

function Notifications({ items }) {
  return <motion.div initial={{ opacity: 0, scale: .95, y: -6 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: .95, y: -6 }} className="absolute right-0 mt-3 w-72 overflow-hidden rounded-xl border border-[#ead4cc] bg-white shadow-xl"><div className="border-b border-[#f0dfda] px-4 py-3"><b className="text-sm text-[#3b2130]">Notifications</b><p className="mt-0.5 text-xs text-[#806570]">New activity is marked as seen.</p></div>{items.length ? items.map(({ label, amount, Icon }) => <div key={label} className="flex items-center gap-3 px-4 py-3 text-sm"><span className="grid h-8 w-8 place-items-center rounded-full bg-[#fff1e7] text-[#8c1748]"><Icon /></span><span className="flex-1">{label}</span><b className="text-[#8c1748]">+{amount}</b></div>) : <p className="px-4 py-5 text-center text-sm text-[#806570]">You are all caught up.</p>}</motion.div>;
}

function ProfileMenu({ logout }) {
  return <motion.div initial={{ opacity: 0, scale: .94, y: -6 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: .94 }} className="absolute right-0 mt-2 w-44 rounded-xl border border-[#ead4cc] bg-white p-2 shadow-xl"><Link to="/admin/profile" className="block rounded-lg px-3 py-2 text-sm hover:bg-[#fff0ea]">Go to Profile</Link><button onClick={logout} className="w-full rounded-lg px-3 py-2 text-left text-sm text-[#8d1748] hover:bg-[#fff0ea]">Logout</button></motion.div>;
}

function GlobalResults({ results, query, selectSection, clear }) {
  return <div className="mx-5 mt-4 rounded-2xl border border-[#ead4cc] bg-white/95 p-3 shadow-lg md:mx-7"><div className="mb-2 flex items-center justify-between"><b className="text-sm text-[#3b2130]">Search results for "{query}"</b><button type="button" onClick={clear} className="text-xs font-semibold text-[#8d1748]">Close</button></div><div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-5">{results.map(result => <button key={`${result.section}-${result.id}`} type="button" onClick={() => { clear(); selectSection(result.section); }} className="rounded-xl border border-[#f0ddd6] px-3 py-2.5 text-left transition hover:border-[#e0ad42] hover:bg-[#fff4eb]"><span className="mb-1 inline-block rounded-full bg-[#fff0df] px-2 py-0.5 text-[10px] font-semibold text-[#8d1748]">{result.type}</span><b className="block truncate text-sm">{result.label || "Untitled"}</b><small className="block truncate text-xs text-[#866b76]">{result.detail || "No additional details"}</small></button>)}</div></div>;
}

function SkeletonGrid() {
  return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 9 }, (_, index) => <div key={index} className="h-36 animate-pulse rounded-2xl border border-[#edd8d1] bg-white/65" />)}</div>;
}

function DashboardView({ statCards, overview, bookings, reviews, messages, onNavigate, section }) {
  const recentOrders = (bookings || []).slice(0, 5);
  const categories = overview?.analytics?.popularEvents || [];
  const maxCategory = Math.max(...categories.map(item => item.value || 0), 1);
  return <motion.div key={section} initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: .05 } } }} className="space-y-5"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{statCards.map(([label, value, Icon]) => <motion.article key={label} variants={{ hidden: { opacity: 0, y: 14, scale: .98 }, show: { opacity: 1, y: 0, scale: 1 } }} whileHover={{ y: -4 }} className="relative overflow-hidden rounded-2xl border border-[#efd5ca] bg-white/75 p-5 shadow-[0_10px_23px_rgba(112,34,66,.07)]"><div className="absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-[#8d1748] via-[#e7b13c] to-transparent" /><div className="flex items-start justify-between gap-3"><span className="grid h-12 w-12 place-items-center rounded-full border border-[#e6b34e] bg-[#fff3e7] text-xl text-[#8d1748]"><Icon /></span><div className="min-w-0 flex-1 text-right"><p className="text-sm font-semibold text-[#513543]">{label}</p><p className="mt-1 font-berkshire text-3xl text-[#321827]"><AnimatedCount value={value} /></p><p className="mt-2 text-[11px] text-[#806570]">Live database total</p></div></div></motion.article>)}</div>
    <div className="grid gap-5 xl:grid-cols-12"><Panel title="Website Activity Overview" className="xl:col-span-6" action={<span className="rounded-lg border border-[#ead8d3] px-3 py-1.5 text-xs">Recent activity</span>}><ActivityChart analytics={overview?.analytics} /></Panel><Panel title="Booking Status" className="xl:col-span-3" action={<button onClick={() => onNavigate("orders")} className="text-xs font-semibold text-[#8b1746]">View orders</button>}><StatusDonut items={overview?.analytics?.bookingStatuses || []} label="Bookings" /></Panel><Panel title="Top Event Categories" className="xl:col-span-3" action={<button onClick={() => onNavigate("events")} className="text-xs font-semibold text-[#8b1746]">View events</button>}>{categories.length ? <div className="space-y-4 p-5">{categories.slice(0, 6).map((item, index) => <div key={item._id || item.label}><div className="mb-1 flex justify-between gap-2 text-xs font-semibold"><span>{item._id || "Uncategorised"}</span><span>{Math.round((item.value || 0) / maxCategory * 100)}%</span></div><div className="h-2 overflow-hidden rounded-full bg-[#f2dfdc]"><motion.div initial={{ width: 0 }} animate={{ width: `${(item.value || 0) / maxCategory * 100}%` }} transition={{ duration: .65, delay: index * .08 }} className="h-full rounded-full" style={{ background: statusPalette[index % statusPalette.length] }} /></div></div>)}</div> : <Empty text="Event categories will appear as records are created." />}</Panel></div>
    <div className="grid gap-5 xl:grid-cols-3"><Panel title="Recent Orders" action={<button onClick={() => onNavigate("orders")} className="rounded-lg border border-[#ecd6cf] px-3 py-1.5 text-xs font-semibold text-[#7e1642]">View All</button>}>{recentOrders.length ? <div>{recentOrders.map((order, index) => <RecentRow key={order._id} index={index} title={order.bookingId || order.trackingId || order._id?.slice(-8)} detail={order.customer?.fullName || order.user?.name || order.title || "WishGenie booking"} status={order.status || "pending"} date={order.createdAt} />)}</div> : <Empty text="No bookings have been placed yet." />}</Panel><Panel title="Recent Reviews" action={<button onClick={() => onNavigate("reviews")} className="rounded-lg border border-[#ecd6cf] px-3 py-1.5 text-xs font-semibold text-[#7e1642]">View All</button>}>{reviews.length ? <div>{reviews.slice(0, 5).map((review, index) => <RecentRow key={review._id} index={index} title={review.user?.name || review.name || "Guest"} detail={review.comment || review.text || "No review message provided."} status={`${review.rating || 0} stars`} date={review.createdAt} />)}</div> : <Empty text="No reviews yet." />}</Panel><Panel title="Recent Messages" action={<button onClick={() => onNavigate("messages")} className="rounded-lg border border-[#ecd6cf] px-3 py-1.5 text-xs font-semibold text-[#7e1642]">View All</button>}>{messages.length ? <div>{messages.slice(0, 5).map((message, index) => <RecentRow key={message._id} index={index} title={message.name || message.email} detail={message.subject || message.message} status={message.status || "new"} date={message.createdAt} />)}</div> : <Empty text="No contact messages are available yet." />}</Panel></div>
  </motion.div>;
}

function RecentRow({ index, title, detail, status, date }) {
  return <motion.div initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: index * .06 }} className="flex items-center justify-between gap-3 border-b border-[#f0dfda] px-5 py-3 last:border-0"><div className="min-w-0"><b className="block truncate text-sm">{title}</b><span className="block truncate text-xs text-[#806570]">{detail}</span></div><div className="text-right"><span className={`rounded-md border px-2 py-1 text-[10px] font-semibold ${statusClass(status)}`}>{plural(status)}</span><small className="mt-1 block text-[10px] text-[#957b85]">{dateText(date)}</small></div></motion.div>;
}

function ManagementView({ title, section, rows, meta, page, setPage, query, setQuery, statusFilter, setStatusFilter, sort, setSort, load, openEditor, remove, openDetails, publishToggle, cancelBooking, markMessage, saveReview }) {
  const editable = Boolean(modules[section]) || ["users", "plans", "orders"].includes(section);
  const resourceEditable = Boolean(modules[section]);
  const fields = tableFields(section);
  const canCreate = Boolean(modules[section]);
  const statusOptions = statusOptionsFor(section);
  return <div><div className="mb-6 flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-[#8d1748]">Admin management</p><h2 className="mt-1 font-berkshire text-3xl">{title}</h2><p className="mt-1 text-sm text-[#806570]">Records are loaded from MongoDB and changes persist through Express APIs.</p></div>{canCreate && <button onClick={() => openEditor()} className="rounded-xl border-2 border-[#d6a333] bg-[linear-gradient(110deg,#7d1642,#a82859)] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_5px_14px_rgba(135,25,71,.18)] transition hover:-translate-y-0.5">Add {modules[section].singular}</button>}</div><div className="mb-4 grid gap-3 lg:grid-cols-[1fr_auto_auto_auto]"><label className="flex min-w-0 items-center gap-2 rounded-xl border border-[#ead4ce] bg-white px-3 py-2.5"><FaSearch className="text-[#891744]" /><input value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => event.key === "Enter" && load()} placeholder={`Search ${title.toLowerCase()}...`} className="w-full bg-transparent text-sm outline-none" /></label>{statusOptions.length > 0 && <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)} className="rounded-xl border border-[#ead4ce] bg-white px-3 py-2.5 text-sm outline-none"><option value="">All statuses</option>{statusOptions.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}</select>}<select value={sort} onChange={event => setSort(event.target.value)} className="rounded-xl border border-[#ead4ce] bg-white px-3 py-2.5 text-sm outline-none"><option value="-createdAt">Newest first</option><option value="createdAt">Oldest first</option><option value="title,name">Title A-Z</option><option value="-price">Price high-low</option><option value="price">Price low-high</option></select><button onClick={load} className="rounded-xl border-2 border-[#8d1748] px-4 text-sm font-semibold text-[#8d1748] transition hover:border-[#d8a536] hover:bg-[#fff5e6]">Apply</button></div><div className="overflow-hidden rounded-2xl border border-[#ead4ce] bg-white/75 shadow-sm"><div className="admin-scroll overflow-x-auto"><table className="min-w-full text-sm"><thead className="bg-[#4b1c34] text-left text-white"><tr>{fields.map(field => <th key={field} className="whitespace-nowrap px-5 py-3.5 font-semibold capitalize">{plural(field)}</th>)}<th className="px-5 py-3.5">Actions</th></tr></thead><tbody>{rows.map((row, index) => <motion.tr initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * .025 }} key={row._id} className="border-b border-[#f0dfdb] transition hover:bg-[#fff5ee]"><td className="max-w-72 px-5 py-4 font-semibold"><div className="flex items-center gap-3">{thumbFor(row) && <img src={thumbFor(row)} alt="" className="h-11 w-11 rounded-xl border border-[#ecd8d0] object-cover" />}<div className="min-w-0"><button onClick={() => openDetails(row)} className="block max-w-56 truncate text-left text-[#351b2b] hover:text-[#8d1748]">{mainCell(row, section)}</button><small className="block truncate text-xs font-normal text-[#806570]">{row._id}</small></div></div></td>{fields.slice(1).map(field => <td key={field} className="max-w-64 truncate px-5 py-4 text-[#705763]">{formatTableValue(row, field)}</td>)}<td className="whitespace-nowrap px-5 py-4"><button onClick={() => openDetails(row)} className="mr-3 text-xs font-semibold text-[#8a1746]">Details</button>{editable && !["reviews", "messages"].includes(section) && <button onClick={() => openEditor(row)} className="mr-3 text-xs font-semibold text-[#8a1746]">Edit</button>}{resourceEditable && <button onClick={() => publishToggle(row)} className="mr-3 text-xs font-semibold text-[#8a1746]">{row.status === "published" ? "Unpublish" : "Publish"}</button>}{resourceEditable && <button onClick={() => remove(row)} className="mr-3 text-xs font-semibold text-[#bd3355]">Delete</button>}{section === "messages" && <button onClick={() => markMessage(row, row.status === "read" ? "new" : "read")} className="mr-3 text-xs font-semibold text-[#8a1746]">{row.status === "read" ? "Unread" : "Read"}</button>}{section === "messages" && <button onClick={() => remove(row)} className="mr-3 text-xs font-semibold text-[#bd3355]">Delete</button>}{section === "orders" && !["cancelled", "completed"].includes(row.status) && <button onClick={() => cancelBooking(row)} className="text-xs font-semibold text-[#bd3355]">Cancel</button>}{section === "reviews" && <button onClick={() => saveReview(row, { status: row.status === "approved" ? "rejected" : "approved" })} className="mr-3 text-xs font-semibold text-[#8a1746]">{row.status === "approved" ? "Hide" : "Approve"}</button>}</td></motion.tr>)}</tbody></table></div>{!rows.length && <Empty text={section === "messages" ? "No contact messages match this view." : "No records match this view."} />}<Pagination meta={meta} page={page} setPage={setPage} /></div></div>;
}

function tableFields(section) {
  if (section === "users") return ["name", "email", "role", "isActive", "bookingCount", "savedPlanCount", "selectedServicesCount", "cakeOrdersCount", "reviewsCount", "createdAt"];
  if (section === "plans") return ["title", "user", "source", "mode", "religion", "city", "guests", "budget", "totalAmount", "status", "updatedAt"];
  if (section === "orders") return ["bookingId", "user", "status", "totalAmount", "eventDate", "createdAt"];
  if (section === "reviews") return ["user", "rating", "comment", "status", "adminReply", "adminReplyAt", "helpfulBy", "featured", "createdAt"];
  if (section === "messages") return ["name", "email", "subject", "queryType", "status", "createdAt"];
  return modules[section]?.tableFields || ["title", "status", "createdAt"];
}

function statusOptionsFor(section) {
  if (["events", "services", "gallery", "cakes", "planner-suggestions"].includes(section)) return [option("published"), option("draft")];
  if (section === "orders") return [option("pending"), option("confirmed"), option("cancelled"), option("completed")];
  if (section === "reviews") return [option("pending"), option("approved"), option("rejected")];
  if (section === "messages") return [option("new"), option("read"), option("replied"), option("closed")];
  if (section === "plans") return [option("draft"), option("saved"), option("discarded"), option("archived")];
  if (section === "users") return [option("true", "Active"), option("false", "Inactive")];
  return [];
}

function mainCell(row, section) {
  if (section === "users") return row.name || row.email || "User";
  if (section === "plans") return row.title || row.eventKey || "Saved plan";
  if (section === "orders") return row.bookingId || row.trackingId || "Booking";
  if (section === "reviews") return row.user?.name || "Review";
  return rowTitle(row);
}

function formatTableValue(row, field) {
  const value = getPath(row, field);
  if (field === "user") return shortText(`${userName(row.user)} (${userEmail(row.user)})`, 48);
  if (field.includes("At") || field.includes("Date")) return dateText(value);
  if (field === "helpfulBy") return `${Array.isArray(value) ? value.length : 0} likes`;
  if (priceFields.has(field)) return money(value);
  if (field === "status" || field === "availability") return <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusClass(value)}`}>{plural(value || "-")}</span>;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return shortText(value);
}

function Pagination({ meta, page, setPage }) {
  if (!meta || meta.pages <= 1) return null;
  return <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f0dfdb] px-5 py-4 text-sm text-[#705763]"><span>Showing page {meta.page} of {meta.pages} ({number(meta.total)} records)</span><div className="flex gap-2"><button disabled={page <= 1} onClick={() => setPage(page - 1)} className="grid h-9 w-9 place-items-center rounded-full border border-[#e6cfc8] text-[#8d1748] disabled:opacity-40"><FaChevronLeft /></button><button disabled={page >= meta.pages} onClick={() => setPage(page + 1)} className="grid h-9 w-9 place-items-center rounded-full border border-[#e6cfc8] text-[#8d1748] disabled:opacity-40"><FaChevronRight /></button></div></div>;
}

function EditorModal({ title, section, editing, form, setForm, save, saving, close }) {
  const schema = section === "users" ? userFields : modules[section]?.fields || [];
  return <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-center bg-[#251426]/45 p-4 backdrop-blur-sm"><motion.div initial={{ scale: .95, y: 16 }} animate={{ scale: 1, y: 0 }} exit={{ scale: .95 }} className="admin-scroll w-full max-w-3xl overflow-hidden rounded-2xl border border-[#dfbc69] bg-[#fffaf8] shadow-2xl"><div className="flex items-start justify-between gap-4 border-b border-[#edd8c7] p-6"><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-[#8d1748]">Database editor</p><h2 className="font-berkshire text-2xl">{editing._id ? "Edit" : "Add"} {title}</h2></div><button onClick={close} className="grid h-9 w-9 place-items-center rounded-full text-[#8d1748] hover:bg-[#fff0ea]"><FaTimes /></button></div><div className="grid max-h-[65vh] gap-4 overflow-y-auto p-6 sm:grid-cols-2">{schema.map(field => <FieldControl key={field.key} field={field} value={form[field.key]} setValue={value => setForm(current => ({ ...current, [field.key]: value }))} />)}</div><div className="flex flex-wrap gap-3 border-t border-[#edd8c7] p-6"><button disabled={saving} onClick={save} className="inline-flex items-center gap-2 rounded-xl border-2 border-[#d6a333] bg-[#851744] px-5 py-2 text-sm font-semibold text-white disabled:opacity-60">{saving && <FaSpinner className="animate-spin" />}Save</button><button onClick={close} className="rounded-xl border-2 border-[#831743] px-5 py-2 text-sm font-semibold text-[#831743]">Cancel</button></div></motion.div></motion.div>;
}

function FieldControl({ field, value, setValue }) {
  const common = "mt-1 w-full rounded-xl border border-[#d8b9b5] bg-white px-3 py-2 text-sm outline-none focus:border-[#d8a52f]";
  return <label className={`${field.type === "textarea" || field.type === "json" ? "sm:col-span-2" : ""} block text-sm font-medium text-[#3b2130]`}>{field.label}{field.required && <span className="text-[#bd3355]"> *</span>}{field.type === "textarea" || field.type === "json" ? <textarea rows={field.type === "json" ? 7 : 4} value={value || ""} onChange={event => setValue(event.target.value)} className={`${common} resize-y font-${field.type === "json" ? "mono" : "sans"}`} placeholder={field.type === "json" ? "Use valid JSON." : ""} /> : field.type === "select" ? <select value={value ?? ""} onChange={event => setValue(event.target.value)} className={common}>{field.options.map(item => <option key={`${field.key}-${item.value}`} value={item.value}>{item.label}</option>)}</select> : field.type === "boolean" ? <span className="mt-2 flex items-center gap-3 rounded-xl border border-[#d8b9b5] bg-white px-3 py-2"><input type="checkbox" checked={Boolean(value)} onChange={event => setValue(event.target.checked)} className="h-4 w-4 accent-[#8d1748]" /><span>{value ? "Enabled" : "Disabled"}</span></span> : <input type={field.type === "number" ? "number" : "text"} value={value ?? ""} onChange={event => setValue(event.target.value)} className={common} placeholder={field.type === "csv" ? "Comma separated values" : ""} />}</label>;
}

function DetailsModal({ detail, close, openEditor, cancelBooking, markMessage, refresh, rows, setRows }) {
  const { section, row, title } = detail;
  const payload = section === "users" ? row.user : row;
  const related = section === "users" ? row : null;
  const [reply, setReply] = useState(section === "messages" ? row.adminReply || "" : section === "reviews" ? row.adminReply || "" : "");
  const [status, setStatus] = useState(row.status || "");
  const editableResource = Boolean(modules[section]);
  const saveMessageReply = async () => {
    try {
      const response = await updateAdminMessage(row._id, { adminReply: reply });
      const updated = response.data;
      setRows(rows.map(item => item._id === row._id ? { ...item, ...updated } : item));
      toast.success("Message reply saved");
      refresh();
      close();
    } catch (error) {
      toast.error(error.message || "Could not save reply");
    }
  };
  const deleteMessageReply = async () => {
    try {
      const response = await updateAdminMessage(row._id, {
        adminReply: "",
        status: "read"
      });
      const updated = response.data;
      setRows(rows.map(item => item._id === row._id ? { ...item, ...updated } : item));
      toast.success("Message reply removed");
      refresh();
      close();
    } catch (error) {
      toast.error(error.message || "Could not remove reply");
    }
  };
  const saveReviewReply = async () => {
    try {
      const response = await updateAdminReview(row._id, { adminReply: reply, status: status || "approved" });
      const updated = response.data;
      setRows(rows.map(item => item._id === row._id ? { ...item, ...updated } : item));
      toast.success("Admin reply saved");
      refresh();
      close();
    } catch (error) {
      toast.error(error.message || "Could not save reply");
    }
  };
  const removeReviewReply = async () => {
    try {
      const response = await deleteAdminReviewReply(row._id);
      const updated = response.data;
      setRows(rows.map(item => item._id === row._id ? { ...item, ...updated } : item));
      toast.success("Admin reply removed");
      refresh();
      close();
    } catch (error) {
      toast.error(error.message || "Could not remove reply");
    }
  };
  const toggleLike = async () => {
    try {
      const response = await toggleAdminReviewLike(row._id);
      const updated = response.data;
      setRows(rows.map(item => item._id === row._id ? { ...item, ...updated } : item));
      toast.success("Admin like updated");
      refresh();
      close();
    } catch (error) {
      toast.error(error.message || "Could not update like");
    }
  };
  return <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-center bg-[#251426]/45 p-4 backdrop-blur-sm"><motion.section initial={{ scale: .96, y: 18 }} animate={{ scale: 1, y: 0 }} exit={{ scale: .96, y: 18 }} className="admin-scroll max-h-[90vh] w-full max-w-6xl overflow-y-auto rounded-t-[2.5rem] rounded-br-[2.5rem] border-4 border-[#dfbc69] bg-[#fffaf8] shadow-2xl"><header className="sticky top-0 z-10 flex flex-wrap items-start justify-between gap-4 border-b border-[#eed8c8] bg-[#fffaf8]/95 px-6 py-5 backdrop-blur"><div><p className="text-xs font-semibold uppercase tracking-[.16em] text-[#8d1748]">{plural(section)} details</p><h2 className="font-berkshire text-3xl text-[#2f1829]">{title}</h2><p className="mt-1 text-xs text-[#806570]">Database ID: {payload?._id || row?._id}</p></div><div className="flex flex-wrap gap-2">{editableResource && <button onClick={() => { close(); openEditor(row); }} className="inline-flex items-center gap-2 rounded-full border-2 border-[#8d1748] px-4 py-2 text-xs font-semibold text-[#8d1748]"><FaEdit />Edit</button>}{section === "orders" && !["cancelled", "completed"].includes(row.status) && <button onClick={() => { close(); cancelBooking(row); }} className="inline-flex items-center gap-2 rounded-full border-2 border-red-200 px-4 py-2 text-xs font-semibold text-red-700"><FaTimes />Cancel Booking</button>}<button onClick={close} className="grid h-9 w-9 place-items-center rounded-full text-[#8d1748] hover:bg-[#fff0ea]" aria-label="Close details"><FaTimes /></button></div></header><div className="grid gap-6 p-6 lg:grid-cols-[.9fr_1.1fr]"><section className="space-y-4">{thumbFor(payload) && <img src={thumbFor(payload)} alt="" className="max-h-80 w-full rounded-2xl border border-[#ead4cc] object-contain bg-white" />}<InfoPanel title="Primary Information" data={primaryRows(section, payload)} />{section === "users" && <InfoPanel title="Account Activity" data={[["Bookings", related.bookings?.length || 0], ["Saved plans", related.plans?.length || 0], ["Reviews", related.reviews?.length || 0], ["Cake records", related.cakes?.length || 0], ["Created", dateTimeText(payload.createdAt)], ["Last login", dateTimeText(payload.lastLoginAt)]]} />}{section === "orders" && <InfoPanel title="Customer Information" data={Object.entries(payload.customer || {})} />}{section === "messages" && <ActionBox title="Contact Reply"><textarea rows="5" value={reply} onChange={event => setReply(event.target.value)} className="w-full rounded-xl border border-[#d8b9b5] bg-white p-3 text-sm outline-none focus:border-[#d8a52f]" placeholder="Record your admin reply or follow-up note." /><div className="mt-3 flex flex-wrap gap-2"><button onClick={saveMessageReply} className="rounded-full border-2 border-[#d6a333] bg-[#851744] px-4 py-2 text-xs font-semibold text-white"><FaReply className="mr-1 inline" />Save Reply</button><button onClick={() => markMessage(row, row.status === "read" ? "new" : "read")} className="rounded-full border-2 border-[#8d1748] px-4 py-2 text-xs font-semibold text-[#8d1748]">{row.status === "read" ? "Mark Unread" : "Mark Read"}</button>{row.adminReply && <button onClick={deleteMessageReply} className="rounded-full border-2 border-red-200 px-4 py-2 text-xs font-semibold text-red-700">Delete Reply</button>}</div></ActionBox>}{section === "reviews" && <ActionBox title="Review Moderation"><select value={status} onChange={event => setStatus(event.target.value)} className="mb-3 w-full rounded-xl border border-[#d8b9b5] bg-white p-3 text-sm"><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select><textarea rows="5" value={reply} onChange={event => setReply(event.target.value)} className="w-full rounded-xl border border-[#d8b9b5] bg-white p-3 text-sm outline-none focus:border-[#d8a52f]" placeholder="Reply as WishGenie Admin." /><div className="mt-3 flex flex-wrap gap-2"><button onClick={saveReviewReply} className="rounded-full border-2 border-[#d6a333] bg-[#851744] px-4 py-2 text-xs font-semibold text-white"><FaReply className="mr-1 inline" />Save Reply</button><button onClick={toggleLike} className="rounded-full border-2 border-[#8d1748] px-4 py-2 text-xs font-semibold text-[#8d1748]"><FaThumbsUp className="mr-1 inline" />Admin Like</button>{row.adminReply && <button onClick={removeReviewReply} className="rounded-full border-2 border-red-200 px-4 py-2 text-xs font-semibold text-red-700">Delete Reply</button>}</div></ActionBox>}</section><section className="space-y-4">{section === "users" ? <UserDetailLists related={related} /> : section === "plans" ? <PlanJourney plan={payload} /> : section === "orders" ? <BookingJourney booking={payload} /> : <DataBlock title="Full Record" value={payload} />}</section></div></motion.section></motion.div>;
}

function primaryRows(section, row) {
  if (!row) return [];
  if (section === "users") return [["Name", row.name], ["Email", row.email], ["Role", row.role], ["Active", row.isActive ? "Yes" : "No"], ["Event Type", row.eventType], ["City", row.location?.city], ["Country", row.location?.country]];
  if (section === "plans") return [["User", `${userName(row.user)} (${userEmail(row.user)})`], ["Plan ID", row._id], ["Event Type", row.title || row.eventKey], ["Religion", row.religion], ["Home/Venue", row.mode], ["City", row.city], ["Guest count", row.guests], ["Budget", money(row.budget)], ["Final total", money(row.totalAmount)], ["Plan status", row.status], ["Created", dateTimeText(row.createdAt)], ["Updated", dateTimeText(row.updatedAt)]];
  if (section === "orders") return [["User", `${userName(row.user)} (${userEmail(row.user)})`], ["Booking ID", row.bookingId || row.trackingId], ["Status", row.status], ["Tracking Status", row.trackingStatus], ["Event Date", dateText(row.eventDate)], ["Subtotal", money(row.subtotal)], ["Tax", money(row.tax)], ["Total", money(row.totalAmount)], ["Created", dateTimeText(row.createdAt)]];
  if (section === "reviews") return [["User", `${userName(row.user)} (${userEmail(row.user)})`], ["Rating", row.rating], ["Original review", row.comment], ["Event type", row.eventType], ["Target", row.targetType], ["Status", row.status], ["Featured", row.featured ? "Yes" : "No"], ["Helpful count", row.helpfulBy?.length || 0], ["Admin liked", row.adminLikedBy ? `Yes${row.adminLikedAt ? ` (${dateTimeText(row.adminLikedAt)})` : ""}` : "No"], ["Admin reply date", dateTimeText(row.adminReplyAt)], ["Created", dateTimeText(row.createdAt)]];
  if (section === "messages") return [["Name", row.name], ["Email", row.email], ["Subject", row.subject], ["Type", row.queryType], ["Status", row.status], ["Created", dateTimeText(row.createdAt)], ["Read at", dateTimeText(row.readAt)], ["Replied at", dateTimeText(row.adminReplyAt)]];
  return Object.entries(row).filter(([key, value]) => !hiddenFields.has(key) && typeof value !== "object").slice(0, 12);
}

function InfoPanel({ title, data }) {
  const rows = Array.isArray(data) ? data : Object.entries(data || {});
  return <section className="rounded-2xl border border-[#ead4cc] bg-white/75 p-5"><h3 className="font-berkshire text-xl text-[#2f1829]">{title}</h3><div className="mt-3 grid gap-2 text-sm">{rows.filter(([, value]) => value !== undefined && value !== null && value !== "").map(([label, value]) => <p key={label} className="flex justify-between gap-4 border-b border-[#f3e4df] pb-2 last:border-0"><span className="font-semibold text-[#4f3442]">{plural(label)}</span><span className="text-right text-[#806570]">{priceFields.has(label) ? money(value) : shortText(value, 90)}</span></p>)}</div></section>;
}

function ActionBox({ title, children }) {
  return <section className="rounded-2xl border border-[#ead4cc] bg-white/75 p-5"><h3 className="font-berkshire text-xl text-[#2f1829]">{title}</h3><div className="mt-3">{children}</div></section>;
}

function DataBlock({ title, value }) {
  return <section className="rounded-2xl border border-[#ead4cc] bg-white/75 p-5"><h3 className="font-berkshire text-xl text-[#2f1829]">{title}</h3><pre className="admin-scroll mt-3 max-h-96 overflow-auto rounded-xl bg-[#2a1727] p-4 text-xs leading-6 text-[#ffeede]">{JSON.stringify(value, null, 2)}</pre></section>;
}

function UserDetailLists({ related }) {
  return <div className="space-y-4"><MiniList title="Bookings" rows={related.bookings || []} render={item => `${item.bookingId || item.trackingId || item._id} - ${plural(item.status)} - ${money(item.totalAmount)}`} /><MiniList title="Event Plans" rows={related.plans || []} render={item => `${item.title || item.eventKey || "Plan"} - ${plural(item.mode)} - ${money(item.totalAmount)}`} /><MiniList title="Reviews" rows={related.reviews || []} render={item => `${item.rating || 0} stars - ${shortText(item.comment, 80)}`} /><MiniList title="Cake Orders" rows={related.cakes || []} render={item => `${item.name || "Cake"} - ${item.source || "catalog"} - ${money(item.estimatedPrice || item.price)}`} /></div>;
}

function MiniList({ title, rows, render }) {
  return <section className="rounded-2xl border border-[#ead4cc] bg-white/75 p-5"><h3 className="font-berkshire text-xl text-[#2f1829]">{title}</h3>{rows.length ? <div className="mt-3 space-y-2">{rows.map(row => <p key={row._id} className="rounded-xl border border-[#f0ddd6] bg-[#fffaf8] px-3 py-2 text-sm text-[#705763]">{render(row)}</p>)}</div> : <p className="mt-3 text-sm text-[#806570]">No records yet.</p>}</section>;
}

function PlanJourney({ plan }) {
  return <div className="space-y-4"><InfoPanel title="Planning Flow" data={[["Selected Religion", plan.religion], ["Selected Event Type", plan.title || plan.eventKey], ["Home or Venue", plan.mode], ["Venue Address", plan.venue?.address || plan.venue?.name], ["Guests", plan.guests], ["Budget", money(plan.budget)], ["Current Stage", plan.currentStage], ["Cake Mode", plan.cakeSelectionMode]]} /><DataBlock title="Venue Selection" value={plan.venue || {}} /><DataBlock title="Decor Selection" value={plan.decor || {}} /><DataBlock title="Catering Selection" value={plan.catering || {}} /><DataBlock title="Cake Selection" value={plan.cake || {}} /><DataBlock title="Additional Services" value={plan.services || []} /></div>;
}

function BookingJourney({ booking }) {
  return <div className="space-y-4"><InfoPanel title="Booking Summary" data={[["Booking ID", booking.bookingId || booking.trackingId], ["Status", booking.status], ["Tracking", booking.trackingStatus], ["Current location", booking.currentLocation], ["Estimated delivery", dateText(booking.estimatedDeliveryAt)], ["Total amount", money(booking.totalAmount)]]} /><DataBlock title="Planning Summary" value={booking.planningSummary || {}} /><DataBlock title="Venue Details" value={booking.venue || {}} /><DataBlock title="Decor Details" value={booking.decor || {}} /><DataBlock title="Catering Details" value={booking.catering || {}} /><DataBlock title="Cake Details" value={booking.cake || {}} /><DataBlock title="Selected Services" value={booking.services || []} /><DataBlock title="Rental Details" value={booking.rentalDetails || []} /></div>;
}

const adminStyles = `
.admin-root .admin-scroll::-webkit-scrollbar{width:10px;height:10px}
.admin-root .admin-scroll::-webkit-scrollbar-track{background:#f6e5df;border-radius:999px}
.admin-root .admin-scroll::-webkit-scrollbar-thumb{background:linear-gradient(180deg,#8c1748,#d7a538);border-radius:999px;border:2px solid #f6e5df}
@media (prefers-reduced-motion: reduce){
  .admin-root *, .admin-root *::before, .admin-root *::after{animation-duration:.001ms!important;animation-iteration-count:1!important;transition-duration:.001ms!important;scroll-behavior:auto!important}
}
`;
