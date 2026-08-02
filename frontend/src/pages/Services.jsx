import { useState, useEffect, useMemo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FaStar, FaTimes, FaHeart, FaRegHeart, FaDownload, FaBalanceScale, FaCheckCircle, FaTools, FaClipboardList, FaUser } from "react-icons/fa";
import { Sparkles, Camera, Brush, Music, Volume2, CakeSlice, Crown, Sun, Gem, Footprints } from "lucide-react";
import toast from "react-hot-toast";
import { useLanguage } from "../context/LanguageContext";
import { useWishlist } from "../context/WishlistContext";
import { listServices } from "../api/catalogApi";
import { getSiteContent } from "../api/contentApi";
import client from "../api/client";
import { resolveCatalogImage } from "../utils/catalogImages";
const serviceIconMap = {
  Sparkles,
  Camera,
  Brush,
  Music,
  Volume2,
  CakeSlice,
  Crown,
  Sun,
  Gem,
  Footprints,
};
const normalizeServiceCategories = categories => (Array.isArray(categories) ? categories : []).map(category => ({
  ...category,
  icon: serviceIconMap[category.icon] || Sparkles,
}));
const servicesProgressKey = "wishgenie_services_progress";
const readServicesProgress = () => {
  try {
    const progress = JSON.parse(localStorage.getItem(servicesProgressKey) || "null");
    return progress && typeof progress === "object" ? progress : {};
  } catch {
    return {};
  }
};
const serviceDetailText = service => {
  if (service?.source === "cake-builder" || service?.customization?.prompt) {
    const details = service.customization || {};
    return [details.weight, details.theme, details.cakeType, details.flavour || details.flavor, details.customNotes].filter(Boolean).join(" · ");
  }
  if (service?.dressOptions) {
    const rental = service.dressOptions.fulfillment === "rent" ? ` · Rental · ${service.dressOptions.rentalDuration} · ${service.dressOptions.pickupMethod}` : "";
    return `${service.dressOptions.size} · ${service.dressOptions.color} · Qty ${service.dressOptions.quantity}${rental}`;
  }
  if (service?.customization) {
  }
  return `${service?.selectedPackage || "Curated"} selection`;
};
const readCurrentUser = () => {
  try {
    return JSON.parse(localStorage.getItem("wishgenie_user") || "null");
  } catch {
    return null;
  }
};
const planSelectionFromService = service => ({
  id: String(service.id || service._id || service.name || service.category),
  category: service.category,
  name: service.name || service.title || service.category,
  title: service.title || service.name,
  description: service.description,
  selectedPackage: service.selectedPackage,
  price: Number(service.price || service.selectedPrice || 0),
  selectedPrice: Number(service.selectedPrice || service.price || 0),
  image: service.image,
  source: service.source,
  customization: service.customization,
  dressOptions: service.dressOptions,
  rentalDetails: service.rentalDetails
});
function Services() {
  const navigate = useNavigate();
  const {
    t
  } = useLanguage();
  const [activeCategory, setActiveCategory] = useState(() => readServicesProgress().activeCategory || "dressup");
  const [selectedPackage, setSelectedPackage] = useState(() => readServicesProgress().selectedPackage || {});
  const [selectedServices, setSelectedServices] = useState(() => Array.isArray(readServicesProgress().selectedServices) ? readServicesProgress().selectedServices : []);
  const [serviceCatalogue, setServiceCatalogue] = useState([]);
  const [categories, setCategories] = useState([]);
  const [serviceConfig, setServiceConfig] = useState({});
  const [servicesError, setServicesError] = useState("");
  const [compareList, setCompareList] = useState(() => Array.isArray(readServicesProgress().compareList) ? readServicesProgress().compareList : []);
  const [showCompare, setShowCompare] = useState(false);
  const [selectedService, setSelectedService] = useState(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [showFullDetail, setShowFullDetail] = useState(false);
  const [eventPlan, setEventPlan] = useState(null);
  const [showSummary, setShowSummary] = useState(() => Boolean(readServicesProgress().showSummary));
  const [dressStep, setDressStep] = useState(() => readServicesProgress().dressup?.step || "shopper");
  const [dressChoices, setDressChoices] = useState(() => readServicesProgress().dressup?.choices || {
    gender: "",
    tradition: "",
    occasion: ""
  });
  const [dressConfig, setDressConfig] = useState(() => readServicesProgress().dressup?.config || {
    size: "M",
    color: "Ivory",
    quantity: 1,
    fulfillment: "purchase",
    rentalDuration: "2-days",
    pickupMethod: "Home Delivery",
    rentalAgreementAccepted: false
  });
  const [footwearGender, setFootwearGender] = useState(() => readServicesProgress().footwear?.gender || "");
  const [jewelleryConfig, setJewelleryConfig] = useState(() => readServicesProgress().jewellery?.config || {
    color: "#8B2A5C",
    metal: "Gold",
    gemstone: "Kundan",
    jhoomar: true,
    quantity: 1
  });
  const [footwearConfig, setFootwearConfig] = useState(() => readServicesProgress().footwear?.config || {
    size: "",
    color: "Ivory",
    quantity: 1
  });
  const [makeupConfig, setMakeupConfig] = useState(() => readServicesProgress().makeup || {
    intro: false,
    step: 1,
    look: "",
    tier: "",
    brand: "",
    addons: [],
    date: "",
    time: "",
    city: "",
    country: "",
    location: "Salon"
  });
  const [hennaConfig, setHennaConfig] = useState(() => readServicesProgress().henna || {
    intro: false,
    step: 1,
    occasion: "",
    style: "",
    coverageAreas: [],
    people: 1,
    date: "",
    time: "",
    city: "",
    address: "",
    location: "At Home"
  });
  const [genieHidden, setGenieHidden] = useState(() => sessionStorage.getItem("wishgenie_studio_genie_hidden") === "true");
  const [entryConfig, setEntryConfig] = useState(() => readServicesProgress().entry || {
    intro: false,
    step: 1,
    style: null,
    addons: [],
    date: "",
    city: "",
    setting: "",
    guests: 0
  });
  const [cakeConfig, setCakeConfig] = useState(() => readServicesProgress().cake || {
    intro: false,
    cake: null,
    step: 1,
    weight: "1 kg",
    tiers: "Single",
    flavor: "Vanilla",
    frosting: "Buttercream",
    dietary: [],
    allergy: "None",
    message: "",
    delivery: "Pickup",
    address: "",
    deliveryDate: "",
    deliveryTime: ""
  });
  const [facialConfig, setFacialConfig] = useState(() => readServicesProgress().facial || {
    intro: false,
    step: 1,
    tone: "",
    type: "",
    concern: "",
    preference: "No Preference",
    budget: "5000-10000",
    kit: null,
    addons: []
  });
  const [djConfig, setDjConfig] = useState(() => readServicesProgress().dj || {
    intro: false,
    step: 1,
    pack: null,
    genres: [],
    duration: 4,
    effects: [],
    city: "",
    guestRequests: true,
    clean: false
  });
  const [soundConfig, setSoundConfig] = useState(() => readServicesProgress().sound || {
    intro: false,
    step: 1,
    program: "",
    venue: "Indoor",
    guests: 80,
    wired: 0,
    wireless: 0,
    equipment: [],
    duration: 2
  });
  const restoredNoticeShown = useRef(false);
  const serviceSyncTimerRef = useRef(null);
  const {
    toggle: toggleWishlistItem,
    isSaved
  } = useWishlist();
  useEffect(() => {
    try {
      setEventPlan(JSON.parse(localStorage.getItem("wishgenie_saved_plan") || "null") || readServicesProgress().eventContext || null);
    } catch {
      setEventPlan(null);
    }
  }, []);
  useEffect(() => {
    let active = true;
    getSiteContent("services").then(response => {
      if (!active) return;
      const data = response.data?.data || {};
      setCategories(normalizeServiceCategories(data.categories));
      setServiceConfig(data);
    }).catch(() => {
      if (!active) return;
      setCategories([]);
      setServiceConfig({});
    });
    listServices({
      limit: 500,
      sort: "name"
    }).then(response => {
      if (!active) return;
      setServiceCatalogue((response.data || []).map(service => ({
        ...service,
        ...(service.metadata || {}),
        id: service._id,
        image: resolveCatalogImage({ title: service.name || service.title, category: service.category, fallback: service.images?.[0] || service.metadata?.image || "" }),
        rating: service.metadata?.rating ?? 0,
        reviews: service.metadata?.reviews ?? 0,
        location: service.metadata?.location || "",
        features: service.metadata?.features || []
      })));
      setServicesError("");
    }).catch(error => {
      if (active) setServicesError(error.message || "Services could not be loaded.");
    });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    const saved = readServicesProgress();
    if (saved.updatedAt && !restoredNoticeShown.current) {
      restoredNoticeShown.current = true;
      toast.success("Your previous choices have been restored", {
        id: "services-progress-restored"
      });
    }
  }, []);
  useEffect(() => {
    if (!eventPlan?.city) return;
    setMakeupConfig(current => current.city ? current : {
      ...current,
      city: eventPlan.city
    });
    setHennaConfig(current => current.city ? current : {
      ...current,
      city: eventPlan.city
    });
  }, [eventPlan?.city]);
  useEffect(() => {
    try {
      const location = JSON.parse(localStorage.getItem("wishgenie_location") || "null");
      if (location?.city) setMakeupConfig(current => current.city ? current : {
        ...current,
        city: location.city,
        country: location.country || ""
      });
    } catch {}
  }, []);
  useEffect(() => {
    const progress = {
      activeCategory,
      selectedPackage,
      selectedServices,
      compareList,
      showSummary,
      eventContext: eventPlan,
      dressup: {
        step: dressStep,
        choices: dressChoices,
        config: dressConfig,
        selectedDressId: selectedServices.find(service => service.category === "dressup")?.id || null
      },
      jewellery: {
        config: jewelleryConfig,
        selectedSetId: selectedServices.find(service => service.category === "jewellery")?.id || null
      },
      footwear: {
        gender: footwearGender,
        config: footwearConfig,
        selectedPairId: selectedServices.find(service => service.category === "footwear")?.id || null
      },
      makeup: makeupConfig,
      henna: hennaConfig,
      entry: entryConfig,
      cake: cakeConfig,
      facial: facialConfig,
      dj: djConfig,
      sound: soundConfig,
      updatedAt: new Date().toISOString()
    };
    try {
      localStorage.setItem(servicesProgressKey, JSON.stringify(progress));
      window.dispatchEvent(new CustomEvent("wishgenie:planning-updated", {
        detail: {
          source: "services"
        }
      }));
    } catch {}
  }, [activeCategory, selectedPackage, selectedServices, compareList, showSummary, eventPlan, dressStep, dressChoices, dressConfig, jewelleryConfig, footwearGender, footwearConfig, makeupConfig, hennaConfig, entryConfig, cakeConfig, facialConfig, djConfig, soundConfig]);
  useEffect(() => {
    const refreshFromSummary = event => {
      if (event?.detail?.source === "services") return;
      const progress = readServicesProgress();
      if (Array.isArray(progress.selectedServices)) setSelectedServices(progress.selectedServices);
      try {
        const savedPlan = JSON.parse(localStorage.getItem("wishgenie_saved_plan") || "null");
        setEventPlan(savedPlan || progress.eventContext || null);
      } catch {
        setEventPlan(progress.eventContext || null);
      }
    };
    window.addEventListener("wishgenie:planning-updated", refreshFromSummary);
    return () => window.removeEventListener("wishgenie:planning-updated", refreshFromSummary);
  }, []);
  useEffect(() => {
    const modalOpen = showDetailModal || showCompare || showSummary;
    const previousOverflow = document.body.style.overflow;
    if (modalOpen) document.body.style.overflow = "hidden";
    const onKeyDown = event => {
      if (event.key === "Escape") {
        setShowDetailModal(false);
        setShowCompare(false);
        setShowSummary(false);
        setShowFullDetail(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [showDetailModal, showCompare, showSummary]);
  const filteredServices = serviceCatalogue.filter(service => service.category === activeCategory);
  const dressCards = useMemo(() => {
    if (dressStep !== "cards") return [];
    const names = dressChoices.tradition === "Muslim Wedding" ? dressChoices.gender === "Male" ? ["Ivory Embroidered Sherwani", "Classic Prince Coat", "Midnight Walima Suit", "Heritage Achkan", "Pastel Nikkah Kurta Set", "Velvet Baraat Sherwani", "Jodhpuri Formal Set", "Minimal Nikkah Ensemble", "Contemporary Indo-Western", "Ivory Waistcoat Set", "Embroidered Kurta Pajama", "Classic Reception Tuxedo"] : ["Ivory Nikkah Lehenga", "Mehendi Sharara", "Mayo Silk Dress", "Walima Maxi", "Red Bridal Lehenga", "Traditional Gharara", "Pastel Engagement Gown", "Maroon Bridal Pishwas", "Gold Reception Lehenga", "Floral Bridal Shower Dress", "Contemporary Saree", "Luxury Bridal Ensemble"] : dressChoices.gender === "Male" ? ["Classic Black Tuxedo", "Navy Three-Piece Suit", "White Dinner Jacket", "Church Ceremony Formal Suit", "Modern Groom Tuxedo", "Charcoal Tailored Suit", "Reception Velvet Jacket", "Formal Waistcoat Ensemble", "Burgundy Reception Suit", "Beige Day-Ceremony Suit", "Luxury Midnight Tuxedo", "Black Tie Evening Suit"] : ["Classic White Wedding Gown", "Lace Church Gown", "Satin A-Line Bridal Dress", "Cathedral Train Gown", "Minimal White Gown", "Reception Evening Gown", "Engagement Cocktail Dress", "Floral Bridal Shower Dress", "Mermaid Wedding Gown", "Ball-Gown Bridal Dress", "Modest Church Wedding Gown", "Luxury Beaded Reception Gown"];
    const image = dressChoices.gender === "Male" ? "https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=900" : "https://images.unsplash.com/photo-1594552072238-b8a33785b261?w=900";
    return serviceCatalogue.filter(dress => dress.category === "dressup" && dress.gender === dressChoices.gender && dress.tradition === dressChoices.tradition && dress.occasion === dressChoices.occasion).map(dress => ({
      ...dress,
      title: dress.name,
      location: eventPlan?.city || dress.location || "Karachi"
    }));
  }, [dressStep, dressChoices, eventPlan, serviceCatalogue]);
  const occasionOptions = dressChoices.tradition === "Muslim Wedding" ? dressChoices.gender === "Male" ? ["Engagement", "Nikkah", "Mehendi", "Baraat", "Walima"] : ["Bridal Shower", "Engagement", "Mayo", "Mehendi", "Nikkah", "Baraat", "Walima"] : dressChoices.gender === "Male" ? ["Engagement", "Church Wedding Ceremony", "Wedding Reception"] : ["Bridal Shower", "Engagement", "Church Wedding Ceremony", "Wedding Reception"];
  const dressStepOptions = dressStep === "shopper" ? ["Male", "Female"] : dressStep === "tradition" ? ["Muslim Wedding", "Christian Wedding"] : dressStep === "occasion" ? occasionOptions : ["Purchase", "Rent"];
  const eventDate = eventPlan?.eventDate || eventPlan?.date || "";
  const deliveryInfo = useMemo(() => {
    if (!eventDate) return {
      status: "Event date needed",
      arrival: "Add an event date to confirm delivery.",
      unavailable: false
    };
    const event = new Date(`${eventDate}T12:00:00`);
    if (Number.isNaN(event.getTime())) return {
      status: "Event date needed",
      arrival: "Add a valid event date to confirm delivery.",
      unavailable: false
    };
    const normal = new Date(event);
    normal.setDate(normal.getDate() - 7);
    const urgent = new Date();
    urgent.setDate(urgent.getDate() + 1);
    const unavailable = urgent > event;
    return {
      status: unavailable ? "Unavailable for this date" : "Available",
      arrival: unavailable ? "Urgent delivery would arrive after the event." : normal.toLocaleDateString("en-PK", {
        day: "numeric",
        month: "long",
        year: "numeric"
      }),
      unavailable
    };
  }, [eventDate]);
  const getPackagePrice = (service, packageType) => {
    const pkg = packageType || selectedPackage[service.id] || selectedPackage.global || "basic";
    if (pkg === "basic") return service.priceBasic || service.price;
    if (pkg === "premium") return service.pricePremium || service.price * 1.4;
    return service.pricePlatinum || service.price * 1.8;
  };
  const handlePackageChange = (serviceId, packageType) => {
    setSelectedPackage({
      ...selectedPackage,
      [serviceId]: packageType
    });
  };
  const toggleSelectService = (service, packageType = "basic") => {
    const existing = selectedServices.find(s => s.id === service.id);
    if (existing) {
      setSelectedServices(selectedServices.filter(s => s.id !== service.id));
      toast.success(`Removed ${service.name}`);
    } else {
      const price = getPackagePrice(service, packageType);
      setSelectedServices([...selectedServices, {
        ...service,
        selectedPackage: packageType,
        selectedPrice: price
      }]);
      toast.success(`Added ${service.name} to your plan`);
    }
  };
  const toggleWishlist = (service, e) => {
    e.stopPropagation();
    const saved = isSaved("services", service.id);
    toggleWishlistItem("services", {
      ...service,
      title: service.name
    });
    toast.success(saved ? "Removed from wishlist" : "Added to wishlist", {
      id: "service-wishlist"
    });
  };
  const toggleCompare = (service, e) => {
    e.stopPropagation();
    if (compareList.includes(service.id)) {
      setCompareList(compareList.filter(id => id !== service.id));
    } else if (compareList.length && serviceCatalogue.find(item => item.id === compareList[0])?.category !== service.category) {
      toast.error("Compare items from the same category only.", {
        id: "compare-category"
      });
    } else if (compareList.length < 3) {
      setCompareList([...compareList, service.id]);
    } else {
      toast.error("Can only compare up to 3 services");
    }
  };
  const openServiceModal = service => {
    setSelectedService(service);
    const saved = selectedServices.find(selected => selected.id === service.id);
    if (service.category === "dressup") setDressConfig(current => {
      const savedOptions = saved?.dressOptions || {};
      const activeFulfillment = current.fulfillment || savedOptions.fulfillment || "purchase";
      return {
        ...current,
        ...savedOptions,
        size: savedOptions.size || current.size || service.sizes?.[1] || "M",
        color: savedOptions.color || current.color || "Ivory",
        quantity: savedOptions.quantity || current.quantity || 1,
        fulfillment: activeFulfillment,
        rentalDuration: current.rentalDuration || savedOptions.rentalDuration || "2-days",
        pickupMethod: current.pickupMethod || savedOptions.pickupMethod || "Home Delivery",
        rentalAgreementAccepted: current.rentalAgreementAccepted ?? savedOptions.rentalAgreementAccepted ?? false
      };
    });
    if (service.category === "jewellery") {
      setJewelleryConfig(saved?.customization || {
        color: "#8B2A5C",
        metal: service.metal || "Gold",
        gemstone: service.gemstone || "Kundan",
        jhoomar: true,
        quantity: 1
      });
    }
    if (service.category === "footwear") setFootwearConfig({
      ...(saved?.customization || {
        size: "",
        color: service.colors?.[0] || "Ivory",
        quantity: 1
      })
    });
    setShowDetailModal(true);
    setShowFullDetail(false);
  };
  const confirmAccessorySelection = type => {
    const config = type === "jewellery" ? jewelleryConfig : footwearConfig;
    if (type === "footwear" && !config.size) {
      toast.error("Select a valid shoe size", {
        id: "footwear-size"
      });
      return;
    }
    if (type === "footwear" && deliveryInfo.unavailable) return;
    const premium = type === "jewellery" ? jewelleryCustomizationPrice() : 0;
    const selection = {
      ...selectedService,
      selectedPackage: "Purchase",
      selectedPrice: (selectedService.price + premium) * config.quantity,
      customization: config,
      title: selectedService.name,
      deliveryEstimate: type === "footwear" ? deliveryInfo.arrival : undefined
    };
    setSelectedServices(current => current.some(service => service.id === selection.id) ? current.map(service => service.id === selection.id ? selection : service) : [...current, selection]);
    toast.success(type === "footwear" ? "Footwear added to your celebration look" : "Jewellery set added to your selected services", {
      id: `${type}-selected`
    });
    setShowDetailModal(false);
  };
  const jewelleryCustomizationPrice = () => {
    if (!selectedService?.name.includes("Custom")) return 0;
    const metalPremium = {
      Gold: 0,
      "Rose Gold": 1800,
      Silver: 1200,
      "Antique Gold": 2400
    }[jewelleryConfig.metal] || 0;
    const gemstonePremium = {
      Kundan: 1500,
      Polki: 2800,
      Pearl: 1200,
      Crystal: 2000,
      "Colored Stones": 3200
    }[jewelleryConfig.gemstone] || 0;
    return 2500 + metalPremium + gemstonePremium + (jewelleryConfig.jhoomar ? 1800 : 0);
  };
  const getDressRentalDetails = service => {
    const prices = service?.rentalPricing || {};
    const rentalPrice = Number(prices[dressConfig.rentalDuration] || service?.rentalPrice || Math.round(Number(service?.price || 0) * 0.19));
    const securityDeposit = Number(service?.refundableSecurityDeposit || Math.round(Number(service?.price || 0) * 0.11));
    return {
      rentalPrice,
      securityDeposit,
      totalPayable: rentalPrice + securityDeposit
    };
  };
  const confirmDressSelection = () => {
    if (deliveryInfo.unavailable) return;
    const rental = getDressRentalDetails(selectedService);
    if (dressConfig.fulfillment === "rent" && !dressConfig.rentalAgreementAccepted) {
      toast.error("Please accept the rental return agreement.", {
        id: "dress-rental-agreement"
      });
      return;
    }
    const selection = {
      ...selectedService,
      selectedPackage: dressConfig.fulfillment === "rent" ? "Rent" : "Purchase",
      selectedPrice: (dressConfig.fulfillment === "rent" ? rental.totalPayable : selectedService.price) * dressConfig.quantity,
      dressOptions: {
        ...dressConfig,
        purchasePrice: selectedService.price,
        rentalPrice: rental.rentalPrice,
        refundableSecurityDeposit: rental.securityDeposit,
        totalPayable: rental.totalPayable
      },
      title: selectedService.name
    };
    setSelectedServices(current => current.some(service => service.id === selectedService.id) ? current.map(service => service.id === selection.id ? selection : service) : [...current, selection]);
    toast.success(dressConfig.fulfillment === "rent" ? "Rental dress added to your selected services" : "Dress added to your selected services", {
      id: "dress-selected"
    });
    setShowDetailModal(false);
  };
  const downloadSummary = () => {
    if (selectedServices.length === 0) {
      toast.error("No services selected to download");
      return;
    }
    const rows = selectedServices.map(service => `<tr><td>${service.name}</td><td>PKR ${(service.selectedPrice || service.price).toLocaleString()}</td></tr>`).join("");
    const html = `<html><head><meta charset="utf-8"><title>WishGenie Service Selection Estimate</title></head><body><h1>WishGenie Service Selection Estimate</h1><p>${eventPlan?.title || "No event plan selected"}</p><table border="1" cellspacing="0" cellpadding="8"><tr><th>Service</th><th>Estimate</th></tr>${rows}<tr><th>Total</th><th>PKR ${totalPrice.toLocaleString()}</th></tr></table><p>This is a service selection estimate, not a final invoice.</p></body></html>`;
    const url = URL.createObjectURL(new Blob([html], {
      type: "application/msword"
    }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "wishgenie-service-estimate.doc";
    anchor.click();
    URL.revokeObjectURL(url);
    toast.success("Service estimate downloaded", {
      id: "service-estimate"
    });
  };
  const totalPrice = selectedServices.reduce((sum, s) => sum + (s.selectedPrice || s.price), 0);
  useEffect(() => {
    const user = readCurrentUser();
    if (!user?.isLoggedIn || (!eventPlan && !selectedServices.length)) return;
    window.clearTimeout(serviceSyncTimerRef.current);
    serviceSyncTimerRef.current = window.setTimeout(async () => {
      try {
        const plans = await client.get("/plans");
        let activePlan = (plans.data || []).find(plan => plan.active && ["draft", "saved"].includes(plan.status));
        const services = selectedServices.map(planSelectionFromService);
        const activeServicesTotal = (Array.isArray(activePlan?.services) ? activePlan.services : []).reduce((sum, service) => sum + Number(service.selectedPrice || service.price || 0), 0);
        const sourceTotal = Number(eventPlan?.total || eventPlan?.totalCost || activePlan?.totalAmount || 0);
        const baseTotal = Math.max(0, sourceTotal - activeServicesTotal);
        const payload = {
          title: activePlan?.title || eventPlan?.title || eventPlan?.event || eventPlan?.name || "WishGenie event plan",
          religion: activePlan?.religion || eventPlan?.religion || eventPlan?.tradition || "",
          source: activePlan?.source || eventPlan?.source || "planner",
          mode: activePlan?.mode || (eventPlan?.eventMode === "home" ? "home" : eventPlan?.mode || "venue"),
          city: activePlan?.city || eventPlan?.city || "",
          country: activePlan?.country || eventPlan?.country || "",
          guests: activePlan?.guests || eventPlan?.guests || eventPlan?.guestCount || 0,
          budget: activePlan?.budget || eventPlan?.budget || eventPlan?.total || 0,
          services,
          totalAmount: baseTotal + totalPrice,
          currentStage: "services-selected",
          status: "saved",
          active: true
        };
        if (activePlan?._id) {
          await client.patch(`/plans/${activePlan._id}`, payload);
        } else {
          try {
            const created = await client.post("/plans", payload);
            activePlan = created.data;
          } catch (error) {
            if (error.status !== 409) throw error;
            const refreshed = await client.get("/plans");
            activePlan = (refreshed.data || []).find(plan => plan.active && ["draft", "saved"].includes(plan.status));
            if (activePlan?._id) await client.patch(`/plans/${activePlan._id}`, payload);
          }
        }
      } catch (error) {
        console.warn("Could not sync service selections to active plan.", error);
      }
    }, 700);
    return () => window.clearTimeout(serviceSyncTimerRef.current);
  }, [eventPlan, selectedServices, totalPrice]);
  const makeupPrice = ({
    "Soft Glam": 8000,
    "Party Makeup": 10000,
    "Engagement Makeup": 14000,
    "Nikkah Makeup": 16000,
    "Bridal Makeup": 24000,
    "Reception Makeup": 20000,
    "HD Makeup": 28000,
    "Airbrush Makeup": 34000
  }[makeupConfig.look] || 0) + ({
    Affordable: 0,
    "Mid-range": 4000,
    Premium: 10000
  }[makeupConfig.tier] || 0) + ({
    MAC: 2000,
    "Huda Beauty": 3000,
    NARS: 3500,
    "Estee Lauder": 3500,
    "Make Up For Ever": 2500
  }[makeupConfig.brand] || 0) + makeupConfig.addons.reduce((total, addon) => total + ({
    "Hair Styling": 4000,
    "Trial Session": 3500,
    "False Lashes": 1500,
    "Contact Lenses": 1500,
    "Dupatta / Veil Setting": 2000,
    "Travel to Customer": makeupConfig.location === "Salon" ? 2500 : 0,
    "Extra Touch-up Hour": 3000
  }[addon] || 0), 0) + ({
    Salon: 0,
    "At Home": 2500,
    Venue: 3500
  }[makeupConfig.location] || 0);
  const hennaBase = {
    "Guest Henna": 3000,
    Engagement: 3500,
    Nikkah: 4000,
    Mehendi: 4500,
    Baraat: 5000,
    Bridal: 5500
  }[hennaConfig.occasion] || 0;
  const hennaStyle = {
    Minimal: 0,
    Arabic: 500,
    Floral: 700,
    Geometric: 700,
    "Pakistani Traditional": 1000,
    "Indian Bridal": 1300,
    "Heavy Bridal": 1500,
    "Portrait / Custom": 2000
  }[hennaConfig.style] || 0;
  const hennaAreas = (hennaConfig.coverageAreas || []).reduce((total, area) => total + ({
    "Front of Hands": 300,
    "Back of Hands": 300,
    Palms: 250,
    Wrists: 350,
    Forearms: 500,
    "Full Arms": 900,
    Feet: 600,
    Ankles: 300,
    "Lower Legs": 700
  }[area] || 0), 0);
  const hennaPeople = Math.max(0, (hennaConfig.people || 1) - 1) * (hennaConfig.occasion === "Guest Henna" ? 350 : 500);
  const hennaTravel = {
    Salon: 0,
    "At Home": 500,
    Venue: 700
  }[hennaConfig.location] || 0;
  const hennaPrice = Math.min(10000, Math.max(3000, hennaBase + hennaStyle + hennaAreas + hennaPeople + hennaTravel));
  const entryStyles = serviceCatalogue.filter(service => service.category === "entry").map(service => ({
    ...service,
    id: service.id,
    name: service.name,
    price: service.price,
    best: service.best || service.metadata?.best || service.metadata?.features?.join(", ") || service.description,
    setting: service.setting || service.metadata?.setting || "Indoor / Outdoor"
  }));
  const entryAddonPrices = serviceConfig.entryAddonPrices || {};
  const entryPrice = (entryConfig.style?.price || 0) + entryConfig.addons.reduce((total, addon) => total + (entryAddonPrices[addon] || 0), 0);
  const saveEntry = () => {
    if (!entryConfig.style) return;
    const service = {
      id: "studio-entry",
      name: entryConfig.style.name,
      title: entryConfig.style.name,
      category: "entry",
      price: entryPrice,
      selectedPrice: entryPrice,
      selectedPackage: "Grand entrance",
      customization: entryConfig,
      location: entryConfig.city || eventPlan?.city || ""
    };
    setSelectedServices(current => current.some(item => item.id === service.id) ? current.map(item => item.id === service.id ? service : item) : [...current, service]);
    toast.success("Couple entry added to your event", {
      id: "entry-selected"
    });
    setTimeout(() => setEntryConfig({
      intro: false,
      step: 1,
      style: null,
      addons: [],
      date: "",
      city: "",
      setting: "",
      guests: 0
    }), 800);
  };
  const signatureCakes = serviceCatalogue.filter(service => service.category === "cakes");
  const cakePrice = (cakeConfig.cake?.price || 0) + ({
    "1 kg": 0,
    "2 kg": 2000,
    "3 kg": 4000,
    "5 kg": 7500,
    Custom: 5000
  }[cakeConfig.weight] || 0) + ({
    Single: 0,
    Double: 3000,
    Triple: 6000
  }[cakeConfig.tiers] || 0) + ({
    Buttercream: 0,
    Fondant: 2500,
    "Whipped Cream": 1000,
    "Cream Cheese": 1500
  }[cakeConfig.frosting] || 0) + ({
    Pickup: 0,
    "Home Delivery": 1000,
    "Venue Delivery": 1500
  }[cakeConfig.delivery] || 0);
  const saveCake = () => {
    if (!cakeConfig.cake) return;
    const service = {
      id: "studio-cake",
      name: cakeConfig.cake.name,
      title: cakeConfig.cake.name,
      category: "cakes",
      price: cakePrice,
      selectedPrice: cakePrice,
      selectedPackage: "Signature cake",
      customization: cakeConfig,
      image: cakeConfig.cake.image,
      location: eventPlan?.city || ""
    };
    setSelectedServices(current => current.some(item => item.id === service.id) ? current.map(item => item.id === service.id ? service : item) : [...current, service]);
    toast.success("Cake added to your event", {
      id: "cake-selected"
    });
    setTimeout(() => setCakeConfig({
      intro: false,
      cake: null,
      step: 1,
      weight: "1 kg",
      tiers: "Single",
      flavor: "Vanilla",
      frosting: "Buttercream",
      dietary: [],
      allergy: "None",
      message: "",
      delivery: "Pickup",
      address: "",
      deliveryDate: "",
      deliveryTime: ""
    }), 800);
  };
  const facialKits = serviceCatalogue.filter(service => service.category === "facial").map(service => ({
    ...service,
    name: service.name,
    match: Math.round((service.rating || 4.5) * 20),
    price: service.price,
    for: service.for || service.metadata?.for || service.description
  }));
  const facialAddonPrices = serviceConfig.facialAddons || {};
  const facialPrice = (facialConfig.kit?.price || 0) + facialConfig.addons.reduce((total, addon) => total + (facialAddonPrices[addon] || 0), 0);
  const saveFacial = () => {
    if (!facialConfig.kit) return;
    const service = {
      id: "studio-facial",
      name: facialConfig.kit.name,
      title: facialConfig.kit.name,
      category: "facial",
      price: facialPrice,
      selectedPrice: facialPrice,
      customization: facialConfig,
      location: eventPlan?.city || ""
    };
    setSelectedServices(current => current.some(item => item.id === service.id) ? current.map(item => item.id === service.id ? service : item) : [...current, service]);
    toast.success("Facial added successfully", {
      id: "facial-selected"
    });
    setTimeout(() => setFacialConfig({
      intro: false,
      step: 1,
      tone: "",
      type: "",
      concern: "",
      preference: "No Preference",
      budget: "5000-10000",
      kit: null,
      addons: []
    }), 800);
  };
  const saveStudio = category => {
    const config = category === "makeup" ? makeupConfig : hennaConfig;
    const price = category === "makeup" ? makeupPrice : hennaPrice;
    const name = category === "makeup" ? `${config.look || "Custom"} Makeup` : `${config.occasion || "Custom"} Henna`;
    const service = {
      id: `studio-${category}`,
      name,
      title: name,
      category,
      price,
      selectedPrice: price,
      selectedPackage: "Custom studio",
      customization: config,
      location: config.city || eventPlan?.city || "Karachi",
      image: category === "makeup" ? "/images/services/makeup/studio.jpg" : "/images/services/henna/studio.jpg"
    };
    setSelectedServices(current => current.some(item => item.id === service.id) ? current.map(item => item.id === service.id ? service : item) : [...current, service]);
    toast.success(`${category === "makeup" ? "Makeup" : "Henna"} added to your event`, {
      id: `studio-${category}`
    });
    setTimeout(() => {
      if (category === "makeup") setMakeupConfig(current => ({
        intro: false,
        step: 1,
        look: "",
        tier: "",
        brand: "",
        addons: [],
        date: "",
        time: "",
        city: current.city,
        country: current.country,
        location: "Salon"
      }));
      if (category === "henna") setHennaConfig(current => ({
        intro: false,
        step: 1,
        occasion: "",
        style: "",
        coverageAreas: [],
        people: 1,
        date: "",
        time: "",
        city: current.city,
        address: "",
        location: "At Home"
      }));
    }, 800);
  };
  const renderStars = rating => <div className="flex items-center gap-0.5">
      {[...Array(5)].map((_, i) => <FaStar key={i} className={`w-3 h-3 ${i < Math.floor(rating) ? "text-gold" : "text-gray-300"}`} />)}
      <span className="text-xs text-text-soft ml-1">({rating})</span>
    </div>;
  const fadeInUp = {
    hidden: {
      opacity: 0,
      y: 30
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
        ease: "easeOut"
      }
    }
  };
  const staggerContainer = {
    hidden: {
      opacity: 0
    },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08,
        delayChildren: 0.1
      }
    }
  };
  return <div className="services-page pt-24 pb-16 min-h-screen">
      <div className="container mx-auto px-4">
        {}
        <motion.div initial={{
        opacity: 0,
        y: -20
      }} animate={{
        opacity: 1,
        y: 0
      }} transition={{
        duration: 0.6
      }} className="grid md:grid-cols-[minmax(120px,0.7fr)_minmax(0,1.6fr)_minmax(120px,0.7fr)] items-center gap-4 text-center mb-7">
          <div className="contents">
            <motion.img src="/images/ser1.png" alt="Services Collage" className="w-full max-w-[170px] aspect-[4/5] justify-self-center rounded-t-[3rem] rounded-bl-[3rem] object-cover border-4 border-maroon/20 shadow-lg" onError={e => e.target.src = "https://placehold.co/100x100/8B2A5C/FFFFFF?text=Services"} initial={{
            scale: 0.8,
            opacity: 0
          }} animate={{
            scale: 1,
            opacity: 1
          }} transition={{
            delay: 0.1,
            duration: 0.4
          }} />
            <div className="order-first md:order-none">
              <div className="section-badge inline-flex items-center gap-2">
                <FaTools className="w-4 h-4" /> Curated Details for Every
                Celebration
              </div>
              <p className="text-maroon font-medium text-sm mt-3">
                Your Event, Styled Your Way
              </p>
              <h1 className="text-3xl md:text-4xl font-berkshire text-text-dark mt-2">
                Choose Every Detail That Makes Your Celebration Feel Complete
              </h1>
              <p className="text-text-soft text-sm max-w-xl mx-auto mt-3">
                Select wedding attire, jewellery, beauty, entertainment, cakes
                and finishing services in one curated journey.
              </p>
              <div className="flex justify-center gap-3 mt-5">
                <button onClick={() => document.getElementById("service-categories")?.scrollIntoView({
                behavior: "smooth"
              })} className="btn-primary text-sm">
                  Explore Services
                </button>
                <button onClick={() => setShowSummary(true)} className="btn-outline text-sm">
                  View Selected Items
                </button>
              </div>
            </div>
            <motion.img src="/images/ser2.png" alt="Team Visual" className="hidden w-full max-w-[170px] aspect-[4/5] justify-self-center rounded-t-[3rem] rounded-br-[3rem] object-cover border-4 border-maroon/20 shadow-lg md:block" onError={e => e.target.src = "https://placehold.co/100x100/D4AF37/FFFFFF?text=Team"} initial={{
            scale: 0.8,
            opacity: 0
          }} animate={{
            scale: 1,
            opacity: 1
          }} transition={{
            delay: 0.2,
            duration: 0.4
          }} />
          </div>
        </motion.div>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-maroon/20 bg-white/65 px-4 py-3 backdrop-blur-sm">
          <div>
            <span className="text-xs uppercase tracking-wide text-maroon">
              Planning for
            </span>
            <p className="font-semibold text-text-dark">
              {eventPlan ? `${eventPlan.title || eventPlan.name} · ${eventPlan.city || "City to be confirmed"} · ${eventPlan.guests || "Guest count to be confirmed"} Guests` : "No event selected yet"}
            </p>
          </div>
          <button onClick={() => navigate("/events")} className="btn-outline text-sm">
            Choose an Event Plan
          </button>
        </div>

        {}
        <motion.div initial={{
        opacity: 0,
        y: 20
      }} animate={{
        opacity: 1,
        y: 0
      }} transition={{
        duration: 0.4,
        delay: 0.2
      }} className="flex justify-end items-center gap-3 mb-6">
          <button onClick={() => setShowSummary(true)} className="flex items-center gap-2 bg-white/80 backdrop-blur-sm px-4 py-2 rounded-full border-4 border-maroon/15 hover:border-gold transition-all">
            <span className="text-maroon font-semibold inline-flex items-center gap-2">
              <FaClipboardList className="w-4 h-4" /> {selectedServices.length}{" "}
              Services Selected · PKR {totalPrice.toLocaleString()}
            </span>
          </button>
        </motion.div>

        {}
        <div className="relative mb-6">
          <motion.div initial={{
          opacity: 0,
          y: 20
        }} animate={{
          opacity: 1,
          y: 0
        }} transition={{
          duration: 0.4,
          delay: 0.3
        }} id="service-categories" className="overflow-x-auto scroll-smooth pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <div className="flex gap-2 pb-2 min-w-max">
              {categories.map((cat, idx) => {
              const Icon = cat.icon;
              return <motion.button key={cat.id} initial={{
                opacity: 0,
                scale: 0.9
              }} animate={{
                opacity: 1,
                scale: 1
              }} transition={{
                delay: idx * 0.02
              }} onClick={event => {
                setActiveCategory(cat.id);
                event.currentTarget.scrollIntoView({
                  behavior: "smooth",
                  block: "nearest",
                  inline: "center"
                });
              }} className={`flex min-w-[130px] flex-col items-start gap-1 px-4 py-3 rounded-tl-2xl rounded-br-2xl text-sm font-medium transition-all duration-300 border-2 ${activeCategory === cat.id ? "bg-gradient-to-r from-maroon to-maroon-light text-white border-gold shadow-lg" : "bg-white/50 text-text-dark hover:bg-white/70 border-maroon/30"}`}>
                    <span className="flex items-center gap-2">
                      <Icon className="w-4 h-4" />
                      {t[cat.id] || cat.name}
                    </span>
                    <span className="text-[10px] opacity-75">
                      Curated selection
                    </span>
                  </motion.button>;
            })}
            </div>
          </motion.div>
        </div>

        {}
        <motion.div initial={{
        opacity: 0,
        y: 20
      }} animate={{
        opacity: 1,
        y: 0
      }} transition={{
        duration: 0.4,
        delay: 0.4
      }} className="hidden">
          <span className="text-text-dark text-sm">Package:</span>
          <div className="flex gap-2 bg-white/50 rounded-full p-1 border-4 border-maroon/15">
            {["basic", "premium", "platinum"].map(pkg => <button key={pkg} className={`px-4 py-1.5 rounded-full text-sm font-semibold capitalize transition-all ${selectedPackage.global === pkg ? "bg-gradient-to-r from-maroon to-maroon-light text-white" : "text-text-soft"}`} onClick={() => setSelectedPackage({
            ...selectedPackage,
            global: pkg
          })}>
                {pkg}
              </button>)}
          </div>
        </motion.div>

        {}
        {compareList.length >= 2 && <motion.div initial={{
        opacity: 0,
        y: 20
      }} animate={{
        opacity: 1,
        y: 0
      }} className="flex justify-center mb-6">
            <motion.button whileHover={{
          scale: 1.05
        }} whileTap={{
          scale: 0.95
        }} onClick={() => setShowCompare(true)} className="flex items-center gap-2 px-6 py-2 bg-gold text-maroon rounded-full font-semibold shadow-lg">
              <FaBalanceScale /> Compare Selected ({compareList.length})
            </motion.button>
          </motion.div>}

        {}
        {activeCategory === "dressup" ? <section className="mx-auto w-full max-w-7xl py-4">
            <AnimatePresence mode="wait">
              {dressStep !== "cards" ? <motion.div key={dressStep} initial={{
            opacity: 0,
            scale: 0.96
          }} animate={{
            opacity: 1,
            scale: 1
          }} exit={{
            opacity: 0,
            scale: 0.96
          }} className="rounded-t-[3rem] rounded-br-[3rem] border-4 border-maroon/20 bg-white/75 p-7 text-center shadow-lg">
                  <p className="text-sm font-semibold text-maroon">
                    DressUp journey
                  </p>
                  <h2 className="mt-2 font-berkshire text-3xl text-text-dark">
                    {dressStep === "shopper" ? "Who are you shopping for?" : dressStep === "tradition" ? "Choose Wedding Tradition" : dressStep === "occasion" ? "Choose the Occasion" : "How would you like to get your outfit?"}
                  </h2>
                  <div className="mx-auto mt-7 grid max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2">
                    {dressStepOptions.map(option => <motion.button key={option} whileHover={{
                y: -4
              }} whileTap={{
                scale: 0.98
              }} onClick={() => {
                if (dressStep === "shopper") {
                  setDressChoices(current => ({
                    ...current,
                    gender: option
                  }));
                  setDressStep("tradition");
                } else if (dressStep === "tradition") {
                  setDressChoices(current => ({
                    ...current,
                    tradition: option
                  }));
                  setDressStep("occasion");
                } else if (dressStep === "occasion") {
                  setDressChoices(current => ({
                    ...current,
                    occasion: option
                  }));
                  setDressStep("fulfillment");
                } else {
                  setDressConfig(current => ({
                    ...current,
                    fulfillment: option.toLowerCase()
                  }));
                  setDressStep("cards");
                }
              }} className="rounded-t-3xl rounded-br-3xl border-2 border-maroon/30 bg-[#fffaf5] px-5 py-5 text-left font-semibold text-text-dark transition hover:border-gold hover:shadow-md">
                        {option}
                        <span className="mt-1 block text-xs font-normal text-text-soft">
                          {dressStep === "fulfillment" ? option === "Purchase" ? "Keep the full outfit after your event." : "Wear the same collection with a refundable deposit." : "Curated celebration collection"}
                        </span>
                      </motion.button>)}
                  </div>
                  {dressStep !== "shopper" && <button onClick={() => setDressStep(dressStep === "fulfillment" ? "occasion" : dressStep === "occasion" ? "tradition" : "shopper")} className="mt-6 text-sm font-semibold text-maroon underline">
                      Back
                    </button>}
                </motion.div> : <motion.div key="dress-cards" initial={{
            opacity: 0
          }} animate={{
            opacity: 1
          }} exit={{
            opacity: 0
          }}>
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-sm text-maroon">
                        {dressChoices.gender} · {dressChoices.tradition}
                      </p>
                      <h2 className="font-berkshire text-3xl text-text-dark">
                        {dressChoices.occasion} Dress Collection
                      </h2>
                      <p className="mt-1 text-xs font-semibold text-text-soft">
                        {dressConfig.fulfillment === "rent" ? "Rental collection" : "Purchase collection"}
                      </p>
                    </div>
                    <button onClick={() => setDressStep("shopper")} className="btn-outline text-sm">
                      Change choices
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
                    {dressCards.map((dress, index) => <motion.article key={dress.id} initial={{
                opacity: 0,
                y: 24
              }} animate={{
                opacity: 1,
                y: 0
              }} transition={{
                delay: index * 0.04
              }} whileHover={{
                y: -6
              }} className="flex min-h-[400px] flex-col overflow-hidden rounded-t-[2.5rem] rounded-br-[2.5rem] border-[3px] border-maroon/25 bg-white/85 shadow-sm transition hover:border-gold">
                        <img src={dress.image} alt={dress.name} className="h-56 w-full bg-white object-contain" />
                        <div className="flex flex-1 flex-col p-4">
                          <button type="button" onClick={event => toggleWishlist(dress, event)} className="float-right" aria-label={`Save ${dress.name}`}>
                            {isSaved("services", dress.id) ? <FaHeart className="text-maroon" /> : <FaRegHeart className="text-maroon" />}
                          </button>
                          <h3 className="pr-7 font-berkshire text-lg text-text-dark">
                            {dress.name}
                          </h3>
                          <p className="mt-1 text-xs text-text-soft">
                            {dress.occasion} · {dress.fabric}
                          </p>
                          <p className="mt-2 text-xs text-text-soft">
                            Sizes: {dress.sizes.join(", ")}
                          </p>
                          <p className="mt-2 font-bold text-maroon">
                            {dressConfig.fulfillment === "rent" ? `Purchase Price: PKR ${dress.price.toLocaleString()}` : `PKR ${dress.price.toLocaleString()}`}
                          </p>
                          {dressConfig.fulfillment === "rent" && <div className="mt-2 rounded-lg border border-gold/40 bg-gold/10 p-2 text-xs text-text-soft">
                              <label className="block font-semibold text-text-dark">Rental duration
                                <select value={dressConfig.rentalDuration} onChange={event => setDressConfig(current => ({ ...current, rentalDuration: event.target.value }))} className="mt-1 w-full rounded border border-maroon/20 bg-white px-2 py-1 text-text-dark">
                                  <option value="2-days">2 Days / 1 Night - Most Popular</option>
                                  <option value="3-days">3 Days / 2 Nights</option>
                                  <option value="5-days">5 Days</option>
                                </select>
                              </label>
                              <p className="mt-1 font-semibold text-maroon">Rental Price: PKR {getDressRentalDetails(dress).rentalPrice.toLocaleString()}</p>
                              <p>Save PKR {Math.max(0, dress.price - getDressRentalDetails(dress).rentalPrice).toLocaleString()} by renting.</p>
                            </div>}
                          <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
                            <button onClick={() => openServiceModal(dress)} className="rounded-full border-2 border-maroon py-2 text-xs font-semibold text-maroon transition hover:border-gold hover:bg-[#fff8eb]">
                              View Details
                            </button>
                            <button onClick={() => openServiceModal(dress)} className="rounded-full border-2 border-gold bg-maroon py-2 text-[11px] font-semibold leading-tight text-white transition hover:border-gold hover:bg-maroon-light">
                              Select This Dress
                            </button>
                          </div>
                        </div>
                      </motion.article>)}
                  </div>
                </motion.div>}
            </AnimatePresence>
          </section> : activeCategory === "jewellery" ? <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {serviceCatalogue.filter(service => service.category === "jewellery").map((set, index) => <motion.article key={set.id} initial={{
          opacity: 0,
          y: 20
        }} animate={{
          opacity: 1,
          y: 0
        }} transition={{
          delay: index * 0.06
        }} whileHover={{
          y: -6
        }} className="group min-h-[460px] overflow-hidden rounded-t-[3rem] rounded-br-[3rem] border-[3px] border-maroon/30 bg-white/80 p-3 shadow-sm transition hover:border-gold">
                  <div className="relative overflow-hidden rounded-t-[2.3rem] rounded-br-[2.3rem]">
                    <img src={set.image} alt={set.name} className="h-56 w-full object-cover transition duration-500 group-hover:scale-105" />
                    <Sparkles className="absolute right-3 top-3 text-gold animate-pulse" />
                  </div>
                  <div className="p-3">
                    <button onClick={event => toggleWishlist(set, event)} className="float-right" aria-label={`Save ${set.name}`}>
                      {isSaved("services", set.id) ? <FaHeart className="text-maroon" /> : <FaRegHeart className="text-maroon" />}
                    </button>
                    <h2 className="pr-8 font-berkshire text-xl text-text-dark">
                      {set.name}
                    </h2>
                    <p className="mt-1 text-xs text-text-soft">
                      {set.occasion} · {set.metal} · {set.gemstone}
                    </p>
                    <p className="mt-2 text-xs text-text-soft">
                      {set.items.join(" · ")}
                    </p>
                    <p className="mt-3 font-bold text-maroon">
                      PKR {set.price.toLocaleString()}
                    </p>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button onClick={() => openServiceModal(set)} className="rounded-full border-2 border-maroon py-2 text-xs font-semibold text-maroon">
                        View Details
                      </button>
                      <button onClick={() => openServiceModal(set)} className="rounded-full bg-maroon py-2 text-xs font-semibold text-white">
                        Select This Set
                      </button>
                    </div>
                  </div>
                </motion.article>)}
          </section> : activeCategory === "footwear" ? <section className="mx-auto max-w-6xl py-4">
            <AnimatePresence mode="wait">
              {!footwearGender ? <motion.div key="footwear-gender" initial={{
            opacity: 0,
            scale: 0.96
          }} animate={{
            opacity: 1,
            scale: 1
          }} exit={{
            opacity: 0,
            scale: 0.96
          }} className="rounded-t-[3rem] rounded-br-[3rem] border-4 border-maroon/20 bg-white/75 p-7 text-center">
                  <p className="text-sm font-semibold text-maroon">
                    Footwear journey
                  </p>
                  <h2 className="mt-2 font-berkshire text-3xl text-text-dark">
                    Who are you shopping for?
                  </h2>
                  <div className="mx-auto mt-7 grid max-w-2xl grid-cols-1 gap-4 sm:grid-cols-2">
                    {["Male", "Female"].map(gender => <button key={gender} onClick={() => setFootwearGender(gender)} className="rounded-t-3xl rounded-br-3xl border-2 border-maroon/30 bg-[#fffaf5] p-6 text-left font-semibold text-text-dark transition hover:border-gold">
                        {gender}
                        <span className="mt-1 block text-xs font-normal text-text-soft">
                          Purchase-only celebration pairs
                        </span>
                      </button>)}
                  </div>
                </motion.div> : <motion.div key={footwearGender} initial={{
            opacity: 0
          }} animate={{
            opacity: 1
          }} className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  <div className="col-span-full flex justify-between">
                    <div>
                      <p className="text-sm text-maroon">
                        {footwearGender} collection
                      </p>
                      <h2 className="font-berkshire text-3xl text-text-dark">
                        Celebrate in comfort
                      </h2>
                    </div>
                    <button onClick={() => setFootwearGender("")} className="btn-outline text-sm">
                      Back
                    </button>
                  </div>
                  {serviceCatalogue.filter(service => service.category === "footwear" && service.gender === footwearGender).map((pair, index) => <motion.article key={pair.id} initial={{
              opacity: 0,
              y: 20
            }} animate={{
              opacity: 1,
              y: 0
            }} transition={{
              delay: index * 0.05
            }} className="overflow-hidden rounded-t-[2.5rem] rounded-br-[2.5rem] border-[3px] border-maroon/25 bg-white/85">
                        <img src={pair.image} alt={pair.name} className="h-48 w-full object-cover" />
                        <div className="p-4">
                          <button onClick={event => toggleWishlist(pair, event)} className="float-right">
                            {isSaved("services", pair.id) ? <FaHeart className="text-maroon" /> : <FaRegHeart className="text-maroon" />}
                          </button>
                          <h3 className="pr-7 font-berkshire text-lg text-text-dark">
                            {pair.name}
                          </h3>
                          <p className="mt-1 text-xs text-text-soft">
                            {pair.gender} · {pair.material}
                          </p>
                          <p className="mt-1 text-xs text-text-soft">
                            Sizes {pair.sizes.join(", ")} · Comfort{" "}
                            {pair.comfort}
                          </p>
                          <p className="mt-2 font-bold text-maroon">
                            PKR {pair.price.toLocaleString()}
                          </p>
                          <div className="mt-4 grid grid-cols-2 gap-2">
                            <button onClick={() => openServiceModal(pair)} className="rounded-full border-2 border-maroon py-2 text-xs font-semibold text-maroon">
                              View Details
                            </button>
                            <button onClick={() => openServiceModal(pair)} className="rounded-full bg-maroon py-2 text-xs font-semibold text-white">
                              Select This Pair
                            </button>
                          </div>
                        </div>
                      </motion.article>)}
                </motion.div>}
            </AnimatePresence>
          </section> : activeCategory === "makeup" ? <section className="mx-auto max-w-4xl py-6">
            {!makeupConfig.intro ? <motion.div initial={{
          opacity: 0,
          y: 16
        }} animate={{
          opacity: 1,
          y: 0
        }} className="rounded-t-[3rem] rounded-br-[3rem] border-4 border-maroon/20 bg-white/80 p-8 text-center shadow-lg">
                <h2 className="font-berkshire text-3xl text-text-dark">
                  Would you like to create a personalized makeup plan with
                  WishGenie?
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-text-soft">
                  Choose your preferred makeup look, brand tier, finishing
                  touches, date and service location to create a plan made for
                  you.
                </p>
                <div className="mt-6 flex justify-center gap-3">
                  <button onClick={() => setMakeupConfig(current => ({
              ...current,
              intro: true
            }))} className="btn-primary">
                    Yes, Create My Makeup Plan
                  </button>
                  <button onClick={() => setActiveCategory("dressup")} className="btn-outline">
                    Not Now
                  </button>
                </div>
              </motion.div> : <motion.div layout className="rounded-t-[3rem] rounded-br-[3rem] border-4 border-maroon/20 bg-white/80 p-7 shadow-lg">
                <p className="text-sm font-semibold text-maroon">
                  Makeup Smart Plan · Step {makeupConfig.step} of 4
                </p>
                {makeupConfig.step > 1 && <button onClick={() => setMakeupConfig(current => ({
            ...current,
            step: current.step - 1
          }))} className="mt-3 text-sm font-semibold text-maroon underline">
                    Back
                  </button>}
                <div className="mt-2 flex gap-1">
                  {[1, 2, 3, 4].map(step => <span key={step} className={`h-1 flex-1 rounded ${step <= makeupConfig.step ? "bg-gold" : "bg-maroon/15"}`} />)}
                </div>
                {makeupConfig.step > 1 && <p className="mt-4 rounded-xl bg-gold/10 p-3 text-sm">
                    Makeup Look: <b>{makeupConfig.look}</b>{" "}
                    <button onClick={() => setMakeupConfig(current => ({
              ...current,
              step: 1
            }))} className="ml-2 text-maroon underline">
                      Change
                    </button>
                  </p>}
                {makeupConfig.step === 1 && <>
                    <h2 className="mt-5 font-berkshire text-3xl">
                      Choose Your Makeup Look
                    </h2>
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {Object.entries({
                "Soft Glam": 8000,
                "Party Makeup": 10000,
                "Engagement Makeup": 14000,
                "Nikkah Makeup": 16000,
                "Bridal Makeup": 24000,
                "Reception Makeup": 20000,
                "HD Makeup": 28000,
                "Airbrush Makeup": 34000
              }).map(([look, price]) => <button type="button" key={look} onClick={() => setMakeupConfig(current => ({
                ...current,
                look,
                step: 2
              }))} className="rounded-xl border-2 border-maroon/20 p-3 text-left hover:border-gold">
                          <b>{look}</b>
                          <span className="block text-sm text-maroon">
                            PKR {price.toLocaleString()}
                          </span>
                        </button>)}
                    </div>
                  </>}
                {makeupConfig.step === 2 && <>
                    <h2 className="mt-5 font-berkshire text-3xl">
                      Choose Your Preferred Makeup Brands
                    </h2>
                    <div className="mt-4 grid gap-4 md:grid-cols-3">
                      {[["Affordable", 0, ["Miss Rose", "Christine", "Medora", "Rivaj UK"]], ["Mid-range", 4000, ["Masarrat Misbah", "Luscious Cosmetics", "Sapphire Beauty", "Note Cosmetics", "Maybelline"]], ["Premium", 10000, ["MAC", "Huda Beauty", "NARS", "Estee Lauder", "Make Up For Ever"]]].map(([tier, price, brands]) => <div key={tier} className={`rounded-2xl border-2 p-4 ${makeupConfig.tier === tier ? "border-gold bg-gold/10" : "border-maroon/15"}`}>
                          <button onClick={() => setMakeupConfig(current => ({
                  ...current,
                  tier,
                  brand: ""
                }))} className="font-berkshire text-xl">
                            {tier}
                            <span className="ml-2 text-sm text-maroon">
                              + PKR {price.toLocaleString()}
                            </span>
                          </button>
                          <div className="mt-3 grid gap-2">
                            {brands.map(brand => <button key={brand} disabled={makeupConfig.tier !== tier} onClick={() => setMakeupConfig(current => ({
                    ...current,
                    brand
                  }))} className={`min-h-10 rounded-lg border px-3 text-left text-sm ${makeupConfig.brand === brand ? "border-gold bg-maroon text-white" : "border-maroon/20"}`}>
                                {brand}
                              </button>)}
                          </div>
                        </div>)}
                    </div>
                    <button onClick={() => setMakeupConfig(current => ({
              ...current,
              tier: "No Preference",
              brand: ""
            }))} className="mt-4 text-sm text-maroon underline">
                      No Specific Brand Preference
                    </button>
                    <button disabled={!makeupConfig.tier && !makeupConfig.brand} onClick={() => setMakeupConfig(current => ({
              ...current,
              step: 3
            }))} className="btn-primary ml-3 disabled:opacity-50">
                      Continue to Finishing Touches
                    </button>
                  </>}
                {makeupConfig.step === 3 && <>
                    <h2 className="mt-5 font-berkshire text-3xl">
                      Finishing Touches
                    </h2>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {["Hair Styling", "Trial Session", "False Lashes", "Contact Lenses", "Dupatta / Veil Setting", "Travel to Customer", "Extra Touch-up Hour"].map(addon => <button key={addon} onClick={() => setMakeupConfig(current => ({
                ...current,
                addons: current.addons.includes(addon) ? current.addons.filter(item => item !== addon) : [...current.addons, addon]
              }))} className={`rounded-full border px-4 py-2 text-sm ${makeupConfig.addons.includes(addon) ? "border-gold bg-gold/15" : "border-maroon/20"}`}>
                          {addon}
                        </button>)}
                    </div>
                    <button onClick={() => setMakeupConfig(current => ({
              ...current,
              step: 4
            }))} className="btn-primary mt-5">
                      Continue Without Add-ons / Continue
                    </button>
                  </>}
                {makeupConfig.step === 4 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">Booking Details</h2>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      <input type="date" value={makeupConfig.date} onChange={e => setMakeupConfig(c => ({
                ...c,
                date: e.target.value
              }))} className="rounded border p-2" />
                      <input type="time" value={makeupConfig.time} onChange={e => setMakeupConfig(c => ({
                ...c,
                time: e.target.value
              }))} className="rounded border p-2" />
                      <p className="rounded border p-2 text-sm">
                        Service City: {makeupConfig.city}
                        {makeupConfig.country ? `, ${makeupConfig.country}` : ""}
                      </p>
                      <select value={makeupConfig.location} onChange={e => setMakeupConfig(c => ({
                ...c,
                location: e.target.value
              }))} className="rounded border p-2">
                        <option>Salon</option>
                        <option>At Home</option>
                        <option>Venue</option>
                      </select>
                    </div>
                  </div>}
                <div className="mt-6 rounded-2xl border border-gold/50 bg-gold/10 p-4 text-sm">
                  <b>Your Makeup Selection</b>
                  <p className="mt-2">
                    {makeupConfig.look || "Choose a look"} ·{" "}
                    {makeupConfig.tier || "No specific preference"} ·{" "}
                    {makeupConfig.brand || "No specific brand"}
                  </p>
                  <p>{makeupConfig.addons.join(" · ") || "No add-ons"}</p>
                  <p>
                    {makeupConfig.location} · {makeupConfig.city}
                    {makeupConfig.country ? `, ${makeupConfig.country}` : ""}
                  </p>
                  <p className="mt-3 font-berkshire text-2xl text-maroon">
                    Estimated Total: PKR {makeupPrice.toLocaleString()}
                  </p>
                </div>
                {makeupConfig.step === 4 && <div className="mt-5 flex gap-3">
                    <button onClick={() => setMakeupConfig(c => ({
              ...c,
              step: 3
            }))} className="btn-outline">
                      Back
                    </button>
                    <button disabled={!makeupConfig.date || !makeupConfig.time || !makeupConfig.look} onClick={() => saveStudio("makeup")} className="flex-1 rounded-full border-2 border-gold bg-gradient-to-r from-maroon via-maroon-light to-[#7a234d] px-5 py-3 font-semibold text-white shadow-[0_8px_18px_rgba(139,42,92,.22),inset_0_1px_0_rgba(255,255,255,.18)] transition-all duration-300 hover:-translate-y-0.5 hover:border-gold hover:shadow-[0_12px_24px_rgba(212,175,55,.25),0_0_18px_rgba(212,175,55,.18)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/70 disabled:cursor-not-allowed disabled:opacity-50">
                      {selectedServices.some(item => item.id === "studio-makeup") ? "Update Makeup Selection" : "Add Makeup to My Event"}
                    </button>
                    <button onClick={() => setMakeupConfig(current => ({
              intro: false,
              step: 1,
              look: "",
              tier: "",
              brand: "",
              addons: [],
              date: "",
              time: "",
              city: current.city,
              country: current.country,
              location: "Salon"
            }))} className="btn-outline">
                      Discard
                    </button>
                  </div>}
                <button onClick={() => {
            if (window.confirm("Start over and clear your makeup choices?")) setMakeupConfig({
              intro: false,
              step: 1,
              look: "",
              tier: "",
              brand: "",
              addons: [],
              date: "",
              time: "",
              city: makeupConfig.city,
              country: makeupConfig.country,
              location: "Salon"
            });
          }} className="mt-4 text-sm text-maroon underline">
                  Start Over
                </button>
              </motion.div>}
          </section> : activeCategory === "henna" ? <section className="mx-auto max-w-6xl py-4">
            <motion.div initial={{
          opacity: 0,
          y: 18
        }} animate={{
          opacity: 1,
          y: 0
        }} className="overflow-hidden rounded-t-[3.5rem] rounded-br-[3.5rem] border-4 border-maroon/20 bg-white/75 shadow-lg">
              <div className="hidden">
                <div className="absolute bottom-6 left-6 right-6 flex items-end gap-3">
                  {!genieHidden && <motion.img initial={{
                opacity: 0,
                y: 20
              }} animate={{
                opacity: 1,
                y: [0, -5, 0]
              }} transition={{
                duration: 3,
                repeat: Infinity
              }} src="/images/event-planner-genie.png" alt="WishGenie guide" className="h-40 w-32 object-contain" />}
                  <div className="rounded-2xl border border-gold/60 bg-white/75 p-4 text-sm text-maroon shadow-lg">
                    {activeCategory === "makeup" ? ["Welcome! Let's create a makeup look that feels perfect for your celebration.", "Beautiful choice. Now tell me which makeup brands you prefer.", "Would you like to add any finishing touches to complete your look?", "Perfect. Now tell me when and where you would like the makeup service."][makeupConfig.step - 1] : ["Let's create a beautiful Henna experience for your celebration.", "Lovely. Now choose the Henna style that matches your personality.", "How much Henna coverage would you like?", "How many people would you like to include in the Henna service?", "Now tell me when and where the Henna artist should arrive."][hennaConfig.step - 1]}
                  </div>
                </div>
                <div className="absolute left-6 top-5 flex gap-2 text-xs">
                  <button onClick={() => {
                setGenieHidden(value => {
                  sessionStorage.setItem("wishgenie_studio_genie_hidden", String(!value));
                  return !value;
                });
              }} className="rounded-full border border-maroon/20 bg-white/70 px-3 py-1">
                    {genieHidden ? "Show Genie" : "Hide Genie"}
                  </button>
                  <button onClick={() => activeCategory === "makeup" ? setMakeupConfig(current => ({
                ...current
              })) : setHennaConfig(current => ({
                ...current
              }))} className="rounded-full border border-maroon/20 bg-white/70 px-3 py-1">
                    Replay Message
                  </button>
                </div>
              </div>
              <div className="p-6">
                <p className="text-sm font-semibold text-maroon">
                  {activeCategory === "makeup" ? "Makeup Smart Customization Studio" : "Henna Smart Customization Studio"}
                </p>
                <h2 className="mt-1 font-berkshire text-3xl text-text-dark">
                  {activeCategory === "makeup" ? "Choose Your Makeup Look" : "Choose Henna Occasion"}
                </h2>
                <p className="mt-2 text-sm font-semibold text-maroon">
                  Step{" "}
                  {activeCategory === "makeup" ? makeupConfig.step : hennaConfig.step}{" "}
                  of {activeCategory === "makeup" ? 4 : 5}
                </p>
                {activeCategory === "henna" && hennaConfig.step > 1 && <button onClick={() => setHennaConfig(current => ({
              ...current,
              step: current.step - 1
            }))} className="mt-3 text-sm font-semibold text-maroon underline">
                    Back
                  </button>}
                <div className="mt-3 flex gap-1">
                  {Array.from({
                length: activeCategory === "makeup" ? 4 : 5
              }).map((_, index) => <span key={index} className={`h-1 flex-1 rounded ${index < (activeCategory === "makeup" ? makeupConfig.step : hennaConfig.step) ? "bg-gold" : "bg-maroon/15"}`} />)}
                </div>
                {(activeCategory === "makeup" ? makeupConfig.step > 1 : hennaConfig.step > 1) && <div className="mt-4 rounded-xl border border-maroon/15 bg-white/60 p-3 text-sm text-text-soft">
                    {activeCategory === "makeup" ? <>
                        <b className="text-text-dark">Makeup Look:</b>{" "}
                        {makeupConfig.look || "Not selected"}{" "}
                        <button onClick={() => setMakeupConfig(current => ({
                  ...current,
                  step: 1
                }))} className="ml-2 text-maroon underline">
                          Change
                        </button>
                      </> : <>
                        <b className="text-text-dark">Henna Occasion:</b>{" "}
                        {hennaConfig.occasion || "Not selected"}{" "}
                        <button onClick={() => setHennaConfig(current => ({
                  ...current,
                  step: 1
                }))} className="ml-2 text-maroon underline">
                          Change
                        </button>
                      </>}
                  </div>}
                {activeCategory === "makeup" ? <div className="mt-5 space-y-5">
                    <div className={makeupConfig.step === 1 ? "grid grid-cols-2 gap-2 sm:grid-cols-4" : "hidden"}>
                      {["Soft Glam", "Party Makeup", "Engagement Makeup", "Nikkah Makeup", "Bridal Makeup", "Reception Makeup", "HD Makeup", "Airbrush Makeup"].map(look => <button key={look} onClick={() => setMakeupConfig(current => ({
                  ...current,
                  look,
                  step: Math.max(current.step, 2)
                }))} className={`rounded-xl border-2 p-2 text-xs ${makeupConfig.look === look ? "border-gold bg-gold/10" : "border-maroon/15"}`}>
                          {look}
                        </button>)}
                    </div>
                    <div className={makeupConfig.step === 2 ? "block" : "hidden"}>
                      <p className="font-semibold text-text-dark">
                        Choose Your Preferred Makeup Brands
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {[["Affordable", ["Miss Rose", "Christine", "Medora", "Rivaj UK"]], ["Mid-range", ["Masarrat Misbah", "Luscious Cosmetics", "Sapphire Beauty", "Note Cosmetics", "Maybelline"]], ["Premium", ["MAC", "Huda Beauty", "NARS", "Estee Lauder", "Make Up For Ever"]]].map(([tier, brands]) => <div key={tier} className={`rounded-xl border p-2 ${makeupConfig.tier === tier ? "border-gold bg-gold/10" : "border-maroon/15"}`}>
                            <button onClick={() => setMakeupConfig(current => ({
                      ...current,
                      tier,
                      step: Math.max(current.step, 3)
                    }))} className="font-semibold text-sm">
                              {tier}
                            </button>
                            <div className="mt-2 flex flex-wrap gap-1">
                              {brands.map(brand => <button key={brand} onClick={() => setMakeupConfig(current => ({
                        ...current,
                        brands: current.brands.includes(brand) ? current.brands.filter(item => item !== brand) : [...current.brands, brand],
                        step: Math.max(current.step, 3)
                      }))} className={`rounded-full px-2 py-1 text-[10px] ${makeupConfig.brands.includes(brand) ? "bg-maroon text-white" : "bg-white"}`}>
                                  {brand}
                                </button>)}
                            </div>
                          </div>)}
                      </div>
                      <p className="text-xs text-text-soft">
                        Final brand availability will be confirmed before
                        booking.
                      </p>
                    </div>
                    <div className={makeupConfig.step === 3 ? "block" : "hidden"}>
                      <p className="font-semibold text-text-dark">
                        Finishing touches
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {["Hair Styling", "Trial Session", "False Lashes", "Contact Lenses", "Dupatta / Veil Setting", "Travel to Customer", "Extra Touch-up Hour"].map(addon => <button key={addon} onClick={() => setMakeupConfig(current => ({
                    ...current,
                    addons: current.addons.includes(addon) ? current.addons.filter(item => item !== addon) : [...current.addons, addon],
                    step: 4
                  }))} className={`rounded-full border px-3 py-1 text-xs ${makeupConfig.addons.includes(addon) ? "border-gold bg-gold/15" : "border-maroon/20"}`}>
                            {addon}
                          </button>)}
                      </div>
                    </div>
                  </div> : <div className="mt-5 space-y-4">
                    <div className={hennaConfig.step === 1 ? "grid grid-cols-2 gap-2 sm:grid-cols-3" : "hidden"}>
                      {["Engagement", "Mehendi", "Nikkah", "Baraat", "Bridal", "Guest Henna"].map(value => <button key={value} onClick={() => setHennaConfig(current => ({
                  ...current,
                  occasion: value,
                  step: 2
                }))} className={`rounded-xl border-2 p-2 text-xs ${hennaConfig.occasion === value ? "border-gold bg-gold/10" : "border-maroon/15"}`}>
                          {value}
                        </button>)}
                    </div>
                    <div className={hennaConfig.step === 2 ? "flex flex-wrap gap-2" : "hidden"}>
                      {["Arabic", "Floral", "Pakistani Traditional", "Indian Bridal", "Minimal", "Heavy Bridal", "Geometric", "Portrait / Custom"].map(value => <button key={value} onClick={() => setHennaConfig(current => ({
                  ...current,
                  style: value,
                  step: 3
                }))} className={`rounded-full border px-3 py-1 text-xs ${hennaConfig.style === value ? "border-gold bg-gold/15" : "border-maroon/20"}`}>
                          {value}
                        </button>)}
                    </div>
                    <div className={hennaConfig.step === 3 ? "flex flex-wrap gap-2" : "hidden"}>
                      {["Front of Hands", "Back of Hands", "Palms", "Wrists", "Forearms", "Full Arms", "Feet", "Ankles", "Lower Legs"].map(value => <button key={value} onClick={() => setHennaConfig(current => ({
                  ...current,
                  coverageAreas: current.coverageAreas?.includes(value) ? current.coverageAreas.filter(area => area !== value) : [...(current.coverageAreas || []), value]
                }))} className={`rounded-full border px-3 py-1 text-xs ${(hennaConfig.coverageAreas || []).includes(value) ? "border-gold bg-gold/15" : "border-maroon/20"}`}>
                          {value}
                        </button>)}
                      <button disabled={!(hennaConfig.coverageAreas || []).length} onClick={() => setHennaConfig(current => ({
                  ...current,
                  step: 4
                }))} className="rounded-full bg-maroon px-4 py-1 text-xs text-white disabled:opacity-40">
                        Continue
                      </button>
                    </div>
                    <label className={hennaConfig.step === 4 ? "block text-sm font-semibold" : "hidden"}>
                      How many people need Henna?
                      <div className="mt-2 flex items-center gap-2">
                        <button onClick={() => setHennaConfig(current => ({
                    ...current,
                    people: Math.max(1, current.people - 1)
                  }))} className="h-8 w-8 rounded bg-maroon/10">
                          -
                        </button>
                        <input type="number" min="1" max={hennaConfig.occasion === "Guest Henna" ? "30" : "20"} value={hennaConfig.people} onChange={event => setHennaConfig(current => ({
                    ...current,
                    people: Math.max(1, Number(event.target.value) || 1)
                  }))} className="w-20 rounded border p-1" />
                        <button onClick={() => setHennaConfig(current => ({
                    ...current,
                    people: Math.min(current.occasion === "Guest Henna" ? 30 : 20, current.people + 1)
                  }))} className="h-8 w-8 rounded bg-maroon/10">
                          +
                        </button>
                        <button onClick={() => setHennaConfig(current => ({
                    ...current,
                    step: 5
                  }))} className="ml-2 rounded bg-maroon px-4 py-2 text-xs text-white">
                          Continue
                        </button>
                      </div>
                    </label>
                  </div>}
                <div className={`mt-5 grid gap-2 sm:grid-cols-3 ${(activeCategory === "makeup" ? makeupConfig.step >= 4 : hennaConfig.step >= 5) ? "" : "hidden"}`}>
                  <input type="date" value={activeCategory === "makeup" ? makeupConfig.date : hennaConfig.date} onChange={event => activeCategory === "makeup" ? setMakeupConfig(current => ({
                ...current,
                date: event.target.value
              })) : setHennaConfig(current => ({
                ...current,
                date: event.target.value
              }))} className="rounded border p-2 text-sm" />
                  <input type="time" value={activeCategory === "makeup" ? makeupConfig.time : hennaConfig.time} onChange={event => activeCategory === "makeup" ? setMakeupConfig(current => ({
                ...current,
                time: event.target.value
              })) : setHennaConfig(current => ({
                ...current,
                time: event.target.value
              }))} className="rounded border p-2 text-sm" />
                  <input placeholder="City" value={activeCategory === "makeup" ? makeupConfig.city : hennaConfig.city} onChange={event => activeCategory === "makeup" ? setMakeupConfig(current => ({
                ...current,
                city: event.target.value
              })) : setHennaConfig(current => ({
                ...current,
                city: event.target.value
              }))} className="rounded border p-2 text-sm" />
                </div>
                <div className={`mt-5 rounded-2xl border border-gold/50 bg-gold/10 p-4 text-sm ${(activeCategory === "makeup" ? makeupConfig.step >= 4 : hennaConfig.step >= 5) ? "" : "hidden"}`}>
                  <p className="font-semibold text-text-dark">
                    Your {activeCategory === "makeup" ? "Makeup" : "Henna"}{" "}
                    Selection
                  </p>
                  <p className="mt-1 text-text-soft">
                    {activeCategory === "makeup" ? `${makeupConfig.look || "Choose a look"} · ${makeupConfig.tier} tier · ${makeupConfig.addons.join(", ") || "No add-ons"}` : `${hennaConfig.occasion || "Choose occasion"} · ${hennaConfig.style || "Choose style"} · ${(hennaConfig.coverageAreas || []).join(", ") || "Choose coverage"} · ${hennaConfig.people} person(s)`}
                  </p>
                  <p className="mt-3 font-berkshire text-2xl text-maroon">
                    PKR{" "}
                    {(activeCategory === "makeup" ? makeupPrice : hennaPrice).toLocaleString()}
                  </p>
                </div>
                <button onClick={() => saveStudio(activeCategory)} className={`mt-5 w-full rounded-full bg-gradient-to-r from-maroon to-maroon-light py-3 font-semibold text-white ${(activeCategory === "makeup" ? makeupConfig.step >= 4 : hennaConfig.step >= 5) ? "" : "hidden"}`}>
                  Add {activeCategory === "makeup" ? "Makeup" : "Henna"} to My
                  Event
                </button>
                {activeCategory === "henna" && <button onClick={() => setHennaConfig(current => ({
              intro: false,
              step: 1,
              occasion: "",
              style: "",
              coverageAreas: [],
              people: 1,
              date: "",
              time: "",
              city: current.city,
              address: "",
              location: "At Home"
            }))} className={`mt-3 btn-outline ${(activeCategory === "makeup" ? makeupConfig.step >= 4 : hennaConfig.step >= 5) ? "" : "hidden"}`}>
                    Discard
                  </button>}
              </div>
            </motion.div>
          </section> : activeCategory === "entry" ? <section className="mx-auto max-w-6xl py-5">
            {!entryConfig.intro ? <div className="rounded-t-[3rem] rounded-br-[3rem] border-4 border-maroon/20 bg-white/80 p-8 text-center shadow-lg">
                <h2 className="font-berkshire text-3xl">
                  Create Your Grand Entrance
                </h2>
                <p className="mt-3 text-text-soft">
                  Choose a memorable entrance that matches your celebration,
                  venue and budget.
                </p>
                <button onClick={() => setEntryConfig(current => ({
            ...current,
            intro: true
          }))} className="btn-primary mt-6">
                  Explore Entry Styles
                </button>
              </div> : <div className="rounded-t-[3rem] rounded-br-[3rem] border-4 border-maroon/20 bg-white/80 p-6 shadow-lg">
                <p className="text-sm font-semibold text-maroon">
                  Grand entrance · Step {entryConfig.step} of 5
                </p>
                {entryConfig.step > 1 && <button onClick={() => setEntryConfig(current => ({
            ...current,
            step: current.step - 1
          }))} className="mt-3 text-sm font-semibold text-maroon underline">
                    Back
                  </button>}
                {entryConfig.step === 1 && <>
                    <h2 className="mt-2 font-berkshire text-3xl">
                      Choose Entry Style
                    </h2>
                    <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                      {entryStyles.map((style, index) => <motion.article key={style.name} initial={{
                opacity: 0,
                y: 18
              }} animate={{
                opacity: 1,
                y: 0
              }} transition={{
                delay: index * 0.06
              }} className={`rounded-t-[2rem] rounded-br-[2rem] border-2 p-4 ${entryConfig.style?.name === style.name ? "border-gold bg-gold/10" : "border-maroon/20"}`}>
                          <div className="h-28 rounded-t-[1.5rem] rounded-br-[1.5rem] bg-[linear-gradient(135deg,rgba(139,42,92,.25),rgba(212,175,55,.25))]" />
                          <h3 className="mt-3 font-berkshire text-xl">
                            {style.name}
                          </h3>
                          <p className="text-xs text-text-soft">
                            Best for: {style.best}
                            <br />
                            {style.setting}
                          </p>
                          <p className="mt-2 font-semibold text-maroon">
                            PKR {style.price.toLocaleString()}
                          </p>
                          <button onClick={() => setEntryConfig(current => ({
                  ...current,
                  style,
                  step: 2
                }))} className="btn-outline mt-3 w-full text-sm">
                            Select Entry
                          </button>
                        </motion.article>)}
                    </div>
                  </>}
                {entryConfig.step === 2 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">
                      Event Suitability
                    </h2>
                    <p className="mt-3 rounded-xl bg-gold/10 p-4 text-sm">
                      Best suited for your selected event:{" "}
                      {eventPlan?.occasion || eventPlan?.title || "your celebration"}
                      . This entry is available; suitability may vary by venue.
                    </p>
                    <button onClick={() => setEntryConfig(current => ({
              ...current,
              step: 3,
              setting: eventPlan?.eventMode || "Venue Event",
              city: eventPlan?.city || current.city,
              guests: eventPlan?.guests || current.guests
            }))} className="btn-primary mt-4">
                      Continue
                    </button>
                  </div>}
                {entryConfig.step === 3 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">
                      Customize Your Entrance
                    </h2>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {Object.keys(entryAddonPrices).map(addon => <button key={addon} onClick={() => setEntryConfig(current => ({
                ...current,
                addons: current.addons.includes(addon) ? current.addons.filter(item => item !== addon) : [...current.addons, addon]
              }))} className={`rounded-full border px-4 py-2 text-sm ${entryConfig.addons.includes(addon) ? "border-gold bg-gold/15" : "border-maroon/20"}`}>
                          {addon} + PKR{" "}
                          {entryAddonPrices[addon].toLocaleString()}
                        </button>)}
                    </div>
                    <p className="mt-4 text-sm text-text-soft">
                      Cold fireworks require sufficient outdoor clearance. Fog
                      performs best in enclosed entrances.
                    </p>
                    <button onClick={() => setEntryConfig(current => ({
              ...current,
              step: 4
            }))} className="btn-primary mt-4">
                      Continue
                    </button>
                  </div>}
                {entryConfig.step === 4 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">Booking Details</h2>
                    <div className="mt-4 grid gap-3 sm:grid-cols-3">
                      <input type="date" value={entryConfig.date} onChange={e => setEntryConfig(c => ({
                ...c,
                date: e.target.value
              }))} className="rounded border p-2" />
                      <input value={entryConfig.city} placeholder="City" onChange={e => setEntryConfig(c => ({
                ...c,
                city: e.target.value
              }))} className="rounded border p-2" />
                      <input type="number" value={entryConfig.guests || ""} placeholder="Expected guests" onChange={e => setEntryConfig(c => ({
                ...c,
                guests: Number(e.target.value) || 0
              }))} className="rounded border p-2" />
                    </div>
                    <button onClick={() => setEntryConfig(current => ({
              ...current,
              step: 5
            }))} className="btn-primary mt-4">
                      Continue
                    </button>
                  </div>}
                {entryConfig.step === 5 && <div className="mt-5 rounded-2xl border border-gold/50 bg-gold/10 p-5">
                    <h2 className="font-berkshire text-3xl">
                      Your Couple Entry
                    </h2>
                    <p className="mt-2">{entryConfig.style?.name}</p>
                    <p className="text-sm text-text-soft">
                      {entryConfig.addons.join(" · ") || "No add-ons"} ·{" "}
                      {entryConfig.setting || "Venue Event"}
                    </p>
                    <p className="mt-4 font-berkshire text-2xl text-maroon">
                      Estimated Total: PKR {entryPrice.toLocaleString()}
                    </p>
                    <div className="mt-4 flex gap-3">
                      <button onClick={() => setEntryConfig(c => ({
                ...c,
                step: 4
              }))} className="btn-outline">
                        Back
                      </button>
                      <button onClick={saveEntry} className="btn-primary flex-1">
                        Add Entry to My Event
                      </button>
                      <button onClick={() => setEntryConfig({
                intro: false,
                step: 1,
                style: null,
                addons: [],
                date: "",
                city: "",
                setting: "",
                guests: 0
              })} className="btn-outline">
                        Discard
                      </button>
                    </div>
                  </div>}
              </div>}
          </section> : activeCategory === "cakes" ? <section className="mx-auto max-w-6xl py-5">
            {!cakeConfig.intro ? <div className="rounded-t-[3rem] rounded-br-[3rem] border-4 border-maroon/20 bg-white/80 p-8 text-center shadow-lg">
                <h2 className="font-berkshire text-3xl">
                  Choose the Perfect Celebration Cake
                </h2>
                <p className="mt-3 text-text-soft">
                  Select one of our signature cakes or design your own
                  masterpiece using Cake Builder.
                </p>
                <div className="mt-6 flex justify-center gap-3">
                  <button onClick={() => setCakeConfig(c => ({
              ...c,
              intro: true
            }))} className="btn-primary">
                    Browse Signature Cakes
                  </button>
                  <button onClick={() => navigate("/cake-builder")} className="btn-outline">
                    Open Cake Builder
                  </button>
                </div>
              </div> : !cakeConfig.cake ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {signatureCakes.map((cake, index) => <motion.article key={cake.id} initial={{
            opacity: 0,
            y: 18
          }} animate={{
            opacity: 1,
            y: 0
          }} transition={{
            delay: index * 0.04
          }} whileHover={{
            y: -5
          }} className="flex h-full min-h-[360px] flex-col overflow-hidden rounded-t-[2.5rem] rounded-br-[2.5rem] border-2 border-maroon/20 bg-white/85 p-3">
                    <img src={cake.image} alt={cake.name} className="h-36 w-full rounded-t-[2rem] rounded-br-[2rem] object-cover" />
                    <div className="flex flex-1 flex-col p-1">
                      <h3 className="mt-3 font-berkshire text-lg">
                        {cake.name}
                      </h3>
                      <p className="text-xs text-text-soft">
                        {cake.event} · {cake.flavor} · Serves {cake.servings}
                      </p>
                      <p className="mt-2 font-semibold text-maroon">
                        From PKR {cake.price.toLocaleString()}
                      </p>
                      <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
                        <button onClick={() => setCakeConfig(c => ({
                  ...c,
                  cake,
                  step: 1
                }))} className="rounded-full border-2 border-maroon py-2 text-xs font-semibold text-maroon transition hover:border-gold hover:bg-[#fff8eb]">
                          View Details
                        </button>
                        <button onClick={() => setCakeConfig(c => ({
                  ...c,
                  cake,
                  step: 1
                }))} className="rounded-full border-2 border-gold bg-maroon py-2 text-xs font-semibold text-white transition hover:border-gold hover:bg-maroon-light">
                          Select Cake
                        </button>
                      </div>
                    </div>
                  </motion.article>)}
              </div> : <div className="mx-auto max-w-3xl rounded-t-[3rem] rounded-br-[3rem] border-4 border-maroon/20 bg-white/85 p-6 shadow-lg">
                <p className="text-sm font-semibold text-maroon">
                  {cakeConfig.cake.name} · Step {cakeConfig.step} of 8
                </p>
                {cakeConfig.step > 1 && <button onClick={() => setCakeConfig(current => ({
            ...current,
            step: current.step - 1
          }))} className="mt-3 text-sm font-semibold text-maroon underline">
                    Back
                  </button>}
                <div className="mt-2 flex gap-1">
                  {Array.from({
              length: 8
            }).map((_, i) => <span key={i} className={`h-1 flex-1 rounded ${i < cakeConfig.step ? "bg-gold" : "bg-maroon/15"}`} />)}
                </div>
                {cakeConfig.step === 1 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">
                      Choose Cake Weight
                    </h2>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {["1 kg", "2 kg", "3 kg", "5 kg", "Custom"].map(value => <button key={value} onClick={() => setCakeConfig(c => ({
                ...c,
                weight: value,
                step: 2
              }))} className={`rounded-full border-2 px-4 py-2 text-sm font-semibold transition ${cakeConfig.weight === value ? "border-gold bg-[#f7dfe2]/70 text-maroon shadow-[0_0_12px_rgba(212,175,55,.25)]" : "border-maroon text-maroon hover:border-gold"}`}>
                            {value}
                          </button>)}
                    </div>
                  </div>}
                {cakeConfig.step === 2 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">
                      Choose Cake Tiers
                    </h2>
                    <div className="mt-3 flex gap-2">
                      {["Single", "Double", "Triple"].map(value => <button type="button" key={value} onClick={() => setCakeConfig(c => ({
                ...c,
                tiers: value,
                step: 3
              }))} className={`rounded-xl border-2 px-4 py-2 text-sm font-medium transition ${cakeConfig.tiers === value ? "border-gold bg-[#f7dfe2]/70 text-maroon shadow-[0_0_12px_rgba(212,175,55,.25)]" : "border-maroon/25 text-maroon"}`}>
                          {cakeConfig.tiers === value && <FaCheckCircle className="mr-1 inline text-gold" />}
                          {value}
                        </button>)}
                    </div>
                  </div>}
                {cakeConfig.step === 3 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">Choose Flavor</h2>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {["Vanilla", "Chocolate", "Red Velvet", "Black Forest", "Lotus", "Ferrero", "Pistachio", "Blueberry", "Mango", "Strawberry"].map(value => <button key={value} onClick={() => setCakeConfig(c => ({
                ...c,
                flavor: value,
                step: 4
              }))} className={`rounded-full border-2 px-4 py-2 text-sm font-semibold transition ${cakeConfig.flavor === value ? "border-gold bg-[#f7dfe2]/70 text-maroon shadow-[0_0_12px_rgba(212,175,55,.25)]" : "border-maroon text-maroon hover:border-gold"}`}>
                          {value}
                        </button>)}
                    </div>
                  </div>}
                {cakeConfig.step === 4 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">Choose Frosting</h2>
                    <div className="mt-3 flex gap-2">
                      {["Buttercream", "Fondant", "Whipped Cream", "Cream Cheese"].map(value => <button key={value} onClick={() => setCakeConfig(c => ({
                ...c,
                frosting: value,
                step: 5
              }))} className={`rounded-full border-2 px-4 py-2 text-sm font-semibold transition ${cakeConfig.frosting === value ? "border-gold bg-[#f7dfe2]/70 text-maroon shadow-[0_0_12px_rgba(212,175,55,.25)]" : "border-maroon text-maroon hover:border-gold"}`}>
                          {value}
                        </button>)}
                    </div>
                  </div>}
                {cakeConfig.step === 5 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">
                      Dietary Preferences
                    </h2>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {["Eggless", "Sugar-Free", "Gluten-Free", "Nut-Free", "No Preference"].map(value => <button type="button" key={value} onClick={() => setCakeConfig(current => {
                const dietary = Array.isArray(current.dietary) ? current.dietary : [];
                if (value === "No Preference") {
                  return {
                    ...current,
                    dietary: dietary.includes("No Preference") ? [] : ["No Preference"]
                  };
                }
                const withoutNoPreference = dietary.filter(item => item !== "No Preference");
                return {
                  ...current,
                  dietary: withoutNoPreference.includes(value) ? withoutNoPreference.filter(item => item !== value) : [...withoutNoPreference, value]
                };
              })} className={`rounded-xl border-2 px-4 py-2 text-sm font-medium transition ${cakeConfig.dietary.includes(value) ? "border-gold bg-[#f7dfe2]/70 text-maroon shadow-[0_0_12px_rgba(212,175,55,.25)]" : "border-maroon/25 text-maroon"}`}>
                          {cakeConfig.dietary.includes(value) && <FaCheckCircle className="mr-1 inline text-gold" />}
                          {value}
                        </button>)}
                    </div>
                    <button onClick={() => setCakeConfig(c => ({
              ...c,
              step: 6
            }))} className="btn-primary mt-4">
                      Continue
                    </button>
                  </div>}
                {cakeConfig.step === 6 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">
                      Allergy Information
                    </h2>
                    <input value={cakeConfig.allergy} onChange={e => setCakeConfig(c => ({
              ...c,
              allergy: e.target.value
            }))} className="mt-3 w-full rounded border p-2" placeholder="Tree Nuts, Milk, None, or other" />
                    <p className="mt-2 text-xs text-text-soft">
                      We'll include your allergy information with the bakery
                      request.
                    </p>
                    <button onClick={() => setCakeConfig(c => ({
              ...c,
              step: 7
            }))} className="btn-primary mt-4">
                      Continue
                    </button>
                  </div>}
                {cakeConfig.step === 7 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">Cake Message</h2>
                    <input maxLength="50" value={cakeConfig.message} onChange={e => setCakeConfig(c => ({
              ...c,
              message: e.target.value
            }))} className="mt-3 w-full rounded border p-2" placeholder="Happy Wedding" />
                    <button onClick={() => setCakeConfig(c => ({
              ...c,
              step: 8
            }))} className="btn-primary mt-4">
                      Continue
                    </button>
                  </div>}
                {cakeConfig.step === 8 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">Your Cake</h2>
                    <p className="mt-2">
                      {cakeConfig.weight} · {cakeConfig.tiers} ·{" "}
                      {cakeConfig.flavor} · {cakeConfig.frosting}
                    </p>
                    <select value={cakeConfig.delivery} onChange={e => setCakeConfig(c => ({
              ...c,
              delivery: e.target.value
            }))} className="mt-3 rounded border p-2">
                      <option>Pickup</option>
                      <option>Home Delivery</option>
                      <option>Venue Delivery</option>
                    </select>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <input type="date" value={cakeConfig.deliveryDate} onChange={e => setCakeConfig(c => ({
                ...c,
                deliveryDate: e.target.value
              }))} className="rounded border p-2" />
                      <input type="time" value={cakeConfig.deliveryTime} onChange={e => setCakeConfig(c => ({
                ...c,
                deliveryTime: e.target.value
              }))} className="rounded border p-2" />
                    </div>
                    {cakeConfig.delivery === "Pickup" ? <p className="mt-3 rounded-xl bg-gold/10 p-3 text-sm">
                        Pickup Location: WishGenie Bakery
                        <br />
                        {eventPlan?.city || cakeConfig.city || "Your selected city"}
                      </p> : <textarea value={cakeConfig.address} onChange={e => setCakeConfig(c => ({
              ...c,
              address: e.target.value
            }))} required className="mt-3 min-h-24 w-full rounded border p-2" placeholder={cakeConfig.delivery === "Venue Delivery" ? "Venue Address" : "Delivery Address"} />}
                    <p className="mt-4 font-berkshire text-2xl text-maroon">
                      Estimated Total: PKR {cakePrice.toLocaleString()}
                    </p>
                    <div className="mt-4 flex gap-3">
                      <button onClick={() => setCakeConfig(c => ({
                ...c,
                step: 7
              }))} className="btn-outline">
                        Back
                      </button>
                      <button onClick={saveCake} className="btn-primary flex-1">
                        {selectedServices.some(item => item.id === "studio-cake") ? "Update Cake Selection" : "Add Cake to My Event"}
                      </button>
                      <button onClick={() => setCakeConfig({
                intro: false,
                cake: null,
                step: 1,
                weight: "1 kg",
                tiers: "Single",
                flavor: "Vanilla",
                frosting: "Buttercream",
                dietary: [],
                allergy: "None",
                message: "",
                delivery: "Pickup",
                address: "",
                deliveryDate: "",
                deliveryTime: ""
              })} className="btn-outline">
                        Discard
                      </button>
                    </div>
                    <p className="mt-5 text-sm text-text-soft">
                      Want something completely unique? Design your own cake
                      with WishGenie Cake Builder.
                    </p>
                    <button onClick={() => navigate("/cake-builder")} className="btn-outline mt-2">
                      Open Cake Builder
                    </button>
                  </div>}
              </div>}
          </section> : activeCategory === "facial" ? <section className="mx-auto max-w-4xl py-5">
            {!facialConfig.intro ? <motion.div initial={{
          opacity: 0,
          y: 18
        }} animate={{
          opacity: 1,
          y: 0
        }} className="rounded-t-[3rem] rounded-br-[3rem] border-4 border-maroon/20 bg-white/80 p-8 text-center shadow-lg">
                <h2 className="font-berkshire text-3xl">
                  Find Your Perfect Facial Match
                </h2>
                <p className="mt-3 text-text-soft">
                  Answer a few simple questions and WishGenie will recommend the
                  most suitable facial kit for your skin and upcoming event.
                </p>
                <button onClick={() => setFacialConfig(c => ({
            ...c,
            intro: true
          }))} className="btn-primary mt-6">
                  Start Facial Analysis
                </button>
              </motion.div> : <motion.div layout className="rounded-t-[3rem] rounded-br-[3rem] border-4 border-maroon/20 bg-white/85 p-6 shadow-lg">
                <p className="text-sm font-semibold text-maroon">
                  Step {facialConfig.step} of 5
                </p>
                <div className="mt-2 flex gap-1">
                  {[1, 2, 3, 4, 5].map(i => <span key={i} className={`h-1 flex-1 rounded ${i <= facialConfig.step ? "bg-gold" : "bg-maroon/15"}`} />)}
                </div>
                {facialConfig.step > 1 && <button onClick={() => setFacialConfig(c => ({
            ...c,
            step: c.step - 1
          }))} className="mt-3 text-sm text-maroon underline">
                    Back
                  </button>}
                {facialConfig.step === 1 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">
                      Choose Skin Tone
                    </h2>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {["Fair", "Light", "Medium", "Wheatish", "Tan", "Deep"].map(v => <button key={v} onClick={() => setFacialConfig(c => ({
                ...c,
                tone: v,
                step: 2
              }))} className="btn-outline">
                          {v}
                        </button>)}
                    </div>
                  </div>}
                {facialConfig.step === 2 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">
                      Choose Skin Type
                    </h2>
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {["Normal", "Dry", "Oily", "Combination", "Sensitive", "Acne-Prone"].map(v => <button key={v} onClick={() => setFacialConfig(c => ({
                ...c,
                type: v,
                step: 3
              }))} className="rounded-xl border-2 border-maroon/20 p-3 text-left hover:border-gold">
                          {v}
                          <span className="block text-xs text-text-soft">
                            Personalized care match
                          </span>
                        </button>)}
                    </div>
                  </div>}
                {facialConfig.step === 3 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">
                      Main Skin Concern
                    </h2>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {["Acne", "Dryness", "Pigmentation", "Dark Spots", "Large Pores", "Uneven Texture", "Sensitivity", "No Concern"].map(v => <button key={v} onClick={() => setFacialConfig(c => ({
                ...c,
                concern: v,
                step: 4
              }))} className="btn-outline">
                          {v}
                        </button>)}
                    </div>
                  </div>}
                {facialConfig.step === 4 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">Preferences</h2>
                    <select value={facialConfig.preference} onChange={e => setFacialConfig(c => ({
              ...c,
              preference: e.target.value
            }))} className="mt-3 rounded border p-2">
                      <option>Pakistani</option>
                      <option>International</option>
                      <option>Sensitive Skin</option>
                      <option>Fragrance Free</option>
                      <option>No Preference</option>
                    </select>
                    <select value={facialConfig.budget} onChange={e => setFacialConfig(c => ({
              ...c,
              budget: e.target.value
            }))} className="ml-2 rounded border p-2">
                      <option>Under 5000</option>
                      <option>5000-10000</option>
                      <option>10000-18000</option>
                      <option>18000+</option>
                    </select>
                    <button onClick={() => setFacialConfig(c => ({
              ...c,
              step: 5
            }))} className="btn-primary ml-2">
                      Find Matches
                    </button>
                  </div>}
                {facialConfig.step === 5 && !facialConfig.kit && <div className="mt-5 grid gap-4 sm:grid-cols-3">
                    {facialKits.map((kit, i) => <motion.div key={kit.name} initial={{
              opacity: 0,
              y: 18
            }} animate={{
              opacity: 1,
              y: 0
            }} transition={{
              delay: i * 0.2
            }} className="rounded-2xl border-2 border-gold/50 p-4">
                        <b>{kit.name}</b>
                        <p className="mt-2 text-maroon">{kit.match}% Match</p>
                        <p className="text-xs text-text-soft">{kit.for}</p>
                        <p className="mt-2">PKR {kit.price.toLocaleString()}</p>
                        <button onClick={() => setFacialConfig(c => ({
                ...c,
                kit
              }))} className="btn-primary mt-3">
                          Select Kit
                        </button>
                      </motion.div>)}
                  </div>}
                {facialConfig.step === 5 && facialConfig.kit && <div className="mt-5 rounded-2xl bg-gold/10 p-5">
                    <h2 className="font-berkshire text-3xl">
                      Your Facial Selection
                    </h2>
                    <p>
                      {facialConfig.kit.name} · {facialConfig.kit.match}% Match
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {Object.keys(facialAddonPrices).map(a => <button key={a} onClick={() => setFacialConfig(c => ({
                ...c,
                addons: c.addons.includes(a) ? c.addons.filter(x => x !== a) : [...c.addons, a]
              }))} className="btn-outline">
                          {a}
                        </button>)}
                    </div>
                    <p className="mt-4 text-xs text-text-soft">
                      Perform a patch test before using any new product. Consult
                      a dermatologist for persistent or severe concerns.
                    </p>
                    <p className="mt-3 font-berkshire text-2xl text-maroon">
                      PKR {facialPrice.toLocaleString()}
                    </p>
                    <button onClick={saveFacial} className="btn-primary mt-3">
                      Add Facial to My Event
                    </button>
                  </div>}
              </motion.div>}
          </section> : activeCategory === "dj" ? <section className="mx-auto max-w-5xl py-5">
            {!djConfig.intro ? <div className="rounded-t-[3rem] rounded-br-[3rem] border-4 border-maroon/20 bg-white/80 p-8 text-center shadow-lg">
                <h2 className="font-berkshire text-3xl">
                  Create the Perfect DJ Experience
                </h2>
                <p className="mt-3 text-text-soft">
                  Choose your DJ package, music preferences, duration, lighting
                  effects, and venue requirements.
                </p>
                <button onClick={() => setDjConfig(c => ({
            ...c,
            intro: true
          }))} className="btn-primary mt-6">
                  Build My DJ Setup
                </button>
              </div> : <div className="rounded-t-[3rem] rounded-br-[3rem] border-4 border-maroon/20 bg-white/85 p-6 shadow-lg">
                <p className="text-sm font-semibold text-maroon">
                  DJ Setup · Step {djConfig.step} of 5
                </p>
                {djConfig.step > 1 && <button onClick={() => setDjConfig(c => ({
            ...c,
            step: c.step - 1
          }))} className="mt-3 text-sm text-maroon underline">
                    Back
                  </button>}
                {djConfig.step === 1 && <div className="mt-5 grid gap-4 md:grid-cols-3">
                    {[["DJ Essentials", 30000, 4], ["DJ + Dance Floor", 50000, 6], ["Premium Celebration DJ", 75000, 8]].map(([name, price, hours]) => <div key={name} className="rounded-2xl border-2 border-maroon/20 p-4">
                        <h3 className="font-berkshire text-xl">{name}</h3>
                        <p className="text-sm text-text-soft">
                          Up to {hours} hours · Large sound selected separately
                        </p>
                        <p className="mt-2 text-maroon">
                          PKR {price.toLocaleString()}
                        </p>
                        <button onClick={() => setDjConfig(c => ({
                ...c,
                pack: {
                  name,
                  price,
                  hours
                },
                duration: hours,
                step: 2
              }))} className="btn-primary mt-3">
                          Select Package
                        </button>
                      </div>)}
                  </div>}
                {djConfig.step === 2 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">
                      Music Preferences
                    </h2>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {["Pakistani Wedding", "Bollywood", "Punjabi", "English Pop", "Arabic", "Instrumental", "Qawwali", "Retro", "Custom Playlist"].map(genre => <button type="button" key={genre} onClick={() => setDjConfig(current => ({
                ...current,
                genres: current.genres.includes(genre) ? current.genres.filter(item => item !== genre) : [...current.genres, genre]
              }))} className={`rounded-full border-2 px-5 py-2 text-sm font-semibold ${djConfig.genres.includes(genre) ? "border-gold bg-[#f7dfe2]/70 text-maroon shadow-[0_0_12px_rgba(212,175,55,.25)]" : "border-maroon text-maroon hover:border-gold"}`}>
                          {djConfig.genres.includes(genre) && <FaCheckCircle className="mr-1 inline text-gold" />}
                          {genre}
                        </button>)}
                    </div>
                    <button onClick={() => setDjConfig(c => ({
              ...c,
              step: 3
            }))} className="btn-primary mt-4">
                      Continue
                    </button>
                  </div>}
                {djConfig.step === 3 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">Duration</h2>
                    <input type="number" min="2" max="12" value={djConfig.duration} onChange={e => setDjConfig(c => ({
              ...c,
              duration: Math.max(2, Number(e.target.value) || 2)
            }))} className="mt-3 rounded border p-2" />
                    <button onClick={() => setDjConfig(c => ({
              ...c,
              step: 4
            }))} className="btn-primary ml-3">
                      Continue
                    </button>
                  </div>}
                {djConfig.step === 4 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">
                      Lighting & Effects
                    </h2>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {["Dance-Floor Lighting", "Moving Head Lights", "LED DJ Booth", "Fog Machine", "Cold Sparks", "Smoke Effects", "Extra DJ Hour", "Backup DJ Console"].map(effect => <button type="button" key={effect} onClick={() => setDjConfig(current => ({
                ...current,
                effects: current.effects.includes(effect) ? current.effects.filter(item => item !== effect) : [...current.effects, effect]
              }))} className={`rounded-full border-2 px-5 py-2 text-sm font-semibold ${djConfig.effects.includes(effect) ? "border-gold bg-[#f7dfe2]/70 text-maroon shadow-[0_0_12px_rgba(212,175,55,.25)]" : "border-maroon text-maroon hover:border-gold"}`}>
                          {djConfig.effects.includes(effect) && <FaCheckCircle className="mr-1 inline text-gold" />}
                          {effect}
                        </button>)}
                    </div>
                    <button onClick={() => setDjConfig(c => ({
              ...c,
              step: 5
            }))} className="btn-primary mt-4">
                      Continue
                    </button>
                  </div>}
                {djConfig.step === 5 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">Your DJ Setup</h2>
                    <p>
                      {djConfig.pack?.name} · {djConfig.duration} hours ·{" "}
                      {djConfig.genres.join(" · ")}
                    </p>
                    <p className="mt-2">
                      {djConfig.effects.join(" · ") || "No effects"} ·{" "}
                      {eventPlan?.city || "Selected city"}
                    </p>
                    <button onClick={() => {
              const price = (djConfig.pack?.price || 0) + Math.max(0, djConfig.duration - (djConfig.pack?.hours || 0)) * 5000 + djConfig.effects.length * 5000;
              setSelectedServices(c => [...c.filter(x => x.id !== "studio-dj"), {
                id: "studio-dj",
                name: djConfig.pack?.name,
                category: "dj",
                selectedPrice: price,
                price,
                customization: djConfig
              }]);
              toast.success("DJ added to your event", {
                id: "dj"
              });
              setTimeout(() => setDjConfig({
                intro: false,
                step: 1,
                pack: null,
                genres: [],
                duration: 4,
                effects: [],
                city: "",
                guestRequests: true,
                clean: false
              }), 800);
            }} className="btn-primary mt-4">
                      Add DJ to My Event
                    </button>
                  </div>}
              </div>}
          </section> : activeCategory === "sound" ? <section className="mx-auto max-w-4xl py-5">
            {!soundConfig.intro ? <motion.div initial={{
          opacity: 0,
          y: 18
        }} animate={{
          opacity: 1,
          y: 0
        }} className="rounded-t-[3rem] rounded-br-[3rem] border-4 border-maroon/20 bg-white/80 p-8 text-center shadow-lg">
                <h2 className="font-berkshire text-3xl">
                  Build the Perfect Sound Setup
                </h2>
                <p className="mt-3 text-text-soft">
                  Tell WishGenie about your event, audience and venue, and we'll
                  recommend the ideal professional sound setup.
                </p>
                <button type="button" onClick={() => setSoundConfig(current => ({
            ...current,
            intro: true,
            step: current.step || 1
          }))} className="mt-6 rounded-full border-2 border-gold bg-maroon px-5 py-2 text-xs font-semibold text-white transition hover:border-gold hover:bg-maroon-light">
                  Build My Sound Setup
                </button>
              </motion.div> : <motion.div layout className="rounded-t-[3rem] rounded-br-[3rem] border-4 border-maroon/20 bg-white/85 p-6 shadow-lg">
                <p className="text-sm font-semibold text-maroon">
                  Sound Studio · Step {soundConfig.step} of 7
                </p>
                {soundConfig.step > 1 && <button type="button" onClick={() => setSoundConfig(c => ({
            ...c,
            step: c.step - 1
          }))} className="mt-3 rounded-full border-2 border-maroon px-5 py-2 text-xs font-semibold text-maroon transition hover:border-gold hover:bg-[#fff8eb]">
                    Back
                  </button>}
                {soundConfig.step === 1 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">Program Type</h2>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {["Quran Recitation", "Naat / Nasheed", "Speeches", "Songs", "Qawwali", "Conference Audio", "Mixed Program"].map(v => <button key={v} type="button" onClick={() => setSoundConfig(c => ({
                ...c,
                program: v,
                step: 2
              }))} className={`rounded-full border-2 px-5 py-2 text-xs font-semibold transition ${soundConfig.program === v ? "border-gold bg-[#fff8eb] text-maroon shadow-[0_4px_14px_rgba(199,154,61,0.18)]" : "border-maroon text-maroon hover:border-gold hover:bg-[#fff8eb]"}`}>
                          {v}
                        </button>)}
                    </div>
                  </div>}
                {soundConfig.step === 2 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">Venue Type</h2>
                    <div className="mt-3 flex gap-3">
                      {["Indoor", "Outdoor"].map(v => <button key={v} type="button" onClick={() => setSoundConfig(c => ({
                ...c,
                venue: v,
                step: 3
              }))} className={`rounded-full border-2 px-5 py-2 text-xs font-semibold transition ${soundConfig.venue === v ? "border-gold bg-[#fff8eb] text-maroon shadow-[0_4px_14px_rgba(199,154,61,0.18)]" : "border-maroon text-maroon hover:border-gold hover:bg-[#fff8eb]"}`}>
                          {v}
                        </button>)}
                    </div>
                  </div>}
                {soundConfig.step === 3 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">Guest Count</h2>
                    <div className="mt-3 flex items-center gap-3">
                      <button type="button" onClick={() => setSoundConfig(c => ({
                ...c,
                guests: Math.max(10, c.guests - 10)
              }))} className="rounded-full border-2 border-maroon px-5 py-2 text-xs font-semibold text-maroon transition hover:border-gold hover:bg-[#fff8eb]">
                        -
                      </button>
                      <input type="number" min="10" max="2000" value={soundConfig.guests} onChange={e => setSoundConfig(c => ({
                ...c,
                guests: Math.min(2000, Math.max(10, Number(e.target.value) || 10))
              }))} className="w-24 rounded border p-2" />
                      <button type="button" onClick={() => setSoundConfig(c => ({
                ...c,
                guests: Math.min(2000, c.guests + 10)
              }))} className="rounded-full border-2 border-maroon px-5 py-2 text-xs font-semibold text-maroon transition hover:border-gold hover:bg-[#fff8eb]">
                        +
                      </button>
                      <button type="button" onClick={() => setSoundConfig(c => ({
                ...c,
                step: 4
              }))} className="rounded-full border-2 border-gold bg-maroon px-5 py-2 text-xs font-semibold text-white transition hover:border-gold hover:bg-maroon-light">
                        Continue
                      </button>
                    </div>
                  </div>}
                {soundConfig.step === 4 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">Microphones</h2>
                    {[["wired", "Wired"], ["wireless", "Wireless"]].map(([key, label]) => <label key={key} className="mt-3 flex items-center gap-3">
                        {label}
                        <input type="number" min="0" value={soundConfig[key]} onChange={e => setSoundConfig(c => ({
                ...c,
                [key]: Math.max(0, Number(e.target.value) || 0)
              }))} className="w-20 rounded border p-2" />
                      </label>)}
                    <button type="button" onClick={() => setSoundConfig(c => ({
              ...c,
              step: 5
            }))} className="mt-4 rounded-full border-2 border-gold bg-maroon px-5 py-2 text-xs font-semibold text-white transition hover:border-gold hover:bg-maroon-light">
                      Continue
                    </button>
                  </div>}
                {soundConfig.step === 5 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">Equipment</h2>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {["Stage Monitors", "Subwoofers", "Mixer Console", "Recording Output", "Backup Generator", "Sound Technician", "Separate Speaker Zone"].map(v => <button key={v} type="button" onClick={() => setSoundConfig(c => ({
                ...c,
                equipment: c.equipment.includes(v) ? c.equipment.filter(x => x !== v) : [...c.equipment, v]
              }))} className={`rounded-full border-2 px-5 py-2 text-xs font-semibold transition ${soundConfig.equipment.includes(v) ? "border-gold bg-[#fff8eb] text-maroon shadow-[0_4px_14px_rgba(199,154,61,0.18)]" : "border-maroon text-maroon hover:border-gold hover:bg-[#fff8eb]"}`}>
                          {v}
                        </button>)}
                    </div>
                    <button type="button" onClick={() => setSoundConfig(c => ({
              ...c,
              step: 6
            }))} className="mt-4 rounded-full border-2 border-gold bg-maroon px-5 py-2 text-xs font-semibold text-white transition hover:border-gold hover:bg-maroon-light">
                      Continue
                    </button>
                  </div>}
                {soundConfig.step === 6 && <div className="mt-5">
                    <h2 className="font-berkshire text-3xl">Duration</h2>
                    <div className="mt-3 flex gap-2">
                      {[2, 4, 6, 8].map(v => <button key={v} type="button" onClick={() => setSoundConfig(c => ({
                ...c,
                duration: v,
                step: 7
              }))} className={`rounded-full border-2 px-5 py-2 text-xs font-semibold transition ${soundConfig.duration === v ? "border-gold bg-[#fff8eb] text-maroon shadow-[0_4px_14px_rgba(199,154,61,0.18)]" : "border-maroon text-maroon hover:border-gold hover:bg-[#fff8eb]"}`}>
                          {v} Hours
                        </button>)}
                    </div>
                  </div>}
                {soundConfig.step === 7 && <div className="mt-5 rounded-2xl bg-gold/10 p-5">
                    <h2 className="font-berkshire text-3xl">
                      Your Sound Setup
                    </h2>
                    <p>
                      {soundConfig.guests > 250 ? "Large Setup" : soundConfig.guests > 80 ? "Medium Setup" : "Small Setup"}{" "}
                      · {soundConfig.program} · {soundConfig.venue} ·{" "}
                      {soundConfig.guests} Guests
                    </p>
                    <p>
                      {soundConfig.wireless} Wireless Mics ·{" "}
                      {soundConfig.equipment.join(" · ") || "Standard equipment"}
                    </p>
                    <p className="mt-3 font-berkshire text-2xl text-maroon">
                      Estimated Total: PKR{" "}
                      {((soundConfig.guests > 250 ? 60000 : soundConfig.guests > 80 ? 35000 : 18000) + soundConfig.wireless * 2000 + soundConfig.equipment.length * 3000).toLocaleString()}
                    </p>
                    <button type="button" onClick={() => {
              const price = (soundConfig.guests > 250 ? 60000 : soundConfig.guests > 80 ? 35000 : 18000) + soundConfig.wireless * 2000 + soundConfig.equipment.length * 3000;
              setSelectedServices(c => [...c.filter(x => x.id !== "studio-sound"), {
                id: "studio-sound",
                name: "Professional Sound Setup",
                category: "sound",
                price,
                selectedPrice: price,
                customization: soundConfig
              }]);
              toast.success("Sound setup added to your event", {
                id: "sound"
              });
              setTimeout(() => setSoundConfig({
                intro: false,
                step: 1,
                program: "",
                venue: "Indoor",
                guests: 80,
                wired: 0,
                wireless: 0,
                equipment: [],
                duration: 2
              }), 800);
            }} className="mt-4 rounded-full border-2 border-gold bg-maroon px-5 py-2 text-xs font-semibold text-white transition hover:border-gold hover:bg-maroon-light">
                      Add Sound to My Event
                    </button>
                  </div>}
              </motion.div>}
          </section> : filteredServices.length === 0 ? <div className="text-center py-12">
            <p className="text-text-soft">
              No services found in this category.
            </p>
          </div> : <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredServices.map(service => {
          const currentPackage = selectedPackage.global || selectedPackage[service.id] || "basic";
          return <motion.div key={service.id} variants={fadeInUp} whileHover={{
            y: -5
          }} className="bg-white/85 backdrop-blur-sm rounded-2xl overflow-hidden border-4 border-maroon/15 hover:border-gold transition-all duration-300 cursor-pointer" onClick={() => openServiceModal(service)}>
                  <div className="relative h-40 overflow-hidden">
                    <motion.img src={service.image} alt={service.name} className="w-full h-full object-cover" whileHover={{
                scale: 1.1
              }} transition={{
                duration: 0.4
              }} />
                    <motion.button whileHover={{
                scale: 1.1
              }} whileTap={{
                scale: 0.9
              }} onClick={e => toggleWishlist(service, e)} className="absolute top-2 right-2 w-8 h-8 bg-white/80 rounded-full flex items-center justify-center">
                      {isSaved("services", service.id) ? <FaHeart className="w-4 h-4 text-red-500" /> : <FaRegHeart className="w-4 h-4 text-text-soft" />}
                    </motion.button>
                    <div className="absolute bottom-2 left-2 bg-maroon/90 rounded-full px-2 py-0.5">
                      <span className="text-white text-xs">
                        ⭐ {service.rating}
                      </span>
                    </div>
                  </div>

                  <div className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="font-berkshire text-lg text-text-dark leading-tight">
                        {service.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1 mb-2">
                      <span className="text-maroon font-bold">
                        PKR{" "}
                        {getPackagePrice(service, currentPackage).toLocaleString()}
                      </span>
                    </div>

                    <p className="text-text-soft text-xs line-clamp-2 mb-3">
                      {service.description}
                    </p>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1">
                        <input type="checkbox" checked={compareList.includes(service.id)} onChange={e => {
                    e.stopPropagation();
                    toggleCompare(service, e);
                  }} onClick={e => e.stopPropagation()} className="w-4 h-4 accent-maroon rounded" />
                        <span className="text-xs text-text-soft">Compare</span>
                      </div>
                      <button onClick={e => {
                  e.stopPropagation();
                  openServiceModal(service);
                }} className="text-xs text-maroon underline">
                        View Details
                      </button>
                      <motion.button whileHover={{
                  scale: 1.05
                }} whileTap={{
                  scale: 0.95
                }} onClick={e => {
                  e.stopPropagation();
                  toggleSelectService(service, currentPackage);
                }} className={`px-3 py-1 rounded-full text-xs font-semibold transition-all ${selectedServices.find(s => s.id === service.id) ? "bg-green-600 text-white" : "border-2 border-maroon text-maroon hover:bg-maroon hover:text-white"}`}>
                        {selectedServices.find(s => s.id === service.id) ? <span className="inline-flex items-center gap-1">
                            <FaCheckCircle className="w-3 h-3" /> Selected
                          </span> : "Select"}
                      </motion.button>
                    </div>
                  </div>
                </motion.div>;
        })}
          </motion.div>}

        {}
        {selectedServices.length > 0 && <motion.div initial={{
        opacity: 0,
        y: 30
      }} animate={{
        opacity: 1,
        y: 0
      }} className="glass-card p-6 mt-10 border-4 border-gold-light">
            <h3 className="font-berkshire text-xl text-text-dark mb-4 flex items-center gap-2">
              <FaCheckCircle className="text-gold" /> Your Selected Services (
              {selectedServices.length})
            </h3>
            <div className="space-y-2 mb-4">
              {selectedServices.map(service => <div key={service.id} className="flex justify-between items-center p-2 bg-white/50 rounded-lg">
                  <span className="font-medium text-text-dark">
                    {service.name}
                    {service.dressOptions && <span className="block text-xs font-normal text-text-soft">
                        {service.dressOptions.size} ·{" "}
                        {service.dressOptions.color} · Qty{" "}
                        {service.dressOptions.quantity}
                        {service.dressOptions.fulfillment === "rent" && <><br />Rental · {service.dressOptions.rentalDuration} · {service.dressOptions.pickupMethod}<br />Refundable deposit: PKR {Number(service.dressOptions.refundableSecurityDeposit || 0).toLocaleString()}</>}
                      </span>}
                    {service.customization && <span className="block text-xs font-normal text-text-soft">
                        {serviceDetailText(service)}
                      </span>}
                  </span>
                  <span className="text-maroon font-bold">
                    PKR{" "}
                    {(service.selectedPrice || service.price).toLocaleString()}
                  </span>
                </div>)}
              <div className="pt-3 border-t-2 border-gold-light flex justify-between font-bold">
                <span className="text-lg">Total</span>
                <span className="text-maroon text-2xl">
                  PKR {totalPrice.toLocaleString()}
                </span>
              </div>
            </div>
            <motion.button whileHover={{
          scale: 1.02
        }} whileTap={{
          scale: 0.98
        }} onClick={downloadSummary} className="flex items-center justify-center gap-2 w-full py-2 bg-gradient-to-r from-maroon to-maroon-light text-white rounded-full font-semibold">
              <FaDownload /> Download Summary
            </motion.button>
          </motion.div>}
      </div>

      {}
      <AnimatePresence>
        {showSummary && <motion.div initial={{
        opacity: 0
      }} animate={{
        opacity: 1
      }} exit={{
        opacity: 0
      }} className="fixed inset-0 z-50 bg-black/35 backdrop-blur-sm" onClick={() => setShowSummary(false)}>
            <motion.aside initial={{
          x: "100%"
        }} animate={{
          x: 0
        }} exit={{
          x: "100%"
        }} transition={{
          type: "spring",
          damping: 28,
          stiffness: 260
        }} onClick={event => event.stopPropagation()} className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l-4 border-gold bg-[#fffaf5] p-5 shadow-2xl">
              <div className="flex items-start justify-between border-b border-maroon/15 pb-4">
                <div>
                  <p className="text-xs uppercase tracking-wide text-maroon">
                    Service Selection Estimate
                  </p>
                  <h2 className="font-berkshire text-2xl text-text-dark">
                    Your chosen details
                  </h2>
                </div>
                <button onClick={() => setShowSummary(false)} className="p-2 text-maroon" aria-label="Close selected services">
                  <FaTimes />
                </button>
              </div>
              <p className="mt-3 text-sm text-text-soft">
                {eventPlan ? `${eventPlan.title || eventPlan.name} · ${eventPlan.city || "City pending"}` : "Choose an event plan to connect dates and availability."}
              </p>
              <div className="mt-5 flex-1 space-y-3 overflow-y-auto pr-1">
                {selectedServices.length === 0 ? <p className="rounded-xl border border-dashed border-maroon/25 p-5 text-center text-sm text-text-soft">
                    Select services to build your estimate.
                  </p> : selectedServices.map(service => <div key={service.id} className="flex items-center justify-between gap-3 rounded-xl border border-maroon/15 bg-white/70 p-3">
                      <div>
                        <p className="font-semibold text-text-dark">
                          {service.name}
                        </p>
                        <p className="text-xs text-text-soft">
                          {serviceDetailText(service)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-maroon">
                          PKR{" "}
                          {(service.selectedPrice || service.price).toLocaleString()}
                        </p>
                        <button onClick={() => {
                  setActiveCategory(service.category);
                  setShowSummary(false);
                  openServiceModal(service);
                }} className="mr-3 text-xs text-maroon underline">
                          Edit
                        </button>
                        <button onClick={() => toggleSelectService(service)} className="text-xs text-maroon underline">
                          Remove
                        </button>
                      </div>
                    </div>)}
              </div>
              <div className="mt-4 border-t-2 border-gold/40 pt-4">
                <div className="mb-4 flex justify-between text-lg font-bold text-text-dark">
                  <span>Total estimate</span>
                  <span className="text-maroon">
                    PKR {totalPrice.toLocaleString()}
                  </span>
                </div>
                <button onClick={downloadSummary} className="mb-2 flex w-full items-center justify-center gap-2 rounded-full border-2 border-maroon py-2 font-semibold text-maroon">
                  <FaDownload /> Download Service Estimate
                </button>
                <button onClick={() => navigate("/cake-builder")} className="mb-2 w-full rounded-full bg-gradient-to-r from-maroon to-maroon-light py-2 font-semibold text-white">
                  Continue to Cake Builder
                </button>
                <button onClick={() => navigate("/events")} className="w-full py-2 text-sm font-semibold text-maroon">
                  Continue to Final Order Summary
                </button>
              </div>
            </motion.aside>
          </motion.div>}
      </AnimatePresence>

      {}
      <AnimatePresence>
        {showCompare && compareList.length >= 2 && <motion.div initial={{
        opacity: 0
      }} animate={{
        opacity: 1
      }} exit={{
        opacity: 0
      }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setShowCompare(false)}>
            <motion.div initial={{
          scale: 0.9
        }} animate={{
          scale: 1
        }} exit={{
          scale: 0.9
        }} className="bg-white rounded-3xl max-w-5xl w-full max-h-[80vh] overflow-y-auto p-6 border-4 border-gold" onClick={e => e.stopPropagation()}>
              <div className="flex justify-between items-center mb-6">
                <h2 className="font-berkshire text-2xl text-text-dark">
                  Compare Services
                </h2>
                <button onClick={() => setShowCompare(false)} className="text-text-soft hover:text-maroon">
                  <FaTimes className="w-6 h-6" />
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b-4 border-gold">
                      <th className="p-3 text-left">Feature</th>
                      {serviceCatalogue.filter(s => compareList.includes(s.id)).map(service => <th key={service.id} className="p-3 text-center">
                            {service.name}
                          </th>)}
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b">
                      <td className="p-3 font-semibold">Price</td>
                      {serviceCatalogue.filter(s => compareList.includes(s.id)).map(service => <td key={service.id} className="p-3 text-center">
                            PKR {service.price.toLocaleString()}
                          </td>)}
                    </tr>
                    <tr className="border-b">
                      <td className="p-3 font-semibold">Rating</td>
                      {serviceCatalogue.filter(s => compareList.includes(s.id)).map(service => <td key={service.id} className="p-3 text-center">
                            {service.rating} ⭐
                          </td>)}
                    </tr>
                    <tr className="border-b">
                      <td className="p-3 font-semibold">Location</td>
                      {serviceCatalogue.filter(s => compareList.includes(s.id)).map(service => <td key={service.id} className="p-3 text-center">
                            {service.location}
                          </td>)}
                    </tr>
                    <tr className="border-b">
                      <td className="p-3 font-semibold">Features</td>
                      {serviceCatalogue.filter(s => compareList.includes(s.id)).map(service => <td key={service.id} className="p-3 text-left">
                            <ul className="list-disc list-inside text-sm">
                              {service.features?.slice(0, 3).map((f, i) => <li key={i}>{f}</li>)}
                            </ul>
                          </td>)}
                    </tr>
                  </tbody>
                </table>
              </div>
              <div className="flex justify-end mt-6">
                <button onClick={() => setShowCompare(false)} className="px-6 py-2 bg-maroon text-white rounded-full">
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>}
      </AnimatePresence>

      {}
      <AnimatePresence>
        {showDetailModal && selectedService?.category === "dressup" && <motion.div initial={{
        opacity: 0
      }} animate={{
        opacity: 1
      }} exit={{
        opacity: 0
      }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm" onClick={() => setShowDetailModal(false)}>
            <motion.div initial={{
          opacity: 0,
          scale: 0.94,
          y: 24
        }} animate={{
          opacity: 1,
          scale: 1,
          y: 0
        }} exit={{
          opacity: 0,
          scale: 0.94,
          y: 24
        }} className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-t-[3.5rem] rounded-br-[3.5rem] border-4 border-gold bg-[#fffaf5] shadow-2xl" onClick={event => event.stopPropagation()}>
              <div className="grid md:grid-cols-2">
                <div className="relative min-h-[360px] overflow-hidden bg-maroon/10">
                  <img src={selectedService.image} alt={selectedService.name} className="h-full min-h-[360px] w-full object-cover" />
                  <div className="absolute bottom-4 left-4 right-4 flex gap-2">
                    {[0, 1, 2].map(index => <img key={index} src={`${selectedService.image}&gallery=${index}`} alt="Dress gallery preview" className="h-16 w-16 rounded-lg border-2 border-white object-cover" />)}
                  </div>
                  <button onClick={() => setShowDetailModal(false)} className="absolute right-4 top-4 rounded-full bg-black/55 p-2 text-white" aria-label="Close dress details">
                    <FaTimes />
                  </button>
                </div>
                <div className="p-6">
                  <p className="text-sm font-semibold text-maroon">
                    {dressConfig.fulfillment === "rent" ? "Rental" : "Purchase"} · {selectedService.occasion}
                  </p>
                  <h2 className="mt-1 font-berkshire text-3xl text-text-dark">
                    {selectedService.name}
                  </h2>
                  <p className="mt-2 text-sm text-text-soft">
                    {selectedService.fabric} · {selectedService.tradition} ·{" "}
                    {selectedService.gender}
                  </p>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <label className="text-sm font-semibold text-text-dark">
                      Available size
                      <select value={dressConfig.size} onChange={event => setDressConfig(current => ({
                    ...current,
                    size: event.target.value
                  }))} className="mt-1 w-full rounded-lg border border-maroon/25 bg-white p-2">
                        {selectedService.sizes.map(size => <option key={size}>{size}</option>)}
                      </select>
                    </label>
                    <label className="text-sm font-semibold text-text-dark">
                      Colour
                      <select value={dressConfig.color} onChange={event => setDressConfig(current => ({
                    ...current,
                    color: event.target.value
                  }))} className="mt-1 w-full rounded-lg border border-maroon/25 bg-white p-2">
                        {["Ivory", "Maroon", "Gold", "Blush", "Midnight"].map(color => <option key={color}>{color}</option>)}
                      </select>
                    </label>
                    <label className="text-sm font-semibold text-text-dark">
                      Quantity
                      <div className="mt-1 flex items-center gap-3 rounded-lg border border-maroon/25 bg-white p-1">
                        <button onClick={() => setDressConfig(current => ({
                      ...current,
                      quantity: Math.max(1, current.quantity - 1)
                    }))} className="h-8 w-8 rounded bg-maroon/10 text-maroon">
                          -
                        </button>
                        <span>{dressConfig.quantity}</span>
                        <button onClick={() => setDressConfig(current => ({
                      ...current,
                      quantity: current.quantity + 1
                    }))} className="h-8 w-8 rounded bg-maroon/10 text-maroon">
                          +
                        </button>
                      </div>
                    </label>
                    <div className="text-sm">
                      <p className="font-semibold text-text-dark">
                        Fabric & care
                      </p>
                      <p className="mt-1 text-text-soft">
                        Dry clean only. Store flat in its protective garment
                        cover.
                      </p>
                    </div>
                  </div>
                  {dressConfig.fulfillment === "rent" && <>
                      <div className="mt-5 grid gap-4 rounded-2xl border-2 border-gold/40 bg-gold/10 p-4 sm:grid-cols-2">
                        <label className="text-sm font-semibold text-text-dark">Rental duration
                          <select value={dressConfig.rentalDuration} onChange={event => setDressConfig(current => ({ ...current, rentalDuration: event.target.value }))} className="mt-1 w-full rounded-lg border border-maroon/25 bg-white p-2">
                            <option value="2-days">2 Days / 1 Night - Most Popular</option>
                            <option value="3-days">3 Days / 2 Nights</option>
                            <option value="5-days">5 Days</option>
                          </select>
                        </label>
                        <label className="text-sm font-semibold text-text-dark">Pickup method
                          <select value={dressConfig.pickupMethod} onChange={event => setDressConfig(current => ({ ...current, pickupMethod: event.target.value }))} className="mt-1 w-full rounded-lg border border-maroon/25 bg-white p-2">
                            <option>Home Delivery</option>
                            <option>Boutique Pickup</option>
                          </select>
                        </label>
                      </div>
                      <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-maroon/20 bg-white/70 p-3 text-sm text-text-dark">
                        <input type="checkbox" checked={dressConfig.rentalAgreementAccepted} onChange={event => setDressConfig(current => ({ ...current, rentalAgreementAccepted: event.target.checked }))} className="mt-1 accent-maroon" />
                        <span>I agree to return the outfit in good condition before the due date.</span>
                      </label>
                      <div className="mt-4 rounded-xl border border-maroon/15 bg-white/70 p-4 text-xs leading-5 text-text-soft">
                        <p className="font-semibold text-text-dark">Rental Policy</p>
                        <p>Return the outfit before the due date. Late returns may incur additional charges. Significant damage may require repair fees.</p>
                      </div>
                    </>}
                  <div className={`mt-5 rounded-2xl border-2 p-4 ${deliveryInfo.unavailable ? "border-red-300 bg-red-50" : "border-gold/50 bg-gold/10"}`}>
                    <p className="font-semibold text-text-dark">
                      Estimated Delivery
                    </p>
                    <p className="mt-1 text-sm text-text-soft">
                      Expected Arrival: {deliveryInfo.arrival}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-maroon">
                      Availability Status: {deliveryInfo.status}
                    </p>
                    <p className="mt-2 text-xs text-text-soft">
                      Urgent delivery: earliest 1 day after order confirmation.
                    </p>
                    {deliveryInfo.unavailable && <p className="mt-3 text-sm font-semibold text-red-700">
                        This dress cannot be delivered before your event date.
                        Please choose another dress or update your event date.
                      </p>}
                  </div>
                  <div className="mt-5 flex items-center justify-between gap-4">
                    <p className="font-berkshire text-2xl text-maroon">
                      {dressConfig.fulfillment === "rent" ? <><span className="block text-xs font-sans font-semibold text-text-soft">Dress rental: PKR {(getDressRentalDetails(selectedService).rentalPrice * dressConfig.quantity).toLocaleString()}</span><span className="block text-xs font-sans font-semibold text-text-soft">Refundable deposit: PKR {(getDressRentalDetails(selectedService).securityDeposit * dressConfig.quantity).toLocaleString()}</span>PKR {(getDressRentalDetails(selectedService).totalPayable * dressConfig.quantity).toLocaleString()}</> : <>PKR {(selectedService.price * dressConfig.quantity).toLocaleString()}</>}
                    </p>
                    <button disabled={deliveryInfo.unavailable} onClick={confirmDressSelection} className="rounded-full bg-gradient-to-r from-maroon to-maroon-light px-5 py-3 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">
                      {selectedServices.some(service => service.id === selectedService.id) ? "Update Selection" : "Select This Dress"}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>}
      </AnimatePresence>

      <AnimatePresence>
        {showDetailModal && ["jewellery", "footwear"].includes(selectedService?.category) && <motion.div initial={{
        opacity: 0
      }} animate={{
        opacity: 1
      }} exit={{
        opacity: 0
      }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm" onClick={() => setShowDetailModal(false)}>
              <motion.div initial={{
          opacity: 0,
          scale: 0.95
        }} animate={{
          opacity: 1,
          scale: 1
        }} exit={{
          opacity: 0,
          scale: 0.95
        }} onClick={event => event.stopPropagation()} className="max-h-[88vh] w-full max-w-4xl overflow-hidden rounded-t-[3.5rem] rounded-br-[3.5rem] border-4 border-gold bg-[#fffaf5] shadow-2xl">
                <header className="flex items-center justify-between border-b border-maroon/15 px-6 py-4">
                  <div className="relative">
                    <p className="text-sm font-semibold text-maroon">
                      Purchase only
                    </p>
                    <h2 className="font-berkshire text-2xl text-text-dark">
                      {selectedService.name}
                    </h2>
                  </div>
                  <button onClick={() => setShowDetailModal(false)} className="rounded-full p-2 text-maroon">
                    <FaTimes />
                  </button>
                </header>
                <div className="grid max-h-[calc(88vh-92px)] overflow-y-auto overscroll-contain p-5 pr-7 md:grid-cols-2 [scrollbar-width:thin]">
                  <div>
                    <img src={selectedService.image} alt={selectedService.name} className="h-64 w-full rounded-t-[2.5rem] rounded-br-[2.5rem] object-cover" />
                    <div className="mt-3 flex gap-2">
                      {[0, 1, 2].map(index => <img key={index} src={`${selectedService.image}&view=${index}`} alt="Product gallery" className="h-14 w-14 rounded-lg border-2 border-gold/50 object-cover" />)}
                    </div>
                    {selectedService.name.includes("Custom") && <div className="mt-5">
                        <p className="text-sm font-semibold text-text-dark">
                          Suggested Dress Colors
                        </p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {["#8B2A5C", "#C48A4A", "#B12035", "#F3E6D3", "#1F3A5F", "#4E7C59"].map(color => <button key={color} type="button" title={color} onClick={() => setJewelleryConfig(current => ({
                    ...current,
                    color
                  }))} className={`relative h-9 w-9 rounded-full border-2 transition ${jewelleryConfig.color.toUpperCase() === color ? "border-gold ring-2 ring-gold/40" : "border-maroon/20 hover:border-gold"}`} style={{
                    backgroundColor: color
                  }}>
                              {jewelleryConfig.color.toUpperCase() === color && <FaCheckCircle className="absolute inset-0 m-auto text-white drop-shadow" />}
                            </button>)}
                        </div>
                      </div>}
                  </div>
                  <div className="pt-5 md:pl-6 md:pt-0">
                    {selectedService.category === "jewellery" ? <>
                        <p className="text-sm text-text-soft">
                          {selectedService.occasion} ·{" "}
                          {selectedService.items.join(" · ")}
                        </p>
                        <label className="mt-4 block text-sm font-semibold">
                          Metal finish
                          <select value={jewelleryConfig.metal} onChange={event => setJewelleryConfig(current => ({
                    ...current,
                    metal: event.target.value
                  }))} className="mt-1 w-full rounded-lg border border-maroon/25 bg-white p-2">
                            {["Gold", "Rose Gold", "Silver", "Antique Gold"].map(value => <option key={value}>{value}</option>)}
                          </select>
                        </label>
                        <label className="mt-3 block text-sm font-semibold">
                          Gemstone style
                          <select value={jewelleryConfig.gemstone} onChange={event => setJewelleryConfig(current => ({
                    ...current,
                    gemstone: event.target.value
                  }))} className="mt-1 w-full rounded-lg border border-maroon/25 bg-white p-2">
                            {["Kundan", "Polki", "Pearl", "Crystal", "Colored Stones"].map(value => <option key={value}>{value}</option>)}
                          </select>
                        </label>
                        {selectedService.name.includes("Custom") && <>
                            <label className="mt-3 block text-sm font-semibold">
                              Dress colour code
                              <input type="text" value={jewelleryConfig.color} onChange={event => setJewelleryConfig(current => ({
                      ...current,
                      color: event.target.value
                    }))} className="mt-1 w-full rounded-lg border border-maroon/25 bg-white p-2" />
                            </label>
                            <input type="color" value={jewelleryConfig.color} onChange={event => setJewelleryConfig(current => ({
                    ...current,
                    color: event.target.value
                  }))} className="mt-2 h-10 w-full" />
                            <p className="mt-3 rounded-lg bg-gold/15 p-3 text-sm text-maroon">
                              Your jewellery has been matched to your dress
                              color.
                            </p>
                            <label className="mt-3 flex items-center gap-2 text-sm font-semibold text-text-dark">
                              <input type="checkbox" checked={jewelleryConfig.jhoomar} onChange={event => setJewelleryConfig(current => ({
                      ...current,
                      jhoomar: event.target.checked
                    }))} className="h-4 w-4 accent-maroon" />{" "}
                              Include optional Jhoomar
                            </label>
                            <div className="mt-3 rounded-lg border border-maroon/15 bg-white/70 p-3 text-xs text-text-soft">
                              <p className="flex justify-between">
                                <span>Set base</span>
                                <span>
                                  PKR {selectedService.price.toLocaleString()}
                                </span>
                              </p>
                              <p className="mt-1 flex justify-between">
                                <span>
                                  Custom finish, stones{" "}
                                  {jewelleryConfig.jhoomar ? "& Jhoomar" : ""}
                                </span>
                                <span>
                                  PKR{" "}
                                  {jewelleryCustomizationPrice().toLocaleString()}
                                </span>
                              </p>
                              <p className="mt-2 flex justify-between font-semibold text-maroon">
                                <span>Custom set total</span>
                                <span>
                                  PKR{" "}
                                  {(selectedService.price + jewelleryCustomizationPrice()).toLocaleString()}
                                </span>
                              </p>
                            </div>
                          </>}
                      </> : <>
                        <p className="text-sm text-text-soft">
                          {selectedService.gender} · {selectedService.occasion}{" "}
                          · {selectedService.material}
                        </p>
                        <label className="mt-4 block text-sm font-semibold">
                          Size
                          <select value={footwearConfig.size} onChange={event => setFootwearConfig(current => ({
                    ...current,
                    size: event.target.value
                  }))} className="mt-1 w-full rounded-lg border border-maroon/25 bg-white p-2">
                            <option value="">Choose a size</option>
                            {selectedService.sizes.map(size => <option key={size}>{size}</option>)}
                          </select>
                        </label>
                        <label className="mt-3 block text-sm font-semibold">
                          Colour
                          <select value={footwearConfig.color} onChange={event => setFootwearConfig(current => ({
                    ...current,
                    color: event.target.value
                  }))} className="mt-1 w-full rounded-lg border border-maroon/25 bg-white p-2">
                            {selectedService.colors.map(color => <option key={color}>{color}</option>)}
                          </select>
                        </label>
                        <p className="mt-3 text-sm text-text-soft">
                          Comfort: {selectedService.comfort} ·{" "}
                          {selectedService.gender === "Female" ? `Heel: ${selectedService.heel}` : `Fit: ${selectedService.heel}`}
                        </p>
                        <p className="mt-3 rounded-lg border border-gold/50 bg-gold/10 p-3 text-sm">
                          Estimated delivery: {deliveryInfo.arrival}
                          <br />
                          Availability: {deliveryInfo.status}
                        </p>
                        {deliveryInfo.unavailable && <p className="mt-3 text-sm font-semibold text-red-700">
                            This footwear cannot be delivered before your event
                            date. Please choose another option or update the
                            event date.
                          </p>}
                      </>}
                    <label className="mt-4 block text-sm font-semibold">
                      Quantity
                      <input type="number" min="1" value={selectedService.category === "jewellery" ? jewelleryConfig.quantity : footwearConfig.quantity} onChange={event => selectedService.category === "jewellery" ? setJewelleryConfig(current => ({
                  ...current,
                  quantity: Math.max(1, Number(event.target.value))
                })) : setFootwearConfig(current => ({
                  ...current,
                  quantity: Math.max(1, Number(event.target.value))
                }))} className="mt-1 w-full rounded-lg border border-maroon/25 bg-white p-2" />
                    </label>
                    <div className="mt-5 flex items-center justify-between">
                      <p className="font-berkshire text-2xl text-maroon">
                        PKR{" "}
                        {((selectedService.price + (selectedService.category === "jewellery" ? jewelleryCustomizationPrice() : 0)) * (selectedService.category === "jewellery" ? jewelleryConfig.quantity : footwearConfig.quantity)).toLocaleString()}
                      </p>
                      <button disabled={selectedService.category === "footwear" && deliveryInfo.unavailable} onClick={() => confirmAccessorySelection(selectedService.category)} className="rounded-full bg-maroon px-5 py-3 font-semibold text-white disabled:opacity-50">
                        {selectedServices.some(service => service.id === selectedService.id) ? "Update Selection" : selectedService.category === "jewellery" ? "Select This Set" : "Select This Pair"}
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>}
      </AnimatePresence>

      {}
      <AnimatePresence>
        {showDetailModal && selectedService && !["dressup", "jewellery", "footwear"].includes(selectedService.category) && !showFullDetail && <motion.div initial={{
        opacity: 0
      }} animate={{
        opacity: 1
      }} exit={{
        opacity: 0
      }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setShowDetailModal(false)}>
              <motion.div initial={{
          scale: 0.8,
          opacity: 0,
          y: 50
        }} animate={{
          scale: 1,
          opacity: 1,
          y: 0
        }} exit={{
          scale: 0.8,
          opacity: 0,
          y: 50
        }} transition={{
          type: "spring",
          stiffness: 400,
          damping: 30
        }} className="bg-white rounded-3xl max-w-4xl w-full max-h-[88vh] overflow-hidden border-4 border-gold" onClick={e => e.stopPropagation()}>
                <div className="grid md:grid-cols-2 gap-0">
                  <div className="relative h-64 md:h-auto">
                    <img src={selectedService.image} alt={selectedService.name} className="w-full h-full object-cover" />
                    <button onClick={() => setShowDetailModal(false)} className="absolute top-3 right-3 w-8 h-8 bg-black/50 rounded-full flex items-center justify-center text-white hover:bg-maroon">
                      <FaTimes className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="p-5 overflow-y-auto max-h-[70vh] scrollbar-hide">
                    <h2 className="font-berkshire text-2xl text-text-dark mb-2">
                      {selectedService.name}
                    </h2>
                    <p className="text-text-soft text-sm mb-3">
                      {selectedService.description}
                    </p>
                    <div className="flex items-center gap-2 mb-3">
                      {renderStars(selectedService.rating)}
                    </div>
                    <div className="mb-3">
                      <span className="font-semibold">Location:</span>{" "}
                      {selectedService.location}
                    </div>
                    <div className="mb-4">
                      <span className="font-semibold">Price:</span> PKR{" "}
                      {selectedService.price.toLocaleString()}
                    </div>
                    <div className="mb-4">
                      <h3 className="font-semibold mb-2">Features:</h3>
                      <div className="flex flex-wrap gap-2">
                        {selectedService.features?.map((f, i) => <span key={i} className="text-xs bg-maroon/10 text-maroon px-2 py-1 rounded-full">
                            {f}
                          </span>)}
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <button onClick={() => setShowFullDetail(true)} className="flex-1 bg-gradient-to-r from-maroon to-maroon-light text-white py-2 rounded-full font-semibold">
                        View Full Details
                      </button>
                      <button onClick={() => setShowDetailModal(false)} className="flex-1 border-2 border-maroon text-maroon py-2 rounded-full font-semibold">
                        Close
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>}
      </AnimatePresence>

      {}
      <AnimatePresence>
        {showDetailModal && selectedService && showFullDetail && <motion.div initial={{
        opacity: 0
      }} animate={{
        opacity: 1
      }} exit={{
        opacity: 0
      }} className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm" onClick={() => setShowDetailModal(false)}>
            <motion.div initial={{
          scale: 0.8,
          opacity: 0
        }} animate={{
          scale: 1,
          opacity: 1
        }} exit={{
          scale: 0.8,
          opacity: 0
        }} transition={{
          type: "spring",
          stiffness: 400,
          damping: 30
        }} className="bg-white rounded-3xl max-w-5xl w-full max-h-[88vh] overflow-hidden border-4 border-gold" onClick={e => e.stopPropagation()}>
              <div className="p-4 border-b border-maroon/10">
                <button onClick={() => setShowFullDetail(false)} className="flex items-center gap-2 text-maroon hover:text-gold transition-colors">
                  ← Back
                </button>
              </div>
              <div className="max-h-[calc(88vh-58px)] overflow-y-auto overscroll-contain p-5 pr-7 [scrollbar-width:thin]">
                <div className="flex flex-col md:flex-row gap-6">
                  <div className="md:w-1/2">
                    <img src={selectedService.image} alt={selectedService.name} className="w-full h-64 object-cover rounded-2xl" />
                  </div>
                  <div className="md:w-1/2">
                    <h2 className="font-berkshire text-2xl text-text-dark mb-2">
                      {selectedService.name}
                    </h2>
                    <div className="flex items-center gap-2 mb-3">
                      {renderStars(selectedService.rating)}
                    </div>
                    <p className="text-text-soft text-sm mb-4 leading-relaxed">
                      {selectedService.description}
                    </p>
                    <div className="mb-3">
                      <span className="font-semibold">Location:</span>{" "}
                      {selectedService.location}
                    </div>
                    <div className="mb-4">
                      <span className="font-semibold">Price:</span> PKR{" "}
                      {selectedService.price.toLocaleString()}
                    </div>
                    <div className="mb-4">
                      <h3 className="font-semibold mb-2">
                        Features & Services:
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {selectedService.features?.map((f, i) => <span key={i} className="text-xs bg-maroon/10 text-maroon px-2 py-1 rounded-full">
                            {f}
                          </span>)}
                      </div>
                    </div>
                    <div className="mt-6 pt-4 border-t border-maroon/10">
                      <h3 className="font-berkshire text-lg text-text-dark mb-3">
                        Client Reviews
                      </h3>
                      <div className="space-y-3">
                        <div className="bg-white/50 rounded-xl p-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-gold/20 rounded-full flex items-center justify-center">
                              <FaUser className="text-maroon text-sm" />
                            </div>
                            <div>
                              <p className="font-semibold text-text-dark text-sm">
                                Sarah Khan
                              </p>
                              <div className="flex items-center gap-1">
                                {renderStars(5)}
                              </div>
                            </div>
                          </div>
                          <p className="text-text-soft text-xs mt-2">
                            "Excellent service! Highly recommended."
                          </p>
                        </div>
                        <div className="bg-white/50 rounded-xl p-3">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 bg-gold/20 rounded-full flex items-center justify-center">
                              <FaUser className="text-maroon text-sm" />
                            </div>
                            <div>
                              <p className="font-semibold text-text-dark text-sm">
                                Ahmed Raza
                              </p>
                              <div className="flex items-center gap-1">
                                {renderStars(4)}
                              </div>
                            </div>
                          </div>
                          <p className="text-text-soft text-xs mt-2">
                            "Great quality and professional service."
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>}
      </AnimatePresence>
    </div>;
}
export default Services;
