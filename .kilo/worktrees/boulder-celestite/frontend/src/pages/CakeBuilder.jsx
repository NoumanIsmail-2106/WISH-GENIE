import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FaMagic, FaHistory, FaSave, FaUndo, FaSearch, FaHeart, FaStar, FaCheckCircle, FaTimes, FaSpinner } from "react-icons/fa";
import { GiCakeSlice } from "react-icons/gi";
import toast from "react-hot-toast";
import client from "../api/client";
import { generateCakeDesign, listGeneratedCakeDesigns, selectCakeDesign } from "../api/cakeDesignApi";
import { getSiteContent } from "../api/contentApi";
const servicesProgressKey = "wishgenie_services_progress";
const weightOptions = ["1 KG", "2 KG", "3 KG", "5 KG"];
const flavourOptions = ["Chocolate", "Vanilla", "Red Velvet", "Pineapple", "Strawberry", "Black Forest", "Butterscotch", "Mango", "Other"];
const selectionLabels = {
  services: "Keep the Services cake",
  ai: "Keep the AI-generated Cake Builder cake",
  both: "Keep both"
};
const readJson = (key, fallback = null) => {
  try {
    const value = JSON.parse(localStorage.getItem(key) || "null");
    return value ?? fallback;
  } catch {
    return fallback;
  }
};
const readServicesProgress = () => readJson(servicesProgressKey, {}) || {};
const isCakeService = service => service?.category === "cakes" || service?.category === "cake" || service?.id === "cake-builder-custom" || service?.source === "cake-builder";
const isCakeBuilderService = service => service?.id === "cake-builder-custom" || service?.source === "cake-builder";
const servicePrice = service => Number(service?.selectedPrice || service?.price || 0);
const sumServices = services => (services || []).reduce((sum, service) => sum + servicePrice(service), 0);
const detailsFromCake = cake => ({
  weight: cake?.weight || "1 KG",
  customWeight: weightOptions.includes(cake?.weight) ? "" : cake?.weight || "",
  theme: cake?.theme || "",
  cakeType: cake?.cakeType || "",
  flavour: cake?.flavour || cake?.flavor || "Chocolate",
  customNotes: cake?.customNotes || cake?.selectedDetails?.customNotes || ""
});
const normalizedDetails = details => ({
  weight: (details.customWeight || details.weight || "1 KG").trim(),
  theme: (details.theme || "").trim(),
  cakeType: (details.cakeType || "").trim(),
  flavour: (details.flavour || "Chocolate").trim(),
  customNotes: (details.customNotes || "").trim()
});
const cakeServiceFrom = (cake, details, userSelection = "ai") => {
  const selected = normalizedDetails(details);
  return {
    id: "cake-builder-custom",
    cakeDesignId: cake._id || cake.id,
    name: cake.name || "AI-generated Cake Builder cake",
    title: cake.name || "AI-generated Cake Builder cake",
    category: "cakes",
    source: "cake-builder",
    price: cake.price,
    selectedPrice: cake.price,
    selectedPackage: "AI-generated Cake Builder cake",
    image: cake.url || cake.image,
    description: cake.description,
    originalPrompt: cake.prompt,
    customization: {
      prompt: cake.prompt,
      description: cake.description,
      weight: selected.weight,
      theme: selected.theme,
      cakeType: selected.cakeType,
      flavor: selected.flavour,
      flavour: selected.flavour,
      customNotes: selected.customNotes,
      price: cake.price,
      image: cake.url || cake.image,
      userSelection
    }
  };
};
const planSelectionFrom = service => service ? {
  id: String(service.id || service.cakeDesignId || service.name || "cake"),
  category: service.category || "cakes",
  name: service.name || service.title || "Cake",
  price: service.price || 0,
  selectedPrice: service.selectedPrice || service.price || 0,
  image: service.image,
  customization: service.customization || service
} : null;
const activePlanFrom = plans => (plans || []).find(plan => plan.active && plan.status === "saved") || (plans || []).find(plan => plan.status === "saved") || (plans || []).find(plan => plan.status === "draft") || null;
const baseTotalFor = plan => {
  if (!plan) return 0;
  const cakeInServices = plan.cake && (plan.services || []).some(service => service.id === plan.cake.id);
  const currentCakeTotal = plan.cake && !cakeInServices ? servicePrice(plan.cake) : 0;
  return Math.max(0, Number(plan.totalAmount || 0) - sumServices(plan.services) - currentCakeTotal);
};
const localPlanPayload = () => {
  const saved = readJson("wishgenie_saved_plan", {}) || {};
  return {
    title: saved.title || saved.event || saved.name || "Cake Builder Cake",
    source: saved.title || saved.event || saved.name ? "events" : "planner",
    city: saved.city || "",
    country: saved.country || "",
    guests: saved.guests || saved.guestCount || 0,
    totalAmount: Number(saved.total || saved.totalCost || 0)
  };
};
const CakeSuggestionSkeleton = () => <motion.div key="generating-cake-skeleton" initial={{
  opacity: 0,
  scale: 0.96
}} animate={{
  opacity: 1,
  scale: 1
}} exit={{
  opacity: 0,
  scale: 0.98
}} transition={{
  duration: 0.24
}} className="rounded-2xl overflow-hidden border-3 border-gold/40 bg-white/60 shadow-lg shadow-gold/10">
    <div className="relative h-40 overflow-hidden bg-gradient-to-br from-maroon/10 via-gold/20 to-white">
      <div className="absolute inset-0 animate-pulse bg-gradient-to-r from-transparent via-white/45 to-transparent" />
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="rounded-full bg-white/75 p-3 shadow-md backdrop-blur-sm">
          <FaSpinner className="h-6 w-6 animate-spin text-maroon" />
        </div>
      </div>
    </div>
    <div className="p-3">
      <div className="h-3 w-full rounded-full bg-maroon/10" />
      <div className="mt-2 h-3 w-3/4 rounded-full bg-maroon/10" />
      <div className="mt-3 flex items-center justify-between">
        <div className="h-4 w-20 rounded-full bg-gold/40" />
        <div className="flex items-center gap-0.5">
          {[0, 1, 2, 3, 4].map(value => <FaStar key={value} className="h-3 w-3 text-gold/40" />)}
        </div>
      </div>
      <div className="mt-3 h-3 w-14 rounded-full bg-maroon/15" />
    </div>
  </motion.div>;
const SelectionPreviewSkeleton = () => <motion.div key="selection-preview-skeleton" initial={{
  opacity: 0,
  y: 20
}} animate={{
  opacity: 1,
  y: 0
}} exit={{
  opacity: 0,
  y: 12
}} transition={{
  duration: 0.24
}} className="glass-card p-6">
    <h3 className="font-berkshire text-xl text-text-dark mb-4 flex items-center gap-2">
      <FaHeart className="text-gold" /> Your Selection Preview
    </h3>
    <div className="flex flex-col sm:flex-row gap-6">
      <div className="relative w-full sm:w-48 h-48 rounded-2xl overflow-hidden bg-gradient-to-br from-maroon/10 via-gold/20 to-white">
        <div className="absolute inset-0 animate-pulse bg-gradient-to-r from-transparent via-white/45 to-transparent" />
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="rounded-full bg-white/75 p-3 shadow-md backdrop-blur-sm">
            <FaSpinner className="h-6 w-6 animate-spin text-maroon" />
          </div>
        </div>
      </div>
      <div className="flex-1">
        <div className="h-6 w-36 rounded-full bg-maroon/10" />
        <div className="mt-3 h-3 w-full rounded-full bg-maroon/10" />
        <div className="mt-2 h-3 w-4/5 rounded-full bg-maroon/10" />
        <div className="mt-5 flex items-center gap-4">
          <div className="flex items-center gap-1">
            {[0, 1, 2, 3, 4].map(value => <FaStar key={value} className="h-4 w-4 text-gold/40" />)}
          </div>
          <div className="h-6 w-28 rounded-full bg-gold/35" />
        </div>
        <div className="mt-4 h-10 w-full rounded-full bg-gold/35 sm:w-40" />
      </div>
    </div>
  </motion.div>;
function CakeBuilder() {
  const [occasion, setOccasion] = useState("wedding");
  const [prompt, setPrompt] = useState("");
  const [history, setHistory] = useState([]);
  const [selectedCake, setSelectedCake] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [gallery, setGallery] = useState([]);
  const [activeCake, setActiveCake] = useState(null);
  const [detailsDraft, setDetailsDraft] = useState(detailsFromCake(null));
  const [showAllergyInput, setShowAllergyInput] = useState(false);
  const [replacementCake, setReplacementCake] = useState(null);
  const [savingSelection, setSavingSelection] = useState(false);
  const [demoPrompts, setDemoPrompts] = useState([]);
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("wishgenie_cake_builder_prompt");
      if (!raw) return;
      const handoff = JSON.parse(raw);
      if (handoff?.prompt) {
        setPrompt(handoff.prompt);
        if (handoff.occasion) setOccasion(handoff.occasion);
        toast.success(`Loaded inspiration from ${handoff.sourceTitle || "Gallery"}.`);
      }
      sessionStorage.removeItem("wishgenie_cake_builder_prompt");
    } catch {
      sessionStorage.removeItem("wishgenie_cake_builder_prompt");
    }
  }, []);
  useEffect(() => {
    let active = true;
    getSiteContent("cakeBuilder").then(response => {
      if (active) setDemoPrompts(response.data?.data?.demoPrompts || []);
    }).catch(() => {
      if (active) setDemoPrompts([]);
    });
    listGeneratedCakeDesigns({
      limit: 50
    }).then(response => {
      if (!active) return;
      setGallery(response.data || []);
    }).catch(() => {
      if (active) setGallery([]);
    });
    return () => {
      active = false;
    };
  }, []);
  const suggestions = gallery;
  const openCakeDetails = cake => {
    setActiveCake(cake);
    setDetailsDraft(detailsFromCake(cake));
    setShowAllergyInput(Boolean(cake?.customNotes || cake?.selectedDetails?.customNotes));
  };
  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.error("Please describe your dream cake!");
      return;
    }
    const newHistoryItem = {
      id: Date.now(),
      prompt: prompt,
      occasion: occasion,
      timestamp: new Date().toLocaleTimeString()
    };
    setHistory([newHistoryItem, ...history.slice(0, 4)]);
    setIsGenerating(true);
    try {
      const response = await generateCakeDesign({
        prompt: prompt.trim(),
        occasion
      });
      const cake = response.data;
      setGallery(current => [cake, ...current.filter(item => item.id !== cake.id)]);
      setSelectedCake(cake);
      toast.success("AI cake image generated.");
    } catch (error) {
      toast.error(error.message || "We could not generate the cake image.");
    } finally {
      setIsGenerating(false);
    }
  };
  const handleOccasionChange = newOccasion => {
    setOccasion(newOccasion);
  };
  const ensurePlanContext = async (updatedServices, planCake, selectionMode) => {
    const user = readJson("wishgenie_user", null);
    if (!user?.isLoggedIn) return null;
    const services = updatedServices.map(planSelectionFrom);
    const cake = planSelectionFrom(planCake);
    const plansResponse = await client.get("/plans");
    let plan = activePlanFrom(plansResponse.data || []);
    const local = localPlanPayload();
    const payload = {
      title: plan?.title || local.title,
      source: plan?.source || local.source,
      city: plan?.city || local.city,
      country: plan?.country || local.country,
      guests: plan?.guests || local.guests,
      services,
      cake,
      cakeSelectionMode: selectionMode,
      totalAmount: (plan ? baseTotalFor(plan) : Math.max(local.totalAmount, 0)) + sumServices(updatedServices),
      currentStage: "cake-builder-selected",
      status: "saved",
      active: true
    };
    if (!plan) {
      try {
        const created = await client.post("/plans", payload);
        plan = created.data;
      } catch (error) {
        if (error.status !== 409) throw error;
        const refreshed = await client.get("/plans");
        plan = activePlanFrom(refreshed.data || []);
      }
    }
    if (!plan) throw new Error("We could not prepare your planning summary for this cake.");
    return {
      id: plan._id,
      services,
      cake,
      totalAmount: payload.totalAmount
    };
  };
  const syncLocalSavedPlan = (updatedServices, planCake, selectionMode) => {
    const saved = readJson("wishgenie_saved_plan", null);
    if (!saved) return;
    const savedServices = Array.isArray(saved.services) ? saved.services : [];
    const baseTotal = Math.max(0, Number(saved.total || saved.totalCost || 0) - sumServices(savedServices));
    const nextTotal = baseTotal + sumServices(updatedServices);
    localStorage.setItem("wishgenie_saved_plan", JSON.stringify({
      ...saved,
      services: updatedServices,
      cake: planCake,
      cakeSelectionMode: selectionMode,
      total: nextTotal,
      totalCost: nextTotal
    }));
  };
  const commitCakeSelection = async (cake, details, progress, services, selectionMode = "ai") => {
    setSavingSelection(true);
    const cakeService = cakeServiceFrom(cake, details, selectionMode);
    const existingServiceCake = services.find(service => isCakeService(service) && !isCakeBuilderService(service));
    const updatedServices = selectionMode === "services" ? services : selectionMode === "both" ? [...services.filter(service => !isCakeBuilderService(service)), cakeService] : [...services.filter(service => !isCakeService(service)), cakeService];
    const planCake = selectionMode === "services" ? existingServiceCake : cakeService;
    try {
      const planContext = await ensurePlanContext(updatedServices, planCake, selectionMode);
      const selected = normalizedDetails(details);
      await selectCakeDesign(cake._id || cake.id, {
        ...selected,
        price: cake.price,
        userSelection: selectionLabels[selectionMode],
        planId: planContext?.id,
        planServices: planContext?.services,
        planCake: planContext?.cake,
        totalAmount: planContext?.totalAmount
      });
      localStorage.setItem("wishgenie_services_progress", JSON.stringify({
        ...progress,
        selectedServices: updatedServices,
        cakeBuilderCake: cakeService,
        cakeBuilderSelectionMode: selectionMode
      }));
      syncLocalSavedPlan(updatedServices, planCake, selectionMode);
      setSelectedCake(cake);
      setActiveCake(null);
      setReplacementCake(null);
      toast.success("Cake selected and added to your event summary.");
    } catch (error) {
      toast.error(error.message || "We could not save this cake selection.");
    } finally {
      setSavingSelection(false);
    }
  };
  const addCakeToEvent = (cake, details) => {
    const progress = readServicesProgress();
    const services = Array.isArray(progress.selectedServices) ? progress.selectedServices : [];
    const existingCake = services.find(isCakeService);
    if (existingCake) {
      setReplacementCake({
        cake,
        details,
        progress,
        services
      });
      return;
    }
    commitCakeSelection(cake, details, progress, services, "ai");
  };
  const loadHistoryPrompt = historyItem => {
    setPrompt(historyItem.prompt);
    setOccasion(historyItem.occasion);
    toast.success("Loading previous design...");
  };
  const handleSaveToEvent = () => {
    if (!selectedCake) {
      toast.error("Please select a cake design first!");
      return;
    }
    openCakeDetails(selectedCake);
  };
  return <div className="pt-32 pb-16 min-h-screen">
      <div className="container mx-auto px-4">
        <motion.section initial={{
        opacity: 0,
        y: 18
      }} animate={{
        opacity: 1,
        y: 0
      }} className="mb-8 overflow-hidden rounded-t-[3rem] rounded-br-[3rem] border-2 border-maroon/25 bg-white/65 px-6 py-8 text-center shadow-lg backdrop-blur-sm">
          <span className="inline-flex items-center gap-2 rounded-full border-2 border-gold bg-[#fff8eb] px-4 py-2 text-sm font-semibold text-maroon">
            <GiCakeSlice /> WishGenie Cake Studio
          </span>
          <h1 className="mt-4 font-berkshire text-3xl text-text-dark md:text-4xl">
            Design a Cake as Unique as Your Celebration
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-text-soft">
            Bring your celebration idea to life with cake inspiration made
            around your colors, theme and occasion.
          </p>
        </motion.section>
        {}
        <div className="text-center mb-8">
          <div className="section-badge">🎂 WOW Feature</div>
          <h1 className="section-title">AI Cake Builder</h1>
          <p className="section-subtitle">
            Describe your dream cake — AI brings it to life!
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {}
          <div className="lg:col-span-1 space-y-6">
            {}
            <div className="glass-card p-6">
              <h3 className="font-berkshire text-xl text-text-dark mb-4 flex items-center gap-2">
                <FaMagic className="text-gold" /> Describe Your Dream Cake
              </h3>

              {}
              <div className="mb-4">
                <label className="block text-text-dark text-sm font-semibold mb-2">
                  Occasion
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {["wedding", "birthday", "engagement"].map(occ => <button type="button" key={occ} onClick={() => handleOccasionChange(occ)} className={`min-h-9 rounded-full px-2 py-1.5 text-xs font-semibold leading-tight capitalize transition-all ${occasion === occ ? "bg-gradient-to-r from-maroon to-maroon-light text-white" : "bg-white/50 text-text-soft border border-maroon/15 hover:border-gold"}`}>
                      {occ === "wedding" && "💒 Wedding"}
                      {occ === "birthday" && "🎂 Birthday"}
                      {occ === "engagement" && "💍 Engagement"}
                    </button>)}
                </div>
              </div>

              {}
              <textarea value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="e.g., heart shape, purple cream, 3 tier, butterfly topping, golden drip, chocolate flavor..." className="w-full p-3 bg-white/50 border-2 border-maroon/20 rounded-xl focus:border-gold focus:outline-none transition-colors resize-none text-text-dark placeholder-text-soft/50" rows="4" />
              <div className="mt-3">
                <p className="text-xs font-semibold text-text-soft">
                  Try a cake idea
                </p>
                <div className="mt-2 flex max-h-28 flex-wrap gap-2 overflow-y-auto pr-1">
                  {demoPrompts.map(demo => <button key={demo} type="button" onClick={() => setPrompt(demo)} className="rounded-full border border-maroon/30 bg-white/70 px-3 py-1 text-xs text-maroon transition hover:border-gold hover:bg-[#fff8eb]">
                      {demo}
                    </button>)}
                </div>
              </div>

              {}
              <button type="button" onClick={handleGenerate} disabled={isGenerating} aria-busy={isGenerating} className="w-full mt-4 bg-gradient-to-r from-maroon to-maroon-light text-white py-3 rounded-full font-semibold flex items-center justify-center gap-2 hover:shadow-lg transition-all disabled:cursor-wait disabled:opacity-70">
                {isGenerating ? <FaSpinner className="animate-spin" /> : <FaSearch />}{" "}
                {isGenerating ? "Generating AI Cake..." : "Generate Suggestions"}
              </button>
            </div>

            {}
            {history.length > 0 && <div className="glass-card p-6">
                <h3 className="font-berkshire text-lg text-text-dark mb-3 flex items-center gap-2">
                  <FaHistory className="text-gold" /> Recent Edits
                </h3>
                <div className="space-y-2">
                  {history.map(item => <button key={item.id} onClick={() => loadHistoryPrompt(item)} className="w-full text-left p-2 bg-white/50 rounded-lg hover:bg-white/70 transition-colors group">
                      <p className="text-sm text-text-dark truncate">
                        {item.prompt}
                      </p>
                      <p className="text-xs text-text-soft">
                        {item.timestamp} • {item.occasion}
                      </p>
                    </button>)}
                </div>
              </div>}

            {}
            <div className="bg-gold/10 rounded-2xl p-4 border border-gold/30">
              <p className="text-sm text-text-dark font-semibold">✨ Pro Tip</p>
              <p className="text-xs text-text-soft">
                Be specific! Add colors, tiers, flavors, and toppings for better
                results.
              </p>
            </div>
          </div>

          {}
          <div className="lg:col-span-2 space-y-6">
            {}
            <div className="glass-card p-6">
              <h3 className="font-berkshire text-xl text-text-dark mb-4 flex items-center gap-2">
                <GiCakeSlice className="text-gold" /> AI Suggestions
              </h3>

              {suggestions.length === 0 && !isGenerating ? <div className="py-8" /> : <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-2 gap-4">
                  <AnimatePresence initial={false}>
                    {isGenerating && <CakeSuggestionSkeleton />}
                    {suggestions.map((cake, index) => <motion.div key={cake.id} initial={{
                opacity: 0,
                scale: 0.9
              }} animate={{
                opacity: 1,
                scale: 1
              }} exit={{
                opacity: 0,
                scale: 0.98
              }} transition={{
                delay: index * 0.05
              }} whileHover={{
                y: -5,
                scale: 1.02
              }} className={`cursor-pointer rounded-2xl overflow-hidden border-3 transition-all ${selectedCake?.id === cake.id ? "border-gold shadow-lg shadow-gold/20" : "border-maroon/15 hover:border-gold/50"}`} onClick={() => openCakeDetails(cake)}>
                      <div className="relative h-40 overflow-hidden">
                        <img src={cake.url} alt={cake.prompt} className="w-full h-full object-cover hover:scale-110 transition-transform duration-300" />
                        {selectedCake?.id === cake.id && <div className="absolute top-2 right-2 bg-gold rounded-full p-1">
                            <FaCheckCircle className="w-4 h-4 text-maroon-dark" />
                          </div>}
                        <div className="absolute bottom-2 left-2 bg-black/50 backdrop-blur-sm rounded-full px-2 py-0.5">
                          <span className="text-white text-xs">
                            {cake.tier}
                          </span>
                        </div>
                      </div>
                      <div className="p-3">
                        <p className="text-xs text-text-soft line-clamp-2">
                          {cake.description || cake.prompt}
                        </p>
                        <div className="flex justify-between items-center mt-2">
                          <span className="text-maroon font-bold text-sm">
                            PKR {cake.price.toLocaleString()}
                          </span>
                          <div className="flex items-center gap-0.5">
                            <FaStar className="w-3 h-3 text-gold" />
                            <FaStar className="w-3 h-3 text-gold" />
                            <FaStar className="w-3 h-3 text-gold" />
                            <FaStar className="w-3 h-3 text-gold" />
                            <FaStar className="w-3 h-3 text-gold/50" />
                          </div>
                        </div>
                        <button type="button" onClick={event => {
                    event.stopPropagation();
                    openCakeDetails(cake);
                  }} className="mt-2 text-xs text-maroon underline">
                          Details
                        </button>
                      </div>
                    </motion.div>)}
                  </AnimatePresence>
                </div>}
            </div>

            {}
            <AnimatePresence mode="wait">
              {isGenerating ? <SelectionPreviewSkeleton /> : selectedCake && <motion.div key={selectedCake.id} initial={{
            opacity: 0,
            y: 20
          }} animate={{
            opacity: 1,
            y: 0
          }} exit={{
            opacity: 0,
            y: 12
          }} className="glass-card p-6">
                <h3 className="font-berkshire text-xl text-text-dark mb-4 flex items-center gap-2">
                  <FaHeart className="text-gold" /> Your Selection Preview
                </h3>
                <div className="flex flex-col sm:flex-row gap-6">
                  <div className="w-full sm:w-48 h-48 rounded-2xl overflow-hidden">
                    <img src={selectedCake.url} alt={selectedCake.prompt} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-berkshire text-lg text-text-dark">
                      {selectedCake.tier} Cake
                    </h4>
                    <p className="text-text-soft text-sm mt-1">
                      {selectedCake.description || selectedCake.prompt}
                    </p>
                    <div className="flex items-center gap-4 mt-3">
                      <div className="flex items-center gap-1">
                        <FaStar className="w-4 h-4 text-gold" />
                        <FaStar className="w-4 h-4 text-gold" />
                        <FaStar className="w-4 h-4 text-gold" />
                        <FaStar className="w-4 h-4 text-gold" />
                        <FaStar className="w-4 h-4 text-gold" />
                      </div>
                      <span className="text-maroon font-bold text-xl">
                        PKR {selectedCake.price.toLocaleString()}
                      </span>
                    </div>

                    <button onClick={handleSaveToEvent} className="mt-4 w-full sm:w-auto bg-gradient-to-r from-gold to-gold-soft text-maroon-dark py-2 px-6 rounded-full font-semibold flex items-center justify-center gap-2 hover:shadow-lg transition-all">
                      <FaSave /> Save to My Event
                    </button>
                  </div>
                </div>
              </motion.div>}
            </AnimatePresence>

            {}
            <div className="text-center text-text-soft text-sm">
              <p className="flex items-center justify-center gap-2">
                <FaUndo className="text-gold" />
                Edit unlimited times — AI keeps suggesting new designs!
              </p>
            </div>
          </div>
        </div>
        <AnimatePresence>
          {activeCake && <motion.div initial={{
          opacity: 0
        }} animate={{
          opacity: 1
        }} exit={{
          opacity: 0
        }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={() => setActiveCake(null)}>
              <motion.div initial={{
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
          }} onClick={event => event.stopPropagation()} className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-t-[3rem] rounded-br-[3rem] border-3 border-gold bg-[#fffaf8] p-5 shadow-2xl md:p-7">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-maroon">
                      {activeCake.theme}
                    </p>
                    <h2 className="font-berkshire text-3xl text-text-dark">
                      {activeCake.name}
                    </h2>
                  </div>
                  <button type="button" aria-label="Close cake details" onClick={() => setActiveCake(null)} className="rounded-full p-2 text-maroon hover:bg-gold/10">
                    <FaTimes />
                  </button>
                </div>
                <div className="mt-5 grid gap-6 md:grid-cols-2">
                  <img src={activeCake.url} alt={activeCake.name} className="h-72 w-full rounded-2xl bg-white/60 object-contain p-2" />
                  <div>
                    <p className="text-sm text-text-soft">
                      {activeCake.description}
                    </p>
                    <div className="mt-5 space-y-3 text-sm">
                      <label className="block border-b border-maroon/10 pb-3 font-semibold">
                        Cake Weight
                        <div className="mt-2 flex flex-wrap gap-2">
                          {weightOptions.map(value => <button key={value} type="button" onClick={() => setDetailsDraft(current => ({
                      ...current,
                      weight: value,
                      customWeight: ""
                    }))} className={`rounded-full border-2 px-3 py-1 text-xs font-semibold transition ${detailsDraft.weight === value && !detailsDraft.customWeight ? "border-gold bg-[#f7dfe2]/70 text-maroon" : "border-maroon/25 text-maroon"}`}>
                              {value}
                            </button>)}
                        </div>
                        <input value={detailsDraft.customWeight} onChange={event => setDetailsDraft(current => ({
                    ...current,
                    customWeight: event.target.value,
                    weight: "Custom"
                  }))} placeholder="Custom weight" className="mt-2 w-full rounded-xl border-2 border-maroon/20 p-2 text-sm font-normal focus:border-gold focus:outline-none" />
                      </label>
                      <label className="block border-b border-maroon/10 pb-3 font-semibold">
                        Cake Theme
                        <input value={detailsDraft.theme} onChange={event => setDetailsDraft(current => ({
                    ...current,
                    theme: event.target.value
                  }))} placeholder="Theme" className="mt-2 w-full rounded-xl border-2 border-maroon/20 p-2 text-sm font-normal focus:border-gold focus:outline-none" />
                      </label>
                      <label className="block border-b border-maroon/10 pb-3 font-semibold">
                        Cake Type
                        <input value={detailsDraft.cakeType} onChange={event => setDetailsDraft(current => ({
                    ...current,
                    cakeType: event.target.value
                  }))} placeholder="Cake type" className="mt-2 w-full rounded-xl border-2 border-maroon/20 p-2 text-sm font-normal focus:border-gold focus:outline-none" />
                      </label>
                      <label className="block border-b border-maroon/10 pb-3 font-semibold">
                        Flavour
                        <select value={detailsDraft.flavour} onChange={event => setDetailsDraft(current => ({
                    ...current,
                    flavour: event.target.value
                  }))} className="mt-2 w-full rounded-xl border-2 border-maroon/20 p-2 text-sm font-normal focus:border-gold focus:outline-none">
                          {flavourOptions.map(value => <option key={value} value={value}>{value}</option>)}
                        </select>
                      </label>
                    </div>
                    {showAllergyInput && <label className="mt-5 block text-sm font-semibold">
                        Allergies / Dislikes / Preferences
                        <textarea value={detailsDraft.customNotes} onChange={event => setDetailsDraft(current => ({
                    ...current,
                    customNotes: event.target.value
                  }))} placeholder="Allergic to nuts, no chocolate, less sugar, eggless, gluten-free..." className="mt-2 w-full rounded-xl border-2 border-maroon/25 p-3 text-sm font-normal focus:border-gold focus:outline-none" rows="3" />
                      </label>}
                    <div className="mt-6 flex flex-wrap gap-3">
                      <button type="button" onClick={() => setShowAllergyInput(true)} className="rounded-full border-2 border-maroon px-5 py-2 text-sm font-semibold text-maroon transition hover:border-gold hover:bg-[#fff8eb]">
                        Customize
                      </button>
                      <button type="button" disabled={savingSelection} onClick={() => addCakeToEvent(activeCake, detailsDraft)} className="rounded-full border-2 border-gold bg-maroon px-5 py-2 text-sm font-semibold text-white transition hover:border-gold hover:bg-maroon-light disabled:opacity-60">
                        {savingSelection ? "Saving..." : "Select"}
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>}
          {replacementCake && <motion.div initial={{
          opacity: 0
        }} animate={{
          opacity: 1
        }} exit={{
          opacity: 0
        }} className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 p-4" onClick={() => setReplacementCake(null)}>
              <motion.div initial={{
            scale: 0.94
          }} animate={{
            scale: 1
          }} onClick={event => event.stopPropagation()} className="w-full max-w-md rounded-t-[2.5rem] rounded-br-[2.5rem] border-2 border-gold bg-[#fffaf8] p-6 text-center shadow-2xl">
                <h2 className="font-berkshire text-2xl">
                  What would you like to keep?
                </h2>
                <p className="mt-3 text-sm text-text-soft">
                  You already have a cake in your plan. Choose how this
                  AI-generated Cake Builder cake should be saved.
                </p>
                <div className="mt-6 grid gap-3">
                  <button type="button" disabled={savingSelection} onClick={() => commitCakeSelection(replacementCake.cake, replacementCake.details, replacementCake.progress, replacementCake.services, "services")} className="rounded-full border-2 border-maroon px-5 py-2 text-sm font-semibold text-maroon transition hover:border-gold disabled:opacity-60">
                    Keep the Services cake
                  </button>
                  <button type="button" disabled={savingSelection} onClick={() => commitCakeSelection(replacementCake.cake, replacementCake.details, replacementCake.progress, replacementCake.services, "ai")} className="rounded-full border-2 border-gold bg-maroon px-5 py-2 text-sm font-semibold text-white disabled:opacity-60">
                    Keep the AI-generated Cake Builder cake
                  </button>
                  <button type="button" disabled={savingSelection} onClick={() => commitCakeSelection(replacementCake.cake, replacementCake.details, replacementCake.progress, replacementCake.services, "both")} className="rounded-full border-2 border-gold bg-[#fff8eb] px-5 py-2 text-sm font-semibold text-maroon transition hover:bg-gold/15 disabled:opacity-60">
                    Keep both
                  </button>
                </div>
              </motion.div>
            </motion.div>}
        </AnimatePresence>
      </div>
    </div>;
}
export default CakeBuilder;
