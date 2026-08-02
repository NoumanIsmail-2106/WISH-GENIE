import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { FaCheckCircle, FaShoppingBag, FaTimes, FaTrash } from "react-icons/fa";
import toast from "react-hot-toast";
import client from "../api/client";

const servicesProgressKey = "wishgenie_services_progress";
const relevantPaths = new Set(["/plan-event", "/events", "/services", "/cake-builder", "/gallery", "/booking"]);
const readJson = (storage, key, fallback = null) => {
  try {
    const value = storage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};
const userKey = () => {
  try {
    const account = JSON.parse(localStorage.getItem("wishgenie_user") || "null");
    return account?.id || account?._id || account?.email || "guest";
  } catch {
    return "guest";
  }
};
const plannerKey = prefix => `${prefix}_${userKey()}`;
const money = value => `PKR ${Number(value || 0).toLocaleString()}`;
const nameFor = item => item?.name || item?.title || item?.theme || item?.packageName || item?.category || "Selected item";
const priceFor = item => Number(item?.selectedPrice ?? item?.totalPayable ?? item?.totalPrice ?? item?.price ?? 0);
const keyFor = item => `${item?.category || "item"}:${item?.id || item?._id || item?.cakeDesignId || nameFor(item)}`;
const isEventItem = item => item?.category === "event";
const normalize = (item, category) => item ? {
  ...item,
  category: item.category || category || "service",
  name: nameFor(item),
  selectedPrice: priceFor(item)
} : null;
const planItem = (item, category) => item ? normalize({
  ...item,
  id: item.id || item._id || `${category}-${nameFor(item)}`,
  category,
  selectedPrice: priceFor(item)
}, category) : null;

const collectSummary = () => {
  if (typeof window === "undefined") return { items: [], event: null, total: 0 };
  const savedPlan = readJson(localStorage, "wishgenie_saved_plan", {}) || {};
  const progress = readJson(localStorage, servicesProgressKey, {}) || {};
  const active = readJson(sessionStorage, plannerKey("wishgenie_active_planner"), {}) || {};
  const event = active.event || savedPlan.event || savedPlan.title || progress.eventContext?.title || "";
  const savedPlanSelections = [
    ...(Array.isArray(savedPlan.services) ? savedPlan.services : []),
    savedPlan.cake
  ].filter(Boolean);
  const savedAddOnTotal = savedPlanSelections.reduce((sum, item) => sum + priceFor(item), 0);
  const eventTotal = Number(savedPlan.total || savedPlan.totalCost || active.totalCost || 0);
  const eventItem = event ? normalize({
    id: "active-event-source",
    category: "event",
    name: event,
    title: event,
    description: savedPlan.description || active.description || progress.eventContext?.description || "",
    selectedPrice: Math.max(0, eventTotal - savedAddOnTotal),
    source: savedPlan.source || active.source || progress.eventContext?.source || "planner"
  }, "event") : null;
  const items = [
    eventItem,
    ...(Array.isArray(savedPlan.services) ? savedPlan.services : []),
    ...(Array.isArray(progress.selectedServices) ? progress.selectedServices : []),
    ...(Array.isArray(progress.eventContext?.services) ? progress.eventContext.services : []),
    ...(Array.isArray(active.selectedServices) ? active.selectedServices : []),
    progress.cakeBuilderCake,
    progress.eventContext?.cake,
    savedPlan.cake,
    planItem(active.guidedSelectedVenue || active.venueData || savedPlan.venueData, "venues"),
    planItem(active.decorData || savedPlan.decorData, active.mode === "home" || savedPlan.isHome ? "home-decor" : "decor"),
    planItem(active.cateringData || savedPlan.cateringData, "catering")
  ].filter(Boolean).map(item => normalize(item));
  const map = new Map();
  items.forEach(item => map.set(keyFor(item), {
    ...(map.get(keyFor(item)) || {}),
    ...item
  }));
  const selected = [...map.values()];
  return {
    items: selected,
    event,
    total: selected.reduce((sum, item) => sum + priceFor(item), 0)
  };
};

const removeFromList = (items, target) => (Array.isArray(items) ? items : []).filter(item => keyFor(normalize(item)) !== keyFor(target));
const selectionForPlan = item => ({
  id: String(item.id || item._id || item.cakeDesignId || nameFor(item)),
  category: item.category,
  name: nameFor(item),
  title: item.title || nameFor(item),
  description: item.description,
  selectedPackage: item.selectedPackage,
  price: priceFor(item),
  selectedPrice: priceFor(item),
  image: item.image || item.url,
  source: item.source,
  customization: item.customization,
  dressOptions: item.dressOptions,
  rentalDetails: item.rentalDetails
});
const syncActivePlan = async summary => {
  let account = null;
  try {
    account = JSON.parse(localStorage.getItem("wishgenie_user") || "null");
  } catch {
    account = null;
  }
  if (!account?.isLoggedIn) return;
  try {
    const plans = await client.get("/plans");
    const activePlan = (plans.data || []).find(plan => plan.active && ["draft", "saved"].includes(plan.status));
    if (!activePlan?._id) return;
    const items = summary.items.filter(item => !isEventItem(item)).map(selectionForPlan);
    const findCategory = categories => summary.items.find(item => categories.includes(item.category));
    const cake = findCategory(["cakes"]);
    await client.patch(`/plans/${activePlan._id}`, {
      services: items,
      venue: findCategory(["venues"]) || null,
      decor: findCategory(["decor", "home-decor", "home-decor-ai", "home-decor-custom"]) || null,
      catering: findCategory(["catering", "home-menu-ai", "home-menu-custom"]) || null,
      cake: cake ? selectionForPlan(cake) : null,
      totalAmount: summary.total,
      currentStage: summary.items.length ? "summary-updated" : "summary-cleared",
      active: Boolean(summary.event || items.length),
      status: summary.event || items.length ? "saved" : "discarded"
    });
  } catch (error) {
    console.warn("Could not sync order summary removal.", error);
  }
};

export default function GlobalOrderSummary() {
  const location = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [summary, setSummary] = useState(() => collectSummary());
  const visible = relevantPaths.has(location.pathname);

  useEffect(() => {
    const refresh = () => setSummary(collectSummary());
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("wishgenie:planning-updated", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("wishgenie:planning-updated", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [location.pathname]);

  const count = summary.items.length;
  const removeItem = async item => {
    const progress = readJson(localStorage, servicesProgressKey, {}) || {};
    const activeKey = plannerKey("wishgenie_active_planner");
    if (isEventItem(item)) {
      localStorage.removeItem("wishgenie_saved_plan");
      sessionStorage.removeItem(activeKey);
      delete progress.eventContext;
    } else {
      progress.selectedServices = removeFromList(progress.selectedServices, item);
      if (keyFor(normalize(progress.cakeBuilderCake)) === keyFor(item)) delete progress.cakeBuilderCake;
      if (progress.eventContext) {
      progress.eventContext.services = removeFromList(progress.eventContext.services, item);
      if (keyFor(normalize(progress.eventContext.cake)) === keyFor(item)) delete progress.eventContext.cake;
      }
    }
    localStorage.setItem(servicesProgressKey, JSON.stringify(progress));

    const savedPlan = readJson(localStorage, "wishgenie_saved_plan", {}) || {};
    if (!isEventItem(item)) {
      savedPlan.services = removeFromList(savedPlan.services, item);
      if (keyFor(normalize(savedPlan.cake)) === keyFor(item)) delete savedPlan.cake;
      localStorage.setItem("wishgenie_saved_plan", JSON.stringify(savedPlan));
    }

    const active = readJson(sessionStorage, activeKey, {}) || {};
    if (!isEventItem(item)) {
      active.selectedServices = removeFromList(active.selectedServices, item);
      sessionStorage.setItem(activeKey, JSON.stringify(active));
    }
    window.dispatchEvent(new CustomEvent("wishgenie:planning-updated"));
    const nextSummary = collectSummary();
    setSummary(nextSummary);
    await syncActivePlan(nextSummary);
    toast.success("Removed from order summary");
  };

  const proceed = () => {
    const missing = [];
    if (!summary.event) missing.push("event");
    if (!summary.items.length) missing.push("at least one selected item");
    if (missing.length) {
      toast.error(`Complete ${missing.join(" and ")} before booking.`);
      return;
    }
    setOpen(false);
    navigate("/booking");
  };

  if (!visible || !count) return null;
  return <>
    <motion.button type="button" onClick={() => setOpen(true)} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full border-2 border-gold bg-maroon px-4 py-2.5 text-sm font-semibold text-white shadow-[0_14px_34px_rgba(139,42,92,.28)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_38px_rgba(139,42,92,.35)]">
      <FaShoppingBag />
      <span className="hidden sm:inline">View Order Summary</span>
      <span className="grid h-6 min-w-6 place-items-center rounded-full bg-gold px-1 text-xs text-maroon">{count}</span>
    </motion.button>
    <AnimatePresence>
      {open && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[65] flex justify-end bg-black/45 backdrop-blur-sm" onClick={() => setOpen(false)}>
        <motion.aside initial={{ x: 360 }} animate={{ x: 0 }} exit={{ x: 360 }} transition={{ type: "spring", stiffness: 260, damping: 28 }} onClick={event => event.stopPropagation()} className="h-full w-full max-w-md overflow-y-auto border-l-4 border-gold bg-[#fffaf8] p-5 shadow-2xl">
          <header className="flex items-start justify-between gap-4 border-b border-maroon/10 pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[.16em] text-maroon">Active plan</p>
              <h2 className="font-berkshire text-2xl text-text-dark">Planned Summary</h2>
              {summary.event && <p className="mt-1 text-sm text-text-soft">{summary.event}</p>}
            </div>
            <button onClick={() => setOpen(false)} className="grid h-9 w-9 place-items-center rounded-full text-maroon hover:bg-maroon/10" aria-label="Close order summary"><FaTimes /></button>
          </header>
          <div className="mt-5 space-y-3">
            {summary.items.map(item => <article key={keyFor(item)} className="rounded-xl border border-maroon/10 bg-white/75 p-3 text-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wide text-maroon">{item.category || "Item"}</p>
                  <h3 className="mt-1 font-semibold text-text-dark">{nameFor(item)}</h3>
                  {item.description && <p className="mt-1 line-clamp-2 text-xs text-text-soft">{item.description}</p>}
                </div>
                <button onClick={() => removeItem(item)} className="shrink-0 rounded-full p-2 text-red-600 hover:bg-red-50" aria-label={`Remove ${nameFor(item)}`}><FaTrash /></button>
              </div>
              <p className="mt-2 font-semibold text-maroon">{money(priceFor(item))}</p>
            </article>)}
          </div>
          <div className="sticky bottom-0 mt-5 border-t border-gold/40 bg-[#fffaf8]/95 pt-4 backdrop-blur">
            <div className="flex items-center justify-between text-lg"><b>Total</b><b className="text-maroon">{money(summary.total)}</b></div>
            <button onClick={proceed} className="mt-4 flex w-full items-center justify-center gap-2 rounded-full border-2 border-gold bg-maroon px-5 py-3 text-sm font-semibold text-white"><FaCheckCircle />I Have Planned My Overall Event</button>
          </div>
        </motion.aside>
      </motion.div>}
    </AnimatePresence>
  </>;
}
