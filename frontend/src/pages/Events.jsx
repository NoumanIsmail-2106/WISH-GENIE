import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { FaArrowLeft, FaBirthdayCake, FaBriefcase, FaBuilding, FaCalendarAlt, FaCheck, FaChevronLeft, FaChevronRight, FaGift, FaHeart, FaHome, FaLayerGroup, FaMagic, FaMapMarkerAlt, FaMicrophone, FaMusic, FaRegHeart, FaRing, FaSearch, FaStar, FaTheaterMasks, FaTimes, FaUsers } from "react-icons/fa";
import { useWishlist } from "../context/WishlistContext";
import { listEvents } from "../api/catalogApi";
import client from "../api/client";
import toast from "react-hot-toast";
import { resolveCatalogImage } from "../utils/catalogImages";
const eventFallback = plan => {
  if (plan.type === "birthday") return "/images/fallbacks/birthday-placeholder.jpg";
  if (plan.type === "corporate") return "/images/fallbacks/corporate-placeholder.jpg";
  if (plan.type === "conference") return "/images/fallbacks/conference-placeholder.jpg";
  if (plan.type === "stage") return "/images/fallbacks/stage-placeholder.jpg";
  return "/images/fallbacks/wedding-placeholder.jpg";
};
const packages = {
  Modern: {
    multiplier: 1,
    limit: 120,
    includes: ["Decor", "Stage", "Seating", "Lighting"]
  },
  Traditional: {
    multiplier: 1.7,
    limit: 220,
    includes: ["Premium Decor", "Lighting", "Welcome Setup", "Dessert Corner"]
  },
  Luxury: {
    multiplier: 3.05,
    limit: 400,
    includes: ["Designer Decor", "Crystal Stage", "Premium Seating", "Premium Buffet"]
  }
};
const eventsPlannerStorageKey = () => {
  try {
    const account = JSON.parse(localStorage.getItem("wishgenie_user") || "null");
    return `wishgenie_active_planner_${account?.id || account?._id || account?.email || "guest"}`;
  } catch {
    return "wishgenie_active_planner_guest";
  }
};
const currentUser = () => {
  try {
    return JSON.parse(localStorage.getItem("wishgenie_user") || "null");
  } catch {
    return null;
  }
};
const objectIdOrUndefined = value => /^[a-f\d]{24}$/i.test(String(value || "")) ? value : undefined;
function EventLoader() {
  const icons = [FaBirthdayCake, FaGift, FaTheaterMasks, FaMusic, FaMicrophone, FaStar];
  return <motion.div initial={{
    opacity: 1,
    backdropFilter: "blur(22px)"
  }} exit={{
    opacity: 0,
    backdropFilter: "blur(0px)"
  }} transition={{
    duration: 0.85,
    ease: "easeInOut"
  }} className="fixed inset-0 z-[90] grid place-items-center overflow-hidden bg-[#EFD7DB]/68 backdrop-blur-3xl">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_46%,rgba(232,212,139,.48),transparent_24%),radial-gradient(circle_at_18%_22%,rgba(208,173,187,.42),transparent_32%),radial-gradient(circle_at_80%_72%,rgba(187,158,191,.32),transparent_28%),linear-gradient(135deg,rgba(247,222,224,.82),rgba(235,202,190,.5),rgba(218,197,221,.58))]" />
      <div className="absolute left-[12%] bottom-[9%] w-72 h-36 rounded-t-full border-[18px] border-maroon/15 blur-xl" />
      <div className="absolute right-[14%] top-[14%] w-52 h-52 rounded-full border-[14px] border-gold/20 blur-2xl" />
      <div className="absolute left-1/2 top-[8%] -translate-x-1/2 w-56 h-32 border-t-[8px] border-[#B06B7A]/14 rounded-t-full blur-lg" />
      {[["left-[18%] top-[26%] w-16 h-16", "bg-gold/20"], ["right-[17%] top-[33%] w-24 h-24", "bg-gold/15"], ["left-[30%] bottom-[20%] w-10 h-10", "bg-maroon/10"], ["right-[32%] bottom-[18%] w-14 h-14", "bg-gold/20"]].map(([position, color], index) => <motion.span key={index} className={`absolute rounded-full blur-2xl ${position} ${color}`} animate={{
      opacity: [0.15, 0.5, 0.15],
      scale: [0.8, 1.16, 0.8]
    }} transition={{
      duration: 3.6 + index * 0.4,
      repeat: Infinity,
      ease: "easeInOut"
    }} />)}
      <motion.div className="absolute w-[80vmax] h-[80vmax] rounded-full bg-gold/10 blur-3xl" animate={{
      scale: [0.78, 1.08, 1.25],
      opacity: [0.12, 0.24, 0]
    }} transition={{
      duration: 2.5,
      ease: "easeInOut"
    }} />
      {[0, 1, 2].map(smoke => <motion.span key={smoke} className="absolute w-64 h-40 rounded-full bg-[#E8D48B]/24 blur-3xl" initial={{
      opacity: 0,
      y: 60,
      scale: 0.5
    }} animate={{
      opacity: [0, 0.3, 0],
      y: [-35 - smoke * 35, -180 - smoke * 40],
      x: [0, smoke % 2 ? 50 : -50],
      scale: [0.5, 1.45, 2]
    }} transition={{
      duration: 2.2,
      delay: 0.25 + smoke * 0.14,
      ease: "easeOut"
    }} />)}
      <div className="relative text-center">
        <motion.img src="/logo.1.png" alt="WishGenie lamp" initial={{
        opacity: 0,
        scale: 0.9
      }} animate={{
        opacity: 1,
        scale: [1, 1.045, 1]
      }} transition={{
        opacity: {
          duration: 0.55
        },
        scale: {
          duration: 1.8,
          repeat: Infinity,
          ease: "easeInOut"
        }
      }} className="w-28 h-28 object-contain mx-auto drop-shadow-[0_0_26px_rgba(212,175,55,.8)]" />
        {icons.map((Icon, index) => <motion.span key={index} initial={{
        opacity: 0,
        y: 24,
        x: (index - 2.5) * 12
      }} animate={{
        opacity: [0, 0.9, 0],
        y: [24, -80 - index * 8],
        x: [(index - 2.5) * 12, (index - 2.5) * 28],
        rotate: [0, index % 2 ? 12 : -12]
      }} transition={{
        duration: 1.55,
        delay: 0.55 + index * 0.16,
        ease: "easeOut"
      }} className="absolute left-1/2 top-7 text-gold text-sm">
            <Icon />
          </motion.span>)}
        <motion.p initial={{
        opacity: 0,
        y: 8
      }} animate={{
        opacity: [0, 1, 1],
        y: [8, 0, 0],
        textShadow: ["0 0 0 rgba(212,175,55,0)", "0 0 14px rgba(212,175,55,.5)", "0 0 4px rgba(212,175,55,.25)"]
      }} transition={{
        duration: 1.3,
        delay: 0.55
      }} className="flex items-center justify-center gap-2 text-maroon mt-5 font-berkshire text-lg">
          <FaStar className="text-gold text-xs" /> Your Genie is opening the
          world of celebrations...
        </motion.p>
      </div>
    </motion.div>;
}
export default function Events() {
  const navigate = useNavigate();
  const {
    toggle,
    isSaved
  } = useWishlist();
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("all");
  const [tradition, setTradition] = useState(null);
  const [eventMode, setEventMode] = useState(null);
  const [occasion, setOccasion] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("popular");
  const [budgetFilter, setBudgetFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [packageName, setPackageName] = useState("Traditional");
  const [guests, setGuests] = useState(180);
  const [planned, setPlanned] = useState(null);
  const [plannedAction, setPlannedAction] = useState(null);
  const [withMenu, setWithMenu] = useState(true);
  const [homeArea, setHomeArea] = useState("Rooftop");
  const [eventPlans, setEventPlans] = useState([]);
  const [eventsError, setEventsError] = useState("");
  const [homeLocation, setHomeLocation] = useState({
    country: "Pakistan",
    city: "Karachi"
  });
  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 2500);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    let active = true;
    setEventsError("");
    listEvents({
      limit: 250,
      sort: "-featured -createdAt"
    }).then(response => {
      if (!active) return;
      setEventPlans(response.data.map(item => {
        const normalizedTradition = String(item.tradition || "").toLowerCase();
        const weddingTradition = normalizedTradition.includes("muslim") ? "muslim" : normalizedTradition.includes("christian") ? "christian" : null;
        const normalizedMode = String(item.mode || item.eventMode || "").toLowerCase();
        return {
          ...item,
          id: item._id,
          type: weddingTradition || String(item.category || "").toLowerCase(),
          tradition: weddingTradition === "muslim" ? "Muslim Wedding" : weddingTradition === "christian" ? "Christian Wedding" : item.category,
          occasionKey: String(item.occasion || "").trim().toLowerCase(),
          modeKey: normalizedMode,
          indoor: normalizedMode === "home" || normalizedMode === "home event" || !normalizedMode && item.indoor,
          guests: item.defaultGuests || item.guestCapacity || 100,
          image: resolveCatalogImage({ title: item.title || item.name, category: item.category, fallback: item.images?.[0]?.url || item.images?.[0] || eventFallback(item) }),
          images: (item.images?.map(image => image.url || image) || []).map(image => resolveCatalogImage({ title: item.title || item.name, category: item.category, fallback: image })),
          rating: item.rating || 0,
          theme: item.theme || "WishGenie curated"
        };
      }));
    }).catch(error => {
      if (active) {
        setEventPlans([]);
        setEventsError(error.message || "Could not load event plans from the server.");
      }
    });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("wishgenie_location") || "null");
      if (saved?.city) setHomeLocation(saved);
    } catch {}
  }, []);
  const cardCity = plan => homeLocation.city || plan.city;
  const visible = useMemo(() => eventPlans.filter(plan => (category === "all" || (category === "wedding" ? Boolean(eventMode) && plan.type === tradition && (!occasion || occasion === "all" || plan.occasionKey === String(occasion).trim().toLowerCase()) && (eventMode === "home" ? plan.modeKey === "home" || plan.indoor : plan.modeKey === "venue" || !plan.modeKey && !plan.indoor) : plan.type === category)) && `${plan.title} ${plan.type} ${plan.tradition} ${plan.occasion || ""} ${plan.city} ${plan.theme} ${plan.description} ${plan.indoor ? "indoor home" : "outdoor venue"}`.toLowerCase().includes(query.toLowerCase()) && (budgetFilter === "all" || (budgetFilter === "150" ? plan.price < 150000 : budgetFilter === "300" ? plan.price >= 150000 && plan.price < 300000 : budgetFilter === "500" ? plan.price >= 300000 && plan.price < 500000 : budgetFilter === "800" ? plan.price >= 500000 && plan.price < 800000 : plan.price >= 800000))).sort((a, b) => sort === "budget" ? a.price - b.price : sort === "luxury" ? b.price - a.price : b.rating - a.rating), [eventPlans, category, tradition, eventMode, occasion, query, sort, budgetFilter]);
  const weddingOccasionOptions = useMemo(() => {
    if (!tradition) return [];
    return [...new Set(eventPlans.filter(plan => plan.type === tradition).map(plan => plan.occasion).filter(Boolean))];
  }, [eventPlans, tradition]);
  const perPage = 6;
  const totalPages = Math.max(1, Math.ceil(visible.length / perPage));
  const pagePlans = visible.slice((page - 1) * perPage, page * perPage);
  const estimatedTotal = selected ? Math.round(selected.price * packages[packageName].multiplier * guests / selected.guests + (eventMode === "home" && withMenu ? guests * 650 : 0)) : 0;
  const choose = () => {
    const details = packages[packageName];
    setPlanned({
      ...selected,
      country: homeLocation.country,
      packageName,
      guests,
      total: estimatedTotal,
      includes: eventMode === "home" && !withMenu ? details.includes.filter(item => item !== "Premium Buffet") : details.includes,
      eventMode,
      homeArea,
      withMenu
    });
    setPlannedAction(null);
    setSelected(null);
  };
  const savePlannedEventPlan = async () => {
    let activePlanner = null;
    try {
      activePlanner = JSON.parse(sessionStorage.getItem(eventsPlannerStorageKey()) || "null");
    } catch {
      activePlanner = null;
    }
    const hasAiPlannerEvent = activePlanner && activePlanner.source !== "events" && (activePlanner.event || activePlanner.eventType || activePlanner.venueData || activePlanner.decorData || activePlanner.cateringData || activePlanner.selectedServices?.length);
    if (hasAiPlannerEvent) {
      const choice = window.prompt("You already have an active event plan. Type 1 to continue with AI Event Planner, 2 to use this Events Page selection, or 3 to cancel.", "2");
      if (choice === "1") {
        navigate("/plan-event");
        return;
      }
      if (choice !== "2") return;
      sessionStorage.removeItem(eventsPlannerStorageKey());
    }
    const savedPlan = {
      ...planned,
      source: "events",
      active: true
    };
    localStorage.setItem("wishgenie_saved_plan", JSON.stringify(savedPlan));
    try {
      const progress = JSON.parse(localStorage.getItem("wishgenie_services_progress") || "{}");
      progress.eventContext = savedPlan;
      progress.selectedServices = (Array.isArray(progress.selectedServices) ? progress.selectedServices : []).filter(service => !["venues", "decor", "home-decor", "home-decor-ai", "home-decor-custom", "catering", "home-menu-ai", "home-menu-custom", "discounted-pack", "celebration-package"].includes(service.category));
      localStorage.setItem("wishgenie_services_progress", JSON.stringify(progress));
    } catch {}
    const account = currentUser();
    if (account?.isLoggedIn) {
      try {
        const plans = await client.get("/plans");
        const activePlan = (plans.data || []).find(plan => plan.active && ["draft", "saved"].includes(plan.status));
        const payload = {
          event: objectIdOrUndefined(planned._id || planned.id),
          title: planned.title,
          religion: planned.tradition || "",
          source: "events",
          mode: planned.eventMode === "home" ? "home" : "venue",
          city: planned.city,
          country: planned.country,
          guests: planned.guests,
          budget: planned.total,
          services: [],
          totalAmount: planned.total,
          currentStage: "events-page-selected",
          status: "saved",
          active: true
        };
        if (activePlan?._id) {
          await client.patch(`/plans/${activePlan._id}`, payload);
        } else {
          try {
            await client.post("/plans", payload);
          } catch (error) {
            if (error.status !== 409) throw error;
            const refreshed = await client.get("/plans");
            const current = (refreshed.data || []).find(plan => plan.active && ["draft", "saved"].includes(plan.status));
            if (current?._id) await client.patch(`/plans/${current._id}`, payload);
          }
        }
      } catch (error) {
        toast.error(error.message || "Saved locally, but we could not sync this event to your account.");
      }
    }
    window.dispatchEvent(new CustomEvent("wishgenie:planning-updated"));
    setPlannedAction("saved");
    toast.success("Event saved to your planned summary.", {
      id: "event-plan-saved"
    });
  };
  const categories = [["all", "All", FaStar], ["wedding", "Wedding", FaRing], ["bridal", "Bridal Shower", FaGift], ["birthday", "Birthday", FaBirthdayCake], ["corporate", "Corporate", FaBriefcase], ["conference", "Conference", FaMicrophone], ["stage", "Stage Decor", FaTheaterMasks]];
  useEffect(() => setPage(1), [category, tradition, eventMode, occasion, query, sort, budgetFilter]);
  return <div className="min-h-screen pb-20 relative overflow-hidden">
      <AnimatePresence>{loading && <EventLoader />}</AnimatePresence>
      <section className="px-5 pt-16 pb-20 overflow-hidden relative">
        <div className="absolute inset-0 -z-10 opacity-40 bg-[radial-gradient(circle_at_50%_30%,rgba(212,175,55,.22),transparent_38%),radial-gradient(circle_at_20%_60%,rgba(139,42,92,.13),transparent_28%)]" />
        <div className="max-w-6xl mx-auto grid lg:grid-cols-[.85fr_1.3fr_.85fr] gap-9 items-center">
          <motion.div initial={{
          x: -45,
          opacity: 0
        }} animate={{
          x: loading ? -45 : 0,
          opacity: loading ? 0 : 1,
          y: [0, -5, 0]
        }} transition={{
          y: {
            duration: 6,
            repeat: Infinity,
            ease: "easeInOut"
          },
          default: {
            duration: 0.7,
            ease: "easeOut"
          }
        }} className="hidden lg:block p-2 rounded-t-full rounded-b-3xl bg-white/55 border border-gold/60 shadow-[0_0_34px_rgba(212,175,55,.18)] -rotate-2">
            <img src="/images/eve-1.png" className="h-80 w-full object-cover rounded-t-full rounded-b-2xl" />
          </motion.div>
          <div className="text-center">
            <motion.span initial={{
            opacity: 0,
            scale: 0.94
          }} animate={{
            opacity: loading ? 0 : 1,
            scale: loading ? 0.94 : 1
          }} transition={{
            duration: 0.45
          }} className="inline-flex items-center gap-2 px-4 py-1.5 text-xs border border-gold bg-white/35 backdrop-blur-sm text-maroon rounded-full">
              <FaMagic className="text-gold" />
              Genie-Curated Event Plans
            </motion.span>
            <motion.p initial={{
            opacity: 0,
            y: 10
          }} animate={{
            opacity: loading ? 0 : 1,
            y: loading ? 10 : 0
          }} transition={{
            duration: 0.5,
            delay: 0.12
          }} className="text-sm font-semibold tracking-wide text-maroon mt-6">
              Ready Celebrations, Chosen for You
            </motion.p>
            <motion.h1 initial={{
            opacity: 0,
            y: 18
          }} animate={{
            opacity: loading ? 0 : 1,
            y: loading ? 18 : 0
          }} transition={{
            duration: 0.6,
            delay: 0.22
          }} className="font-berkshire text-3xl md:text-4xl lg:text-5xl leading-tight text-text-dark mt-3 max-w-lg mx-auto">
              Discover an Event You&apos;ll Love,
              <br />
              Then Make It Truly Yours
            </motion.h1>
            <motion.p initial={{
            opacity: 0
          }} animate={{
            opacity: loading ? 0 : 1
          }} transition={{
            duration: 0.5,
            delay: 0.34
          }} className="text-text-soft text-sm leading-6 mt-5 max-w-md mx-auto">
              Explore ready event plans, choose the style you love, or
              personalize any celebration with WishGenie AI.
            </motion.p>
            <motion.div initial={{
            opacity: 0,
            y: 14
          }} animate={{
            opacity: loading ? 0 : 1,
            y: loading ? 14 : 0
          }} transition={{
            duration: 0.5,
            delay: 0.44
          }} className="flex flex-col sm:flex-row flex-wrap justify-center gap-3 mt-8">
              <button onClick={() => document.getElementById("ready-plans")?.scrollIntoView({
              behavior: "smooth"
            })} className="btn-primary h-11 px-5 rounded-full text-sm shadow-[0_8px_22px_rgba(212,175,55,.25)] flex items-center justify-center gap-2">
                <FaMagic className="text-gold-soft" />
                Browse Ready Plans
              </button>
              <button onClick={() => navigate("/plan-event")} className="btn-outline h-11 px-5 rounded-full text-sm shadow-[0_8px_22px_rgba(139,42,92,.12)] flex items-center justify-center gap-2">
                <FaMagic />
                Create with AI
              </button>
            </motion.div>
          </div>
          <motion.div initial={{
          x: 45,
          opacity: 0
        }} animate={{
          x: loading ? 45 : 0,
          opacity: loading ? 0 : 1,
          y: [0, 5, 0]
        }} transition={{
          y: {
            duration: 6.5,
            repeat: Infinity,
            ease: "easeInOut"
          },
          default: {
            duration: 0.7,
            ease: "easeOut"
          }
        }} className="hidden lg:block p-2 rounded-tr-[4.5rem] rounded-bl-[4.5rem] rounded-tl-2xl rounded-br-2xl bg-white/55 border border-gold/60 shadow-[0_0_34px_rgba(139,42,92,.18)] rotate-2">
            <img src="/images/eve-2.png" className="h-80 w-full object-cover rounded-tr-[4rem] rounded-bl-[4rem] rounded-tl-xl rounded-br-xl" />
          </motion.div>
        </div>
      </section>
      <section className="max-w-6xl mx-auto px-5 -mt-5 relative z-10">
        <motion.div initial={{
        opacity: 0,
        y: 12
      }} animate={{
        opacity: loading ? 0 : 1,
        y: loading ? 12 : 0
      }} transition={{
        duration: 0.55,
        delay: 0.48
      }} className="grid grid-cols-2 md:grid-cols-4 rounded-full md:rounded-[2rem] border border-gold/45 bg-[#f7dfe2]/45 backdrop-blur-xl shadow-[0_14px_35px_rgba(139,42,92,.1)] overflow-hidden">
          {[[FaMagic, "60+", "Ready Plans"], [FaCalendarAlt, "6", "Event Categories"], [FaMapMarkerAlt, "Multiple", "Cities"], [FaLayerGroup, "3", "Package Styles"]].map(([Icon, value, label]) => <motion.div whileHover={{
          y: -3,
          backgroundColor: "rgba(255,255,255,.26)"
        }} key={label} className="text-center p-4 md:p-5 border-b md:border-b-0 md:border-r last:border-r-0 border-gold/20">
              <Icon className="mx-auto text-gold mb-2" />
              <b className="text-maroon text-lg">{value}</b>
              <p className="text-xs text-text-soft mt-1">{label}</p>
            </motion.div>)}
        </motion.div>
      </section>
      <section id="ready-plans" className="max-w-6xl mx-auto px-5 py-14">
        <div className="text-center">
          <p className="text-xs font-semibold tracking-wide text-maroon mb-3 inline-flex items-center gap-2">
            <FaMagic className="text-gold" /> Find Your Celebration
          </p>
          <h2 className="font-berkshire text-3xl text-text-dark">
            What Are You Celebrating?
          </h2>
          <p className="text-text-soft mt-2">
            Choose a celebration and let the Genie reveal plans made for your
            style, city and guests.
          </p>
        </div>
        <div className="flex overflow-x-auto gap-3 py-7">
          {categories.map(([id, label, Icon]) => <button key={id} onClick={() => {
          setCategory(id);
          setTradition(null);
          setEventMode(null);
          setOccasion("all");
        }} className={`relative shrink-0 min-w-28 px-4 py-3 border rounded-tl-2xl rounded-br-2xl rounded-tr-lg rounded-bl-lg text-sm font-semibold flex items-center gap-2 shadow-sm transition-all hover:-translate-y-0.5 ${category === id ? "border-gold bg-[#f7dfe2]/55 text-maroon shadow-[0_0_16px_rgba(212,175,55,.24)]" : "border-maroon/20 bg-white/55 text-text-dark hover:border-gold"}`}>
              <Icon className={category === id ? "text-gold" : "text-maroon"} />
              {label}
              <FaStar className="absolute right-2 top-2 text-[7px] text-gold/70" />
            </button>)}
        </div>
        {category === "wedding" && <div className="mb-7">
            <p className="text-xs text-center text-text-soft mb-4">
              Wedding{" "}
              <span className={tradition ? "text-gold" : "text-maroon font-semibold"}>
                › Tradition
              </span>{" "}
              <span className={eventMode ? "text-gold" : ""}>› Venue Type</span>{" "}
              <span className={eventMode ? "text-maroon font-semibold" : ""}>
                › Occasion
              </span>
            </p>
            <AnimatePresence mode="wait">
              {!tradition ? <motion.div key="tradition" initial={{
            opacity: 0,
            y: 10
          }} animate={{
            opacity: 1,
            y: 0
          }} exit={{
            opacity: 0,
            y: -10,
            scale: 0.96
          }} className="max-w-xl mx-auto">
                  <h3 className="font-berkshire text-2xl text-text-dark text-center mb-4">
                    Choose Wedding Tradition
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <button onClick={() => setTradition("muslim")} className="p-5 text-left border border-maroon/20 bg-white/55 rounded-tl-3xl rounded-br-3xl hover:border-gold">
                      <FaRing className="text-gold text-xl mb-2" />
                      <b>Muslim Wedding</b>
                      <p className="text-xs text-text-soft mt-1">
                        Explore Pakistani wedding traditions and celebrations.
                      </p>
                    </button>
                    <button onClick={() => {
                setTradition("christian");
                setEventMode("venue");
              }} className="p-5 text-left border border-maroon/20 bg-white/55 rounded-tr-3xl rounded-bl-3xl hover:border-gold">
                      <FaBuilding className="text-gold text-xl mb-2" />
                      <b>Christian Wedding</b>
                      <p className="text-xs text-text-soft mt-1">
                        Explore engagement, church ceremony and reception plans.
                      </p>
                    </button>
                  </div>
                </motion.div> : tradition === "muslim" && !eventMode ? <motion.div key="mode" initial={{
            opacity: 0,
            y: 10
          }} animate={{
            opacity: 1,
            y: 0
          }} exit={{
            opacity: 0,
            y: -10,
            scale: 0.96
          }} className="max-w-xl mx-auto">
                  <button onClick={() => setTradition(null)} className="text-sm text-maroon mb-3 flex items-center gap-2">
                    <FaArrowLeft /> Back
                  </button>
                  <h3 className="font-berkshire text-2xl text-text-dark text-center mb-4">
                    Where Will You Celebrate?
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <button onClick={() => setEventMode("home")} className="p-5 text-left border border-maroon/20 bg-white/55 rounded-tl-3xl rounded-br-3xl hover:border-gold">
                      <FaHome className="text-gold text-xl mb-2" />
                      <b>Home Event</b>
                      <p className="text-xs text-text-soft mt-1">
                        Flexible decor areas and an optional menu.
                      </p>
                    </button>
                    <button onClick={() => setEventMode("venue")} className="p-5 text-left border border-maroon/20 bg-white/55 rounded-tr-3xl rounded-bl-3xl hover:border-gold">
                      <FaBuilding className="text-gold text-xl mb-2" />
                      <b>Venue Event</b>
                      <p className="text-xs text-text-soft mt-1">
                        A complete banquet, hall, garden or outdoor plan.
                      </p>
                    </button>
                  </div>
                </motion.div> : <motion.div key="occasion" initial={{
            opacity: 0,
            y: 10
          }} animate={{
            opacity: 1,
            y: 0
          }} className="max-w-4xl mx-auto">
                  <button onClick={() => tradition === "christian" ? (setTradition(null), setEventMode(null)) : setEventMode(null)} className="text-sm text-maroon mb-3 flex items-center gap-2">
                    <FaArrowLeft /> Back
                  </button>
                  <h3 className="font-berkshire text-2xl text-text-dark text-center mb-4">
                    Choose Wedding Occasion
                  </h3>
                  <div className="flex flex-wrap gap-3 justify-center">
                    {["all", ...weddingOccasionOptions].map(name => <button key={name} onClick={() => setOccasion(name)} className={`h-11 px-5 rounded-full border text-sm backdrop-blur-sm ${occasion === name ? "border-gold bg-[#f7dfe2]/60 text-maroon shadow-[0_0_14px_rgba(212,175,55,.2)]" : "border-maroon/20 bg-white/45 text-text-soft"}`}>
                        <FaMagic className="inline mr-2 text-gold" />
                        {name === "all" ? "All Occasions" : name}
                      </button>)}
                  </div>
                </motion.div>}
            </AnimatePresence>
          </div>}
        <div className="space-y-3 mb-7">
          <label className="relative">
            <FaSearch className="absolute top-4 left-4 text-gold" />
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search celebrations, themes, cities or event plans..." className="w-full h-12 px-12 pr-10 rounded-full border-2 border-maroon/35 bg-[#f7dfe2]/35 backdrop-blur-sm shadow-sm focus:border-gold focus:shadow-[0_0_15px_rgba(212,175,55,.22)] outline-none transition-all" />
            {query && <button onClick={() => setQuery("")} className="absolute right-4 top-3 text-maroon">
                <FaTimes />
              </button>}
          </label>
          <div className="flex flex-wrap justify-end gap-3">
            <select value={budgetFilter} onChange={e => setBudgetFilter(e.target.value)} className="h-11 px-3 rounded-xl border-2 border-maroon/25 bg-white/55 text-sm focus:border-gold outline-none">
              <option value="all">Any Budget</option>
              <option value="150">Under Rs. 150k</option>
              <option value="300">Rs. 150k-300k</option>
              <option value="500">Rs. 300k-500k</option>
              <option value="800">Rs. 500k-800k</option>
              <option value="801">Above Rs. 800k</option>
            </select>
            <select value={sort} onChange={e => setSort(e.target.value)} className="h-11 px-4 rounded-xl border-2 border-maroon/25 bg-white/55 text-sm focus:border-gold outline-none">
              <option value="popular">Most Popular</option>
              <option value="rating">Highest Rated</option>
              <option value="budget">Budget Friendly</option>
              <option value="luxury">Luxury First</option>
            </select>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm text-text-soft mb-5">
          <span>{visible.length} plans found</span>
          {(query || budgetFilter !== "all" || sort !== "popular") && <button onClick={() => {
          setQuery("");
          setBudgetFilter("all");
          setSort("popular");
        }} className="text-maroon underline text-xs">
              Clear All
            </button>}
        </div>
        {eventsError ? <div className="rounded-2xl border-2 border-maroon/20 bg-white/80 p-8 text-center">
            <p className="font-semibold text-maroon">Event plans could not be loaded.</p>
            <p className="mt-2 text-sm text-text-soft">{eventsError}</p>
            <button onClick={() => window.location.reload()} className="mt-5 rounded-full border-2 border-gold bg-maroon px-5 py-2 text-sm font-semibold text-white">Retry</button>
          </div> : visible.length ? <>
            <motion.div layout className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {pagePlans.map(plan => <motion.article layout key={plan.id} initial={{
            opacity: 0,
            y: 28,
            scale: 0.97,
            filter: "blur(4px)"
          }} whileInView={{
            opacity: 1,
            y: 0,
            scale: 1,
            filter: "blur(0px)"
          }} viewport={{
            once: true,
            amount: 0.15
          }} transition={{
            duration: 0.55,
            delay: pagePlans.indexOf(plan) % 6 * 0.07,
            ease: "easeOut"
          }} whileHover={{
            y: -7
          }} className="group h-[430px] bg-white/85 backdrop-blur-sm overflow-hidden border-[2.5px] border-maroon/30 hover:border-gold rounded-t-[2.25rem] rounded-br-[2.25rem] rounded-bl-xl shadow-[inset_0_0_0_1px_rgba(212,175,55,.16),0_12px_28px_rgba(139,42,92,.12)] hover:shadow-[inset_0_0_0_1px_rgba(212,175,55,.4),0_16px_34px_rgba(212,175,55,.2)] flex flex-col">
                  <div className="h-52 relative overflow-hidden rounded-t-[2.1rem]">
                    <img src={plan.image} alt="" onError={event => {
                event.currentTarget.src = eventFallback(plan);
              }} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
                    <span className="absolute top-3 left-3 bg-maroon text-white text-xs px-2 py-1 rounded">
                      {plan.occasion || plan.tradition}
                    </span>
                    <button onClick={() => toggle("events", plan)} className="absolute top-3 right-3 p-2 bg-white rounded-full">
                      {isSaved("events", plan.id) ? <FaHeart className="text-maroon" /> : <FaRegHeart />}
                    </button>
                    <span className="absolute bottom-3 left-3 bg-white/90 px-2 py-1 text-xs font-semibold text-maroon rounded">
                      From Rs.{" "}
                      {(plan.price + (eventMode === "home" && withMenu ? plan.guests * 650 : 0)).toLocaleString()}
                    </span>
                    <span className="absolute bottom-3 right-3 bg-maroon/90 text-white px-2 py-1 text-[10px] rounded-full">
                      {eventMode === "home" ? "Home Event" : "Venue Event"}
                    </span>
                  </div>
                  <div className="p-4 flex flex-col flex-1">
                    <h3 className="font-berkshire text-xl text-text-dark line-clamp-1">
                      {plan.title}
                    </h3>
                    <p className="text-sm text-text-soft mt-1 line-clamp-2">
                      {plan.description}
                    </p>
                    <div className="flex gap-3 text-xs text-text-soft mt-3">
                      <span>
                        <FaUsers className="inline mr-1" />
                        {plan.guests}
                      </span>
                      <span>
                        <FaMapMarkerAlt className="inline mr-1" />
                        {cardCity(plan)}
                      </span>
                      <span>
                        <FaStar className="inline mr-1 text-gold" />
                        {plan.rating.toFixed(1)}
                      </span>
                    </div>
                    <p className="text-[11px] text-maroon mt-2">
                      Decor · Stage · Seating · Lighting
                    </p>
                    <button onClick={() => {
                setSelected({
                  ...plan,
                  city: cardCity(plan),
                  country: homeLocation.country
                });
                setGuests(plan.guests);
              }} className="btn-primary w-full mt-auto flex items-center justify-center gap-2">
                      <FaMagic className="text-gold-soft" /> View Plan
                    </button>
                    {eventMode === "home" && <button onClick={() => setWithMenu(value => !value)} className="text-[11px] text-maroon mt-2 flex items-center gap-2">
                        <span className={`w-7 h-4 rounded-full p-0.5 ${withMenu ? "bg-gold" : "bg-maroon/20"}`}>
                          <span className={`block w-3 h-3 rounded-full bg-white transition-transform ${withMenu ? "translate-x-3" : ""}`} />
                        </span>
                        {withMenu ? `With Menu + Rs. ${(plan.guests * 650).toLocaleString()}` : "Without Menu"}
                      </button>}
                    <button onClick={() => navigate("/plan-event", {
                state: {
                  prompt: `Customize ${plan.title} in ${cardCity(plan)} for ${plan.guests} guests.`
                }
              })} className="text-xs text-maroon mt-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      Customize with Genie
                    </button>
                  </div>
                </motion.article>)}
            </motion.div>
            <div className="flex justify-center items-center gap-4 mt-9">
              <button onClick={() => setPage(value => Math.max(1, value - 1))} disabled={page === 1} className="btn-outline disabled:opacity-40">
                <FaChevronLeft />
              </button>
              <span className="text-sm text-text-soft">
                Page {page} of {totalPages}
              </span>
              <button onClick={() => setPage(value => Math.min(totalPages, value + 1))} disabled={page === totalPages} className="btn-outline disabled:opacity-40">
                <FaChevronRight />
              </button>
            </div>
          </> : <div className="text-center py-20">
            <FaSearch className="mx-auto text-gold text-3xl" />
            <h3 className="font-berkshire text-2xl mt-4">
              The Genie Couldn&apos;t Find a Matching Plan
            </h3>
            <button onClick={() => {
          setCategory("all");
          setQuery("");
        }} className="btn-outline mt-4">
              Clear Filters
            </button>
          </div>}
      </section>
      <AnimatePresence>
        {selected && <motion.div className="fixed inset-0 z-[70] bg-[#2D1B3D]/70 backdrop-blur-xl p-4 grid place-items-center" initial={{
        opacity: 0
      }} animate={{
        opacity: 1
      }} exit={{
        opacity: 0
      }}>
            <motion.div initial={{
          scale: 0.94,
          y: 18
        }} animate={{
          scale: 1,
          y: 0
        }} className="bg-white/95 max-w-5xl max-h-[88vh] w-full rounded-t-[3rem] rounded-br-[3rem] rounded-bl-2xl overflow-hidden grid md:grid-cols-2 border border-gold/70 shadow-[0_0_45px_rgba(212,175,55,.28)]">
              <div className="p-3 bg-white/40">
                <img src={selected.images?.[0] || selected.image} alt="" onError={event => {
              event.currentTarget.src = eventFallback(selected);
            }} className="w-full h-64 md:h-[calc(100%-62px)] object-cover rounded-tr-[3rem]" />
                <div className="mt-3 flex gap-2">
                  {(selected.images || [selected.image]).map((image, index) => <img key={image} src={image} alt="Event plan gallery" onError={event => {
                event.currentTarget.src = eventFallback(selected);
              }} className="h-12 w-16 rounded-md border border-gold/50 object-cover" />)}
                </div>
              </div>
              <div className="p-6 relative overflow-y-auto">
                <button onClick={() => setSelected(null)} className="absolute right-4 top-4 w-9 h-9 rounded-full bg-maroon text-white grid place-items-center shadow-lg">
                  <FaTimes />
                </button>
                <span className="text-xs text-maroon">
                  {selected.tradition}
                </span>
                <h2 className="font-berkshire text-3xl text-text-dark mt-1">
                  {selected.title}
                </h2>
                <p className="text-sm text-text-soft mt-3">
                  {selected.city} · {selected.indoor ? "Indoor" : "Outdoor"} ·
                  Up to {guests} guests
                </p>
                <p className="text-sm text-text-soft mt-3">
                  {selected.description}
                </p>
                <div className="grid grid-cols-3 gap-2 mt-5">
                  {Object.keys(packages).map(name => <button key={name} onClick={() => setPackageName(name)} className={`p-3 border rounded-tl-xl rounded-br-xl text-left text-xs transition-all ${packageName === name ? "border-gold bg-gold/15 shadow-[0_0_15px_rgba(212,175,55,.2)]" : "border-maroon/15 bg-white"}`}>
                      <b className="block text-sm">{name}</b>
                      <span className="text-text-soft">
                        {name === "Modern" ? "Clean and contemporary" : name === "Traditional" ? "Rich cultural detail" : "Grand designer styling"}
                      </span>
                    </button>)}
                </div>
                <label className="block text-sm mt-4">
                  Guests
                  <input type="number" min="20" value={guests} onChange={e => setGuests(Number(e.target.value) || 20)} className="ml-2 border p-1 w-20" />
                </label>
                {eventMode === "home" && <button onClick={() => setWithMenu(value => !value)} className="mt-4 w-full flex justify-between items-center rounded-xl border border-gold/50 bg-[#f7dfe2]/40 p-3 text-sm text-maroon">
                    <span>
                      {withMenu ? "Menu included" : "Menu not included"}
                    </span>
                    <span className={`w-9 h-5 rounded-full p-0.5 ${withMenu ? "bg-gold" : "bg-maroon/20"}`}>
                      <span className={`block w-4 h-4 rounded-full bg-white transition-transform ${withMenu ? "translate-x-4" : ""}`} />
                    </span>
                  </button>}
                <p className="font-bold text-maroon text-xl mt-4">
                  Estimated Rs. {estimatedTotal.toLocaleString()}
                </p>
                <p className="text-xs text-text-soft mt-2">
                  Includes: {packages[packageName].includes.join(", ")}
                </p>
                <div className="grid grid-cols-2 gap-3 mt-5">
                  <button onClick={choose} className="btn-primary">
                    Choose This Plan
                  </button>
                  <button onClick={() => navigate("/plan-event", {
                state: {
                  prompt: `Plan a ${selected.title} in ${selected.city} inspired by this event, using a ${packageName} package for approximately ${guests} guests.`
                }
              })} className="btn-outline">
                    Customize with AI
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>}
      </AnimatePresence>
      <AnimatePresence>
        {planned && <motion.div initial={{
        opacity: 0
      }} animate={{
        opacity: 1
      }} exit={{
        opacity: 0
      }} className="fixed inset-0 z-[75] bg-[#2D1B3D]/70 backdrop-blur-xl p-4 grid place-items-center">
            <motion.div initial={{
          scale: 0.95,
          y: 16
        }} animate={{
          scale: 1,
          y: 0
        }} className="relative max-w-3xl w-full max-h-[88vh] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden bg-[radial-gradient(circle_at_90%_8%,rgba(212,175,55,.22),transparent_26%),linear-gradient(135deg,rgba(255,255,255,.98),rgba(247,223,226,.88))] border-2 border-gold rounded-t-[4rem] rounded-br-[4rem] rounded-bl-[2.5rem] shadow-[inset_0_0_0_2px_rgba(139,42,92,.08),0_0_46px_rgba(212,175,55,.28)] p-7">
              <button onClick={() => setPlanned(null)} className="absolute right-5 top-5 w-9 h-9 bg-maroon text-white rounded-full grid place-items-center">
                <FaTimes />
              </button>
              <p className="text-maroon text-sm">
                <FaMagic className="inline text-gold mr-2" />
                Your Planned Event
              </p>
              <h3 className="font-berkshire text-3xl text-text-dark mt-2">
                {planned.title}
              </h3>
              <div className="grid md:grid-cols-2 gap-4 mt-6 text-sm">
                <div className="bg-[#f7dfe2]/45 p-4 rounded-xl">
                  <p>
                    <b>Tradition / Category:</b> {planned.tradition}
                  </p>
                  <p className="mt-2">
                    <b>Occasion:</b> {planned.occasion || planned.type}
                  </p>
                  <p className="mt-2">
                    <b>Package:</b> {planned.packageName}
                  </p>
                  <p className="mt-2">
                    <b>Event Type:</b>{" "}
                    {planned.eventMode === "home" ? "Home Event" : "Venue Event"}
                  </p>
                </div>
                <div className="bg-[#f7dfe2]/45 p-4 rounded-xl">
                  <p>
                    <b>Location:</b> {planned.city}, {planned.country}
                  </p>
                  <p className="mt-2">
                    <b>Setting:</b> {planned.indoor ? "Indoor" : "Outdoor"}
                  </p>
                  <p className="mt-2">
                    <b>Guests:</b> {planned.guests}
                  </p>
                  <p className="mt-2">
                    <b>Theme:</b> {planned.theme}
                  </p>
                </div>
              </div>
              <div className="mt-5">
                <h4 className="font-semibold text-text-dark">
                  Included Features
                </h4>
                <div className="flex flex-wrap gap-2 mt-2">
                  {planned.includes.map(item => <span key={item} className="text-xs px-3 py-1 rounded-full bg-gold/15 text-maroon">
                      {item}
                    </span>)}
                </div>
              </div>
              <div className="mt-5 border-t border-gold/35 pt-4">
                <div className="flex justify-between text-sm">
                  <span>Base plan</span>
                  <span>
                    Rs. {Math.round(planned.total * 0.7).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-sm mt-2">
                  <span>Guest adjustment</span>
                  <span>
                    Rs. {Math.round(planned.total * 0.3).toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-maroon text-xl mt-4">
                  <span>Estimated Total</span>
                  <span>Rs. {planned.total.toLocaleString()}</span>
                </div>
              </div>
              <button onClick={() => {
            const content = `<html><body><h1>WishGenie Event Plan Estimate</h1><h2>${planned.title}</h2><p>Package: ${planned.packageName}</p><p>Location: ${planned.city}, ${planned.country}</p><p>Guests: ${planned.guests}</p><p>Included: ${planned.includes.join(", ")}</p><h2>Estimated Total: Rs. ${planned.total.toLocaleString()}</h2><p>This document is an estimated event plan. Final pricing may vary depending on venue availability, date, selected services and customization.</p></body></html>`;
            const url = URL.createObjectURL(new Blob([content], {
              type: "text/html"
            }));
            const link = document.createElement("a");
            link.href = url;
            link.download = "wishgenie-event-estimate.html";
            link.click();
            URL.revokeObjectURL(url);
          }} className="btn-outline w-full mt-6">
                Download Estimate
              </button>
              {!plannedAction && <button onClick={() => setPlannedAction("decision")} className="btn-primary w-full mt-3">
                  <FaCheck className="inline mr-2" />I Planned My Event
                </button>}
              {plannedAction === "decision" && <div className="grid grid-cols-2 gap-3 mt-4">
                  <button onClick={savePlannedEventPlan} className="btn-primary">
                    Save
                  </button>
                  <button onClick={() => {
              setPlanned(null);
              setPlannedAction(null);
            }} className="btn-outline">
                    Discard
                  </button>
                </div>}
              {plannedAction === "saved" && <div className="grid grid-cols-2 gap-3 mt-4">
                  <button onClick={() => navigate("/services")} className="btn-outline">
                    Explore Services
                  </button>
                  <button onClick={() => navigate("/cake-builder")} className="btn-primary">
                    Go to Cake Builder
                  </button>
                </div>}
            </motion.div>
          </motion.div>}
      </AnimatePresence>
      {planned && <aside className="hidden">
          <button onClick={() => setPlanned(null)} className="absolute right-3 top-3">
            <FaTimes />
          </button>
          <p className="text-maroon text-sm">Your Planned Event</p>
          <h3 className="font-berkshire text-2xl text-text-dark">
            {planned.title}
          </h3>
          <p className="text-sm text-text-soft mt-1">
            {planned.packageName} · {planned.guests} guests · {planned.city}
          </p>
          <p className="font-bold text-maroon mt-3">
            Rs. {planned.total.toLocaleString()}
          </p>
          <button onClick={() => {
        const text = `WishGenie Event Plan Estimate\n${planned.title}\n${planned.packageName}\nGuests: ${planned.guests}\nEstimated Total: Rs. ${planned.total.toLocaleString()}`;
        const url = URL.createObjectURL(new Blob([text], {
          type: "text/plain"
        }));
        const link = document.createElement("a");
        link.href = url;
        link.download = "wishgenie-estimate.txt";
        link.click();
        URL.revokeObjectURL(url);
      }} className="btn-outline w-full mt-3">
            Download Estimate
          </button>
          <button onClick={savePlannedEventPlan} className="btn-primary w-full mt-2">
            <FaCheck className="inline mr-2" />I Planned My Event
          </button>
        </aside>}
    </div>;
}
