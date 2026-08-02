import {
  callDeepSeekAI,
  callHuggingFaceSTT,
  callFluxImageGeneration,
  callImageAnalysis,
  callImageToImage,
  speakPlannerText,
} from "../apis";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  FaMagic,
  FaArrowLeft,
  FaArrowRight,
  FaTrash,
  FaCheckCircle,
  FaUtensils,
  FaStar,
  FaBuilding,
  FaRupeeSign,
  FaPaintBrush,
  FaTimes,
  FaGift,
  FaSave,
  FaThumbsUp,
  FaHome,
  FaTree,
  FaDoorOpen,
  FaUtensilSpoon,
  FaSun,
  FaUser,
  FaPen,
  FaRocket,
  FaLock,
  FaUnlock,
  FaCheck,
  FaGem,
  FaCrown,
  FaEye,
  FaPlus,
  FaMinus,
  FaHeart,
  FaInfoCircle,
  FaCalendar,
  FaClock,
  FaMapMarkerAlt,
  FaMicrophone,
  FaImage,
  FaUpload,
  FaRobot,
  FaBrain,
  FaPalette,
  FaCamera,
  FaVenus,
  FaRing,
  FaBirthdayCake,
  FaBriefcase,
  FaUsers,
  FaChurch,
  FaMosque,
  FaMusic,
} from "react-icons/fa";
import toast from "react-hot-toast";
import client from "../api/client";
import { listPlannerSuggestions } from "../api/catalogApi";
import { getSiteContent } from "../api/contentApi";
const emptyPlannerDatabase = () => ({
  venues: {},
  decor: [],
  catering: [],
  packages: {},
  homeDecor: {},
});
const plannerIconNames = {
  FaTree,
  FaHome,
  FaDoorOpen,
  FaUtensilSpoon,
  FaSun,
};
const buildPlannerDatabase = suggestions => {
  const database = emptyPlannerDatabase();
  (Array.isArray(suggestions) ? suggestions : []).forEach(item => {
    if (item.kind === "venue") {
      const city = item.city || "General";
      database.venues[city] = database.venues[city] || [];
      database.venues[city].push({
        ...item,
        id: item._id || item.id,
        address: item.address || `${item.city || ""}${item.country ? `, ${item.country}` : ""}`,
        images: item.image ? [item.image] : [],
      });
    } else if (item.kind === "catering") {
      database.catering.push({
        ...item,
        id: item._id || item.id,
        images: item.image ? [item.image] : [],
        items: item.items || item.menu || [],
        totalPrice: item.price,
      });
    } else if (item.kind === "decor") {
      database.decor.push({
        ...item,
        id: item._id || item.id,
        colors: item.colors || [],
      });
    } else if (item.kind === "package") {
      const key = item.packageGroup || "general";
      database.packages[key] = database.packages[key] || [];
      database.packages[key].push({
        ...item,
        id: item._id || item.id,
        includes: item.features || [],
      });
    } else if (item.kind === "homeDecor") {
      const key = item.metadata?.key || item.slug || item._id;
      database.homeDecor[key] = {
        ...item,
        id: item._id || item.id,
        icon: plannerIconNames[item.metadata?.icon] || FaHome,
        packages: item.packages || [],
      };
    }
  });
  return database;
};
const analyzeEventWithDeepSeek = async (text, city) => {
  const prompt = `
    Analyze this event description and extract details:
    "${text}"
    City: ${city}
    
    Return ONLY JSON:
    {
      "eventType": "wedding|birthday|engagement|corporate|bridal-shower|general",
      "religion": "muslim|christian|none",
      "guestCount": number or null,
      "city": "city name or null",
      "budget": number or null,
      "theme": "theme description or null",
      "isHomeEvent": boolean,
      "estimatedBudgetRange": "low|medium|high|luxury",
      "venueType": "hotel|banquet|home|outdoor",
      "decorStyle": "royal|modern|traditional|minimal|floral",
      "cateringType": "buffet|bbq|desi|continental"
    }
  `;
  const response = await callDeepSeekAI(prompt);
  if (response && response.result) {
    try {
      return JSON.parse(response.result);
    } catch {
      return null;
    }
  }
  return null;
};
const parseSuggestions = (result, fallback) => {
  try {
    const source = String(result || "")
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "");
    let parsed = JSON.parse(source);
    if (typeof parsed === "string") parsed = JSON.parse(parsed);
    const suggestions = Array.isArray(parsed) ? parsed : parsed?.suggestions;
    return Array.isArray(suggestions) && suggestions.length
      ? suggestions
      : fallback;
  } catch {
    return fallback;
  }
};
const currencyNumber = (value) => {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  const parsed = Number(String(value ?? "").replace(/[^0-9.]/g, ""));
  return Number.isFinite(parsed) ? parsed : 0;
};
const normaliseCateringPrices = (suggestions, eventData = {}) => {
  const guests = Math.max(1, currencyNumber(eventData.guestCount));
  const budgetCap = Math.max(1000, currencyNumber(eventData.budget) || 150000);
  return (Array.isArray(suggestions) ? suggestions : []).map((item, index) => {
    const suppliedPerPlate = currencyNumber(item.pricePerPlate || item.price);
    const suppliedTotal = currencyNumber(item.totalPrice);
    const estimatedTotal = Math.round(
      budgetCap * Math.min(0.96, 0.72 + index * 0.1),
    );
    const suppliedEstimate = suppliedPerPlate > 0
      ? suppliedPerPlate * guests
      : suppliedTotal;
    const realisticFloor = Math.min(budgetCap * 0.35, guests * 450);
    const totalPrice = Math.min(
      suppliedEstimate >= realisticFloor ? suppliedEstimate : estimatedTotal,
      budgetCap,
    );
    return {
      ...item,
      pricePerPlate: Math.max(1, Math.round(totalPrice / guests)),
      totalPrice: Math.max(1, totalPrice),
    };
  });
};
const normaliseVenuePrices = (suggestions, eventData = {}) => {
  const budgetCap = Math.max(5000, currencyNumber(eventData.budget) || 250000);
  const guests = Math.max(1, currencyNumber(eventData.guestCount));
  return (Array.isArray(suggestions) ? suggestions : []).map((venue, index) => {
    const suppliedPrice = currencyNumber(venue.price);
    const estimatedPrice = Math.round(
      budgetCap * Math.min(0.96, 0.72 + index * 0.1),
    );
    return {
      ...venue,
      id: venue.id || `ai-venue-${index + 1}`,
      price: Math.min(
        suppliedPrice >= budgetCap * 0.25 ? suppliedPrice : estimatedPrice,
        budgetCap,
      ),
      capacity: Math.max(guests, currencyNumber(venue.capacity) || guests),
    };
  });
};
const getVenuesWithAI = async (city, eventData) => {
  const prompt = `
    Generate 3 realistic venue recommendations for:
    Event: ${eventData.eventType}
    Guests: ${Math.max(1, currencyNumber(eventData.guestCount))}
    Maximum venue budget: ${eventData.budget || 500000}
    Theme: ${eventData.theme || "any"}
    City: ${city}
    Every price must be a realistic positive number at or below the maximum venue budget. Capacity must be at least the exact guest count above. Do not mention that the user should increase their budget.
    Return ONLY a JSON object with a "suggestions" array containing these fields:
    { 
      "id": venue id,
      "name": "venue name", 
      "address": "address", 
      "price": number, 
      "capacity": number, 
      "rating": number,
      "features": ["feature1", "feature2"],
      "score": number,
      "reason": "why this venue is recommended"
    }
  `;
  const response = await callDeepSeekAI(prompt);
  if (response && response.result) {
    return normaliseVenuePrices(
      parseSuggestions(response.result, []),
      eventData,
    );
  }
  return [];
};
const getDecorWithAI = async (eventData, decorOptions = []) => {
  const dbDecor = decorOptions;
  const prompt = `
    From these decor options: ${JSON.stringify(
      dbDecor.map((d) => ({
        id: d.id,
        name: d.name,
        price: d.price,
        category: d.category,
        colors: d.colors,
        description: d.description,
      })),
    )}
    
    Recommend 3-4 decor themes for:
    Event: ${eventData.eventType}
    Style: ${eventData.decorStyle || "elegant"}
    Budget: ${eventData.budget || 500000}
    Theme: ${eventData.theme || "any"}
    
    Return ONLY a JSON object with a "suggestions" array containing these fields:
    { 
      "id": decor id,
      "name": "decor name", 
      "price": number, 
      "colors": ["color1", "color2"],
      "description": "description",
      "imagePrompt": "detailed prompt for image generation",
      "score": number,
      "reason": "why this decor is recommended"
    }
  `;
  const response = await callDeepSeekAI(prompt);
  if (response && response.result) {
    try {
      return parseSuggestions(response.result, dbDecor.slice(0, 4));
    } catch {
      return dbDecor.slice(0, 4);
    }
  }
  return dbDecor.slice(0, 4);
};
const getCateringWithAI = async (eventData) => {
  const prompt = `
    Generate 3 realistic catering package recommendations for:
    Event: ${eventData.eventType}
    Guests: ${Math.max(1, currencyNumber(eventData.guestCount))}
    Budget: ${eventData.budget || 500000}
    Type: ${eventData.cateringType || "buffet"}
    Maximum total catering budget: ${eventData.budget || 500000}. Every suggested totalPrice MUST be at or below this amount.
    
    Return ONLY a JSON object with a "suggestions" array containing these fields:
    { 
      "id": catering id,
      "name": "package name", 
      "cuisine": "cuisine type", 
      "pricePerPlate": number,
      "items": ["item1", "item2"],
      "totalPrice": number (pricePerPlate * guests),
      "description": "brief description",
      "score": number,
      "reason": "why this is recommended"
    }
  `;
  const response = await callDeepSeekAI(prompt);
  if (response && response.result) {
    return normaliseCateringPrices(
      parseSuggestions(response.result, []),
      eventData,
    );
  }
  return [];
};
const generateDecorImageWithFLUX = async (prompt) => {
  const enhancedPrompt = `${prompt}, Pakistani wedding decor, professional event decoration, elegant, luxury, high quality photography, 4k`;
  const response = await callFluxImageGeneration(enhancedPrompt);
  return imageSourceFrom(response) || null;
};
const analyzeImageWithVision = async (imageFile) => {
  const response = await callImageAnalysis(imageFile);
  if (response && response.result) {
    return response.result;
  }
  return null;
};
const voiceToTextWithWhisper = async (audioBlob) => {
  const response = await callHuggingFaceSTT(audioBlob);
  if (response && response.text) {
    return response.text;
  }
  return null;
};
const plannerStorageKey = (prefix) => {
  try {
    const account = JSON.parse(
      localStorage.getItem("wishgenie_user") || "null",
    );
    const userKey = account?.id || account?._id || account?.email || "guest";
    return `${prefix}_${userKey}`;
  } catch {
    return `${prefix}_guest`;
  }
};
const plannerImageMemory = () => {
  if (typeof window === "undefined") return {};
  window.__wishgeniePlannerImages = window.__wishgeniePlannerImages || {};
  return window.__wishgeniePlannerImages;
};
const isGeneratedImageDataUrl = (value) =>
  typeof value === "string" && value.startsWith("data:image/");
const imageSourceFrom = (value) =>
  typeof value === "string"
    ? value
    : value?.data?.data?.image || value?.data?.data?.url || value?.data?.data?.imageUrl || value?.data?.image || value?.data?.url || value?.data?.imageUrl || value?.image || value?.url || value?.imageUrl || "";
const plannerImageKey = (name) => `${plannerStorageKey("wishgenie_active_planner_image")}_${name}`;
const storePlannerImage = (name, image) => {
  if (!isGeneratedImageDataUrl(image)) return {
    image,
  };
  const key = plannerImageKey(name);
  plannerImageMemory()[key] = image;
  try {
    sessionStorage.setItem(key, image);
  } catch {
    // Large AI images can exceed browser storage quota. Memory keeps them stable during this app session.
  }
  return image.length < 350000 ? {
    image,
    imageKey: key,
  } : {
    imageKey: key,
  };
};
const restorePlannerImage = (item, name) => {
  if (!item || item.image) return item;
  const key = item.imageKey || plannerImageKey(name);
  const image = plannerImageMemory()[key] || (() => {
    try {
      return sessionStorage.getItem(key);
    } catch {
      return "";
    }
  })();
  return image ? {
    ...item,
    image,
    imageKey: key,
  } : item;
};
const preparePlannerPlanForStorage = (plan) => ({
  ...plan,
  decorData: plan.decorData ? {
    ...plan.decorData,
    ...storePlannerImage("decor", plan.decorData.image),
  } : null,
  selectedServices: Array.isArray(plan.selectedServices) ? plan.selectedServices.map((service, index) => isGeneratedImageDataUrl(service?.image) ? {
    ...service,
    ...storePlannerImage(`service_${index}`, service.image),
  } : service) : [],
});
const savePlannerSnapshot = (key, plan) => {
  const prepared = preparePlannerPlanForStorage(plan);
  try {
    sessionStorage.setItem(key, JSON.stringify(prepared));
  } catch {
    const lighter = {
      ...prepared,
      venueSuggestions: [],
      cateringSuggestions: [],
      decorData: prepared.decorData ? {
        ...prepared.decorData,
        image: isGeneratedImageDataUrl(prepared.decorData?.image) ? undefined : prepared.decorData.image,
      } : null,
      selectedServices: prepared.selectedServices.map((service) => ({
        ...service,
        image: isGeneratedImageDataUrl(service?.image) ? undefined : service.image,
      })),
    };
    try {
      sessionStorage.setItem(key, JSON.stringify(lighter));
    } catch {
      // Keep React state as the source of truth if the browser refuses storage.
    }
  }
};
const guidedBudgetSteps = new Set([
  "venue-choice",
  "venue",
  "decor",
  "catering-question",
  "catering",
  "summary",
]);
const PlannerSuggestionSkeleton = ({ index = 0, withImage = false }) => (
  <motion.div
    initial={{ opacity: 0, y: 12, scale: 0.98 }}
    animate={{ opacity: 1, y: 0, scale: 1 }}
    exit={{ opacity: 0, y: -8, scale: 0.98 }}
    transition={{ delay: index * 0.08, duration: 0.35 }}
    className="overflow-hidden rounded-xl border-2 border-gold/30 bg-white/60 p-4 shadow-[0_10px_24px_rgba(139,42,92,.08)]"
  >
    <div className={withImage ? "flex gap-4" : "space-y-3"}>
      {withImage && (
        <div className="h-20 w-20 shrink-0 animate-pulse rounded-lg bg-gradient-to-br from-maroon/10 via-white/70 to-gold/20" />
      )}
      <div className="min-w-0 flex-1 space-y-3">
        <div className="h-4 w-2/3 animate-pulse rounded-full bg-maroon/15" />
        <div className="h-3 w-full animate-pulse rounded-full bg-gold/20" />
        <div className="h-3 w-4/5 animate-pulse rounded-full bg-maroon/10" />
        <div className="flex items-center justify-between pt-1">
          <div className="h-3 w-24 animate-pulse rounded-full bg-gold/25" />
          <div className="h-7 w-20 animate-pulse rounded-full bg-maroon/15" />
        </div>
      </div>
    </div>
  </motion.div>
);
const PlannerImageSkeleton = ({ label = "Creating your image..." }) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    className="grid aspect-[4/3] min-h-[240px] w-full place-items-center overflow-hidden rounded-lg bg-gradient-to-br from-maroon/10 via-white/60 to-gold/20"
  >
    <div className="text-center">
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 1.1, repeat: Infinity, ease: "linear" }}
        className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-full border-2 border-gold text-maroon"
      >
        <FaMagic />
      </motion.div>
      <div className="mx-auto mb-3 h-2 w-32 animate-pulse rounded-full bg-gold/30" />
      <p className="text-sm font-semibold text-maroon">{label}</p>
    </div>
  </motion.div>
);
function PlanEvent() {
  const navigate = useNavigate();
  const getSavedLocation = () => {
    try {
      const saved = localStorage.getItem("wishgenie_location");
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      return null;
    }
    return null;
  };
  const userLocation = getSavedLocation();
  const userCity = userLocation?.city || "Karachi";
  const userCountry = userLocation?.country || "Pakistan";
  const [description, setDescription] = useState("");
  const [aiResponse, setAiResponse] = useState("");
  const [budget, setBudget] = useState(500000);
  const [selectedServices, setSelectedServices] = useState([]);
  const [guestCount, setGuestCount] = useState(200);
  const [showDemoPrompts, setShowDemoPrompts] = useState(true);
  const [demoPrompts, setDemoPrompts] = useState([]);
  const [detectedEvent, setDetectedEvent] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [typingAI, setTypingAI] = useState("");
  const [aiTypingComplete, setAiTypingComplete] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isHomeEvent, setIsHomeEvent] = useState(false);
  const [selectedHomeAreas, setSelectedHomeAreas] = useState([]);
  const [isDiscarded, setIsDiscarded] = useState(false);
  const [homeGuestCount, setHomeGuestCount] = useState(50);
  const [homeGuestCountInput, setHomeGuestCountInput] = useState("50");
  const [homeDecorationType, setHomeDecorationType] = useState("");
  const [homeMenuType, setHomeMenuType] = useState("");
  const [homeAreaSelected, setHomeAreaSelected] = useState(false);
  const [homeSuggestions, setHomeSuggestions] = useState("");
  const [homeSuggestionTyping, setHomeSuggestionTyping] = useState("");
  const [homeTypingComplete, setHomeTypingComplete] = useState(false);
  const [savedPlans, setSavedPlans] = useState([]);
  const [planSaved, setPlanSaved] = useState(false);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customDecor, setCustomDecor] = useState("");
  const [customMenu, setCustomMenu] = useState("");
  const [useAISuggestions, setUseAISuggestions] = useState(true);
  const [aiDecor, setAiDecor] = useState("");
  const [aiMenu, setAiMenu] = useState("");
  const [customConfirmed, setCustomConfirmed] = useState(false);
  const [selectedAIOption, setSelectedAIOption] = useState(null);
  const [isListening, setIsListening] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const [isVoiceProcessing, setIsVoiceProcessing] = useState(false);
  const mediaRecorderRef = useRef(null);
  const audioChunksRef = useRef([]);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [generatedImage, setGeneratedImage] = useState(null);
  const [imageGenerationPrompt, setImageGenerationPrompt] = useState("");
  const [showImageGenerator, setShowImageGenerator] = useState(false);
  const [showImageUploader, setShowImageUploader] = useState(false);
  const [uploadedImage, setUploadedImage] = useState(null);
  const [imageAnalysisResult, setImageAnalysisResult] = useState(null);
  const [isAnalyzingImage, setIsAnalyzingImage] = useState(false);
  const [aiVenueSuggestions, setAiVenueSuggestions] = useState([]);
  const [isLoadingVenues, setIsLoadingVenues] = useState(false);
  const [aiDecorSuggestions, setAiDecorSuggestions] = useState([]);
  const [isLoadingDecor, setIsLoadingDecor] = useState(false);
  const [aiCateringSuggestions, setAiCateringSuggestions] = useState([]);
  const [isLoadingCatering, setIsLoadingCatering] = useState(false);
  const [showDiscountedPacks, setShowDiscountedPacks] = useState(false);
  const [selectedDiscountedPack, setSelectedDiscountedPack] = useState(null);
  const [showPackModal, setShowPackModal] = useState(false);
  const [packGuestCount, setPackGuestCount] = useState(50);
  const [packGuestInput, setPackGuestInput] = useState("50");
  const [packGuestError, setPackGuestError] = useState("");
  const [giftIconClicked, setGiftIconClicked] = useState(false);
  const [celebrationMenuToggle, setCelebrationMenuToggle] = useState(false);
  const [celebrationGuestCount, setCelebrationGuestCount] = useState(50);
  const [celebrationGuestInput, setCelebrationGuestInput] = useState("50");
  const [celebrationLoading, setCelebrationLoading] = useState(false);
  const [celebrationPackagesRevealed, setCelebrationPackagesRevealed] =
    useState(false);
  const [homeGiftIconClicked, setHomeGiftIconClicked] = useState(false);
  const [aiEventData, setAiEventData] = useState(null);
  const [isAnalyzingEvent, setIsAnalyzingEvent] = useState(false);
  const [magicStep, setMagicStep] = useState(0);
  const [isMagicActive, setIsMagicActive] = useState(false);
  const [showGenieBubble, setShowGenieBubble] = useState(false);
  const [genieMessage, setGenieMessage] = useState("");
  const [counterValue, setCounterValue] = useState(0);
  const [showLines, setShowLines] = useState(false);
  const [magicComplete, setMagicComplete] = useState(false);
  const [showCreateButton, setShowCreateButton] = useState(false);
  const [sparkleTrail, setSparkleTrail] = useState(false);
  const [budgetAutoSlide, setBudgetAutoSlide] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);
  const [isUserMode, setIsUserMode] = useState(false);
  const [toastShown, setToastShown] = useState(false);
  const [demoToastShown, setDemoToastShown] = useState(false);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [showPageDialog, setShowPageDialog] = useState(false);
  const [pendingPath, setPendingPath] = useState(null);
  const [planComplete, setPlanComplete] = useState(false);
  const [isPlannedClicked, setIsPlannedClicked] = useState(false);
  const [planningMode, setPlanningMode] = useState(null);
  const [currentStep, setCurrentStep] = useState("mode-select");
  const [venueOption, setVenueOption] = useState(null);
  const [venueData, setVenueData] = useState(null);
  const [guidedSelectedVenue, setGuidedSelectedVenue] = useState(null);
  const [decorData, setDecorData] = useState(null);
  const [cateringData, setCateringData] = useState(null);
  const [showGenieTransition, setShowGenieTransition] = useState(false);
  const [isVenueSelected, setIsVenueSelected] = useState(false);
  const [isDecorSelected, setIsDecorSelected] = useState(false);
  const [isCateringSelected, setIsCateringSelected] = useState(false);
  const [venueInputText, setVenueInputText] = useState("");
  const [cateringInputText, setCateringInputText] = useState("");
  const [cateringOption, setCateringOption] = useState(null);
  const [plannerSuggestions, setPlannerSuggestions] = useState([]);
  const plannerDatabase = useMemo(() => buildPlannerDatabase(plannerSuggestions), [plannerSuggestions]);
  const [showDecorActions, setShowDecorActions] = useState(false);
  useEffect(() => {
    let active = true;
    getSiteContent("planner").then(response => {
      if (active) setDemoPrompts(response.data?.data?.demoPrompts || []);
    }).catch(() => {
      if (active) setDemoPrompts([]);
    });
    listPlannerSuggestions({
      limit: 500,
    })
      .then((response) => {
        if (active) setPlannerSuggestions(response.data || []);
      })
      .catch(() => {
        if (active) setPlannerSuggestions([]);
      });
    return () => {
      active = false;
    };
  }, []);
  const [guidedStep, setGuidedStep] = useState("religion");
  const [guidedReligion, setGuidedReligion] = useState(null);
  const [guidedMode, setGuidedMode] = useState(null);
  const [guidedEvent, setGuidedEvent] = useState(null);
  const [guidedAreas, setGuidedAreas] = useState([]);
  const [guidedVenueChoice, setGuidedVenueChoice] = useState(null);
  const [guidedVenuePrompt, setGuidedVenuePrompt] = useState("");
  const [guidedVenueAddress, setGuidedVenueAddress] = useState("");
  const [guidedVenueDetails, setGuidedVenueDetails] = useState({
    name: "",
    address: "",
    city: userCity,
    landmark: "",
  });
  const [showVenueChoice, setShowVenueChoice] = useState(true);
  const [guidedVenueSuggestions, setGuidedVenueSuggestions] = useState([]);
  const [guidedDecorPrompt, setGuidedDecorPrompt] = useState("");
  const [guidedDecorReference, setGuidedDecorReference] = useState(null);
  const [guidedDecorFile, setGuidedDecorFile] = useState(null);
  const [guidedDecorImageError, setGuidedDecorImageError] = useState(false);
  const [guidedGallerySource, setGuidedGallerySource] = useState(null);
  const [guidedCateringPrompt, setGuidedCateringPrompt] = useState("");
  const [guidedCateringSuggestions, setGuidedCateringSuggestions] = useState(
    [],
  );
  const [guidedTransitionText, setGuidedTransitionText] = useState("");
  const [guidedTransition, setGuidedTransition] = useState(false);
  const [guidedError, setGuidedError] = useState("");
  const [guidedHydrated, setGuidedHydrated] = useState(false);
  const [overallBudget, setOverallBudget] = useState(500000);
  const [guidedGuestCountInput, setGuidedGuestCountInput] = useState("200");
  const [venueBudget, setVenueBudget] = useState(250000);
  const [decorBudget, setDecorBudget] = useState(100000);
  const [cateringBudget, setCateringBudget] = useState(150000);
  const guidedBudget = overallBudget;
  const setGuidedBudget = setOverallBudget;
  const [guidedBudgetConfirmed, setGuidedBudgetConfirmed] = useState(false);
  const [imageLightbox, setImageLightbox] = useState(null);
  const [venueSuggestionOffset, setVenueSuggestionOffset] = useState(0);
  const [cateringSuggestionOffset, setCateringSuggestionOffset] = useState(0);
  const guidedFileInputRef = useRef(null);
  const inputRef = useRef(null);
  const generateBtnRef = useRef(null);
  const logoRef = useRef(null);
  const fileInputRef = useRef(null);
  const venueInputRef = useRef(null);
  const cateringInputRef = useRef(null);
  const guidedTransitionRunRef = useRef(0);
  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(
        plannerStorageKey("wishgenie_active_planner"),
      );
      if (saved) {
        const plan = JSON.parse(saved);
        setGuidedStep(plan.step || "religion");
        setGuidedReligion(plan.religion || null);
        setGuidedMode(plan.mode || null);
        setGuidedEvent(plan.event || null);
        if (Array.isArray(plan.selectedServices)) {
          setSelectedServices(plan.selectedServices.map((service, index) => restorePlannerImage(service, `service_${index}`)));
        }
        setGuidedAreas(plan.areas || []);
        setGuidedVenueChoice(plan.venueChoice || null);
        setGuidedVenuePrompt(plan.venuePrompt || "");
        setGuidedVenueAddress(plan.venueAddress || "");
        setGuidedVenueDetails(
          plan.venueDetails || {
            name: "",
            address: plan.venueAddress || "",
            city: userCity,
            landmark: "",
          },
        );
        setShowVenueChoice(plan.showVenueChoice ?? !plan.venueChoice);
        setGuidedVenueSuggestions(plan.venueSuggestions || []);
        setGuidedDecorPrompt(plan.decorPrompt || "");
        setGuidedGallerySource(plan.gallerySource || null);
        setGuidedCateringPrompt(plan.cateringPrompt || "");
        setGuidedCateringSuggestions(plan.cateringSuggestions || []);
        setGuidedBudgetConfirmed(
          Boolean(plan.budgetConfirmed) || guidedBudgetSteps.has(plan.step),
        );
        setVenueData(plan.venueData || null);
        setGuidedSelectedVenue(
          plan.guidedSelectedVenue || plan.venueData || null,
        );
        setDecorData(restorePlannerImage(plan.decorData, "decor") || null);
        setCateringData(plan.cateringData || null);
        const savedGuestCount = Number.parseInt(plan.guestCount, 10);
        if (savedGuestCount > 0) {
          setGuestCount(savedGuestCount);
          setGuidedGuestCountInput(String(savedGuestCount));
        }
        if (Number.isFinite(plan.budget)) setGuidedBudget(plan.budget);
        setVenueBudget(
          Number.isFinite(plan.venueBudget)
            ? plan.venueBudget
            : Math.round((plan.budget || 500000) * 0.5),
        );
        setDecorBudget(
          Number.isFinite(plan.decorBudget)
            ? plan.decorBudget
            : Math.round((plan.budget || 500000) * 0.2),
        );
        setCateringBudget(
          Number.isFinite(plan.cateringBudget)
            ? plan.cateringBudget
            : Math.round((plan.budget || 500000) * 0.3),
        );
      }
    } catch {
      sessionStorage.removeItem(plannerStorageKey("wishgenie_active_planner"));
    } finally {
      setGuidedHydrated(true);
    }
  }, []);
  useEffect(() => {
    if (!guidedHydrated) return;
    const plan = {
      source: "planner",
      step: guidedStep,
      religion: guidedReligion,
      mode: guidedMode,
      event: guidedEvent,
      areas: guidedAreas,
      venueChoice: guidedVenueChoice,
      venuePrompt: guidedVenuePrompt,
      venueAddress: guidedVenueAddress,
      venueDetails: guidedVenueDetails,
      showVenueChoice,
      venueSuggestions: guidedVenueSuggestions,
      decorPrompt: guidedDecorPrompt,
      gallerySource: guidedGallerySource,
      cateringPrompt: guidedCateringPrompt,
      cateringSuggestions: guidedCateringSuggestions,
      venueData,
      guidedSelectedVenue,
      decorData,
      cateringData,
      selectedServices,
      guestCount: Number.parseInt(guidedGuestCountInput, 10) || guestCount,
      budget: guidedBudget,
      venueBudget,
      decorBudget,
      cateringBudget,
      budgetConfirmed: guidedBudgetConfirmed,
    };
    savePlannerSnapshot(plannerStorageKey("wishgenie_active_planner"), plan);
  }, [
    guidedHydrated,
    guidedStep,
    guidedReligion,
    guidedMode,
    guidedEvent,
    guidedAreas,
    guidedVenueChoice,
    guidedVenuePrompt,
    guidedVenueAddress,
    guidedVenueDetails,
    showVenueChoice,
    guidedVenueSuggestions,
    guidedDecorPrompt,
    guidedGallerySource,
    guidedCateringPrompt,
    guidedCateringSuggestions,
    venueData,
    guidedSelectedVenue,
    decorData,
    cateringData,
    selectedServices,
    guidedGuestCountInput,
    guestCount,
    guidedBudget,
    venueBudget,
    decorBudget,
    cateringBudget,
    guidedBudgetConfirmed,
  ]);
  useEffect(() => {
    if (
      (guidedBudgetConfirmed || guidedStep === "budget") &&
      budget !== guidedBudget
    )
      setBudget(guidedBudget);
  }, [budget, guidedBudget, guidedBudgetConfirmed, guidedStep]);
  const sparkles = useMemo(() => {
    return Array.from({
      length: 25,
    }).map((_, i) => ({
      id: i,
      x: (i * 7 + 3) % 100,
      y: (i * 13 + 7) % 100,
      delay: (i * 0.04) % 1,
    }));
  }, []);
  const confettiColors = [
    "#D4AF37",
    "#8B2A5C",
    "#FF6B6B",
    "#4ECDC4",
    "#FFE66D",
    "#A8E6CF",
    "#FF8A5C",
    "#6C5CE7",
  ];
  const confettiPieces = useMemo(() => {
    return Array.from({
      length: 80,
    }).map((_, i) => ({
      id: i,
      color: confettiColors[i % confettiColors.length],
      left: (i * 7 + 3) % 100,
      size: 6 + (i % 8),
      rotation: (i * 13) % 360,
      delay: (i * 0.006) % 0.5,
      duration: 2 + (i % 2),
      xOffset: ((i * 17) % 200) - 100,
      rotateDirection: i % 2 === 0 ? 1 : -1,
    }));
  }, []);
  const getDiscountedPacks = (eventType) => {
    const typeMap = {
      birthday: "birthday",
      engagement: "engagement",
      "bridal-shower": "bridal-shower",
      "baby-shower": "bridal-shower",
      "muslim-wedding": "wedding",
      "christian-wedding": "wedding",
      wedding: "wedding",
      corporate: "corporate",
      general: "general",
      "home-event": "general",
    };
    const key = typeMap[eventType] || "general";
    return plannerDatabase.packages[key] || plannerDatabase.packages["general"] || [];
  };
  const getCelebrationPackages = (eventType) => {
    const typeMap = {
      birthday: "birthday",
      engagement: "engagement",
      "bridal-shower": "bridal-shower",
      "baby-shower": "bridal-shower",
      "muslim-wedding": "wedding",
      "christian-wedding": "wedding",
      wedding: "wedding",
      corporate: "corporate",
      general: "general",
      "home-event": "general",
    };
    const key = typeMap[eventType] || "general";
    return plannerDatabase.packages[key] || plannerDatabase.packages["general"] || [];
  };
  const getCelebrationPackagePrice = (pkg, withMenu, guestCount) => {
    const basePrice = pkg.price || 50000;
    const maxGuests = pkg.maxGuests || 100;
    const perGuestPrice = basePrice / maxGuests;
    const adjustedPrice = Math.round(
      perGuestPrice * Math.min(guestCount, maxGuests),
    );
    return Math.min(Math.max(adjustedPrice, 30000), basePrice);
  };
  const getHomeDecorPriceByArea = (areaKey) => {
    return plannerDatabase.homeDecor[areaKey]?.price || 10000;
  };
  const getPackageByGuestCount = (packages, guestCount) => {
    if (!packages || packages.length === 0) return null;
    if (guestCount <= 50) return packages[0];
    if (guestCount <= 100) return packages[1] || packages[0];
    if (guestCount <= 200) return packages[2] || packages[0];
    return packages[packages.length - 1] || packages[0];
  };
  const getHomeDecorPriceByGuestCount = (guestCount) => {
    if (guestCount <= 50) return 15000;
    if (guestCount <= 100) return 25000;
    if (guestCount <= 200) return 35000;
    return 50000;
  };
  const filterByBudget = (items, budget) => {
    if (!items || items.length === 0) return [];
    const filtered = items.filter((item) => (item.price || 0) <= budget);
    const count =
      budget >= 700000
        ? 8
        : budget >= 500000
          ? 7
          : budget >= 300000
            ? 6
            : budget >= 200000
              ? 4
              : 3;
    return filtered.length >= count ? filtered.slice(0, count) : filtered;
  };
  const getVenuesByCity = (city) => {
    const venues = plannerSuggestions
      .filter((item) => item.kind === "venue")
      .map((item) => ({
        ...item,
        id: item._id,
        address: `${item.city}, ${item.country}`,
        images: [item.image],
      }));
    const cityMatches = venues.filter(
      (item) => item.city?.toLowerCase() === city?.toLowerCase(),
    );
    return cityMatches.length ? cityMatches : venues;
  };
  const getDecorByCity = () => {
    return plannerDatabase.decor || [];
  };
  const getCateringByCity = () => {
    return plannerSuggestions
      .filter((item) => item.kind === "catering")
      .map((item) => ({
        ...item,
        id: item._id,
        images: [item.image],
        items: item.menu || [],
        totalPrice: item.price,
      }));
  };
  const detectEventType = (text) => {
    const lower = text.toLowerCase();
    const guestMatch = text.match(/\b(\d+)\s*(logon|guests|people|log|pax)\b/i);
    if (guestMatch) {
      const count = parseInt(guestMatch[1]);
      if (count >= 50) {
        setGuestCount(count);
        setHomeGuestCount(count);
        setHomeGuestCountInput(count.toString());
        setCelebrationGuestCount(Math.min(count, 200));
        setCelebrationGuestInput(Math.min(count, 200).toString());
        setPackGuestCount(Math.min(count, 200));
        setPackGuestInput(Math.min(count, 200).toString());
      }
    }
    const isHome =
      lower.includes("home") ||
      lower.includes("house") ||
      lower.includes("ghar") ||
      lower.includes("garden") ||
      lower.includes("indoor") ||
      lower.includes("roof") ||
      lower.includes("chhat") ||
      lower.includes("entrance") ||
      lower.includes("dining");
    if (isHome) {
      setIsHomeEvent(true);
      return {
        type: "home-event",
        name: "Home Event",
        icon: "🏠",
        isHome: true,
      };
    }
    setIsHomeEvent(false);
    if (
      lower.includes("nikah") ||
      lower.includes("nikkah") ||
      lower.includes("mehendi") ||
      lower.includes("mayo") ||
      lower.includes("dholki") ||
      lower.includes("baarat") ||
      lower.includes("walima") ||
      lower.includes("muslim wedding")
    ) {
      return {
        type: "wedding",
        name: "Muslim Wedding",
        icon: "☪️",
      };
    }
    if (
      lower.includes("church wedding") ||
      lower.includes("christian wedding") ||
      lower.includes("church ceremony")
    ) {
      return {
        type: "wedding",
        name: "Christian Wedding",
        icon: "✝️",
      };
    }
    if (lower.includes("birthday") || lower.includes("birth day")) {
      return {
        type: "birthday",
        name: "Birthday Party",
        icon: "🎂",
      };
    }
    if (
      lower.includes("corporate") ||
      lower.includes("business") ||
      lower.includes("company") ||
      lower.includes("conference")
    ) {
      return {
        type: "corporate",
        name: "Corporate Event",
        icon: "💼",
      };
    }
    if (lower.includes("engagement") || lower.includes("ring ceremony")) {
      return {
        type: "engagement",
        name: "Engagement Ceremony",
        icon: "💍",
      };
    }
    if (
      lower.includes("bridal") ||
      lower.includes("bridal shower") ||
      lower.includes("baby shower") ||
      lower.includes("baby")
    ) {
      return {
        type: "bridal-shower",
        name: "Bridal Shower",
        icon: "👰",
      };
    }
    return {
      type: "general",
      name: "Event",
      icon: "✨",
    };
  };
  const understandEventWithAI = async (text) => {
    setIsAnalyzingEvent(true);
    try {
      const result = await analyzeEventWithDeepSeek(text, userCity);
      if (result) {
        setAiEventData(result);
        if (result.guestCount) {
          setGuestCount(result.guestCount);
          setHomeGuestCount(result.guestCount);
          setHomeGuestCountInput(result.guestCount.toString());
        }
        if (result.budget) {
          setBudget(result.budget);
        }
        if (result.isHomeEvent !== undefined) {
          setIsHomeEvent(result.isHomeEvent);
        }
        const venues = await getVenuesWithAI(userCity, result);
        setAiVenueSuggestions(venues);
        const decor = await getDecorWithAI(result, plannerDatabase.decor);
        setAiDecorSuggestions(decor);
        const catering = await getCateringWithAI(result);
        setAiCateringSuggestions(catering);
        return result;
      }
    } catch (error) {
      console.error("AI Understanding Error:", error);
    } finally {
      setIsAnalyzingEvent(false);
    }
    return null;
  };
  const getAIVenueRecommendations = async (eventData) => {
    setIsLoadingVenues(true);
    try {
      const venues = await getVenuesWithAI(
        eventData.city || userCity,
        eventData,
      );
      setAiVenueSuggestions(venues);
      return venues;
    } catch (error) {
      console.error("AI Venue Recommendation Error:", error);
    } finally {
      setIsLoadingVenues(false);
    }
    return [];
  };
  const getAIDecorRecommendations = async (eventData) => {
    setIsLoadingDecor(true);
    try {
      const decor = await getDecorWithAI(eventData, plannerDatabase.decor);
      setAiDecorSuggestions(decor);
      return decor;
    } catch (error) {
      console.error("AI Decor Recommendation Error:", error);
    } finally {
      setIsLoadingDecor(false);
    }
    return [];
  };
  const getAICateringSuggestions = async (eventData) => {
    setIsLoadingCatering(true);
    try {
      const catering = await getCateringWithAI(eventData);
      setAiCateringSuggestions(catering);
      return catering;
    } catch (error) {
      console.error("AI Catering Recommendation Error:", error);
    } finally {
      setIsLoadingCatering(false);
    }
    return [];
  };
  const generateDecorImage = async (prompt) => {
    setIsGeneratingImage(true);
    try {
      const image = await generateDecorImageWithFLUX(prompt);
      if (image) {
        setGeneratedImage(image);
        return image;
      }
    } catch (error) {
      console.error("Image Generation Error:", error);
    } finally {
      setIsGeneratingImage(false);
    }
    return null;
  };
  const analyzeInspirationImage = async (file) => {
    setIsAnalyzingImage(true);
    try {
      const result = await analyzeImageWithVision(file);
      if (result) {
        setImageAnalysisResult(result);
        return result;
      }
    } catch (error) {
      console.error("Image Analysis Error:", error);
    } finally {
      setIsAnalyzingImage(false);
    }
    return null;
  };
  const startVoiceInput = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];
      mediaRecorderRef.current.ondataavailable = (event) => {
        audioChunksRef.current.push(event.data);
      };
      mediaRecorderRef.current.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, {
          type: "audio/wav",
        });
        setIsVoiceProcessing(true);
        try {
          const text = await voiceToTextWithWhisper(audioBlob);
          if (text) {
            setDescription(text);
            setVoiceTranscript(text);
            setTimeout(() => {
              handleGeneratePlan();
            }, 500);
          }
        } catch (error) {
          console.error("Voice Processing Error:", error);
          toast.error("Could not process voice input. Please try again.");
        } finally {
          setIsVoiceProcessing(false);
        }
      };
      mediaRecorderRef.current.start();
      setIsListening(true);
      toast.success("🎤 Listening... Speak your event requirements.");
    } catch (error) {
      console.error("Microphone Error:", error);
      toast.error("Microphone access denied. Please allow microphone access.");
    }
  };
  const stopVoiceInput = () => {
    if (mediaRecorderRef.current && isListening) {
      mediaRecorderRef.current.stop();
      setIsListening(false);
      mediaRecorderRef.current.stream
        .getTracks()
        .forEach((track) => track.stop());
    }
  };
  const startVenueVoiceInput = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      recorder.ondataavailable = (event) => {
        chunks.push(event.data);
      };
      recorder.onstop = async () => {
        const audioBlob = new Blob(chunks, {
          type: "audio/wav",
        });
        try {
          const text = await voiceToTextWithWhisper(audioBlob);
          if (text) {
            setVenueInputText(text);
            toast.success("📍 Venue address captured!");
          }
        } catch (error) {
          console.error("Venue Voice Error:", error);
          toast.error("Could not process voice input.");
        }
        stream.getTracks().forEach((track) => track.stop());
      };
      recorder.start();
      setIsListening(true);
      toast.success("🎤 Speak your venue address...");
      setTimeout(() => {
        if (recorder.state === "recording") {
          recorder.stop();
          setIsListening(false);
        }
      }, 8000);
    } catch (error) {
      console.error("Microphone Error:", error);
      toast.error("Microphone access denied.");
    }
  };
  const startCateringVoiceInput = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      recorder.ondataavailable = (event) => {
        chunks.push(event.data);
      };
      recorder.onstop = async () => {
        const audioBlob = new Blob(chunks, {
          type: "audio/wav",
        });
        try {
          const text = await voiceToTextWithWhisper(audioBlob);
          if (text) {
            setCateringInputText(text);
            toast.success("🍽️ Catering requirements captured!");
          }
        } catch (error) {
          console.error("Catering Voice Error:", error);
          toast.error("Could not process voice input.");
        }
        stream.getTracks().forEach((track) => track.stop());
      };
      recorder.start();
      setIsListening(true);
      toast.success("🎤 Speak your catering requirements...");
      setTimeout(() => {
        if (recorder.state === "recording") {
          recorder.stop();
          setIsListening(false);
        }
      }, 8000);
    } catch (error) {
      console.error("Microphone Error:", error);
      toast.error("Microphone access denied.");
    }
  };
  const hasPlan = selectedServices.length > 0 || showSuggestions;
  const isBlocking = useRef(false);
  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (hasPlan && !isBlocking.current) {
        e.preventDefault();
        e.returnValue = "You have unsaved changes. Are you sure?";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasPlan]);
  useEffect(() => {
    if (!hasPlan) return;
    const handlePopState = (e) => {
      if (!isBlocking.current) {
        isBlocking.current = true;
        setShowSaveDialog(true);
        setPendingPath(window.location.pathname);
        window.history.pushState(null, "", window.location.pathname);
      }
    };
    window.history.pushState(null, "", window.location.pathname);
    window.addEventListener("popstate", handlePopState);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      isBlocking.current = false;
    };
  }, [hasPlan]);
  useEffect(() => {
    const saved = localStorage.getItem(
      plannerStorageKey("wishgenie_saved_plans"),
    );
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setSavedPlans(parsed);
      } catch {
        setSavedPlans([]);
      }
    }
  }, []);
  const savePlan = async () => {
    const guidedTotal =
      (venueData?.price || 0) +
      (decorData?.price || 0) +
      (cateringData?.totalPrice || cateringData?.price || 0);
    const plan = {
      id: Date.now(),
      source: "planner",
      city: userCity,
      country: userCountry,
      event: guidedEvent || detectedEvent?.name || "Event",
      services: selectedServices,
      totalCost: totalCost || counterValue || guidedTotal,
      guestCount: guestCount || homeGuestCount,
      date: new Date().toLocaleDateString(),
      isHome: isHomeEvent,
      homeAreas: selectedHomeAreas,
      homeDecorationType: homeDecorationType,
      homeMenuType: homeMenuType,
      aiGeneratedImage: generatedImage,
      aiDecorSuggestions: aiDecorSuggestions,
      aiVenueSuggestions: aiVenueSuggestions,
      aiCateringSuggestions: aiCateringSuggestions,
      venueData: venueData,
      decorData: decorData,
      cateringData: cateringData,
      planningMode: planningMode,
    };
    const account = (() => {
      try {
        return JSON.parse(localStorage.getItem("wishgenie_user") || "null");
      } catch {
        return null;
      }
    })();
    const savedEventPlan = (() => {
      try {
        return JSON.parse(localStorage.getItem("wishgenie_saved_plan") || "null");
      } catch {
        return null;
      }
    })();
    if (savedEventPlan?.source === "events") {
      const choice = window.prompt("You already have an active event plan from the Events page. Type 1 to continue with Events Page selection, 2 to replace it with AI Event Planner, or 3 to cancel.", "2");
      if (choice === "1") {
        navigate("/events");
        return false;
      }
      if (choice !== "2") return false;
      localStorage.removeItem("wishgenie_saved_plan");
      try {
        const progress = JSON.parse(localStorage.getItem("wishgenie_services_progress") || "{}");
        delete progress.eventContext;
        progress.selectedServices = (Array.isArray(progress.selectedServices) ? progress.selectedServices : []).filter(service => !["venues", "decor", "home-decor", "home-decor-ai", "home-decor-custom", "catering", "home-menu-ai", "home-menu-custom", "discounted-pack", "celebration-package"].includes(service.category));
        localStorage.setItem("wishgenie_services_progress", JSON.stringify(progress));
      } catch {}
    }
    if (account?.isLoggedIn) {
      const payload = {
        title: plan.event,
        religion: detectedEvent?.religion || "",
        source: "planner",
        mode: isHomeEvent ? "home" : "venue",
        city: userCity,
        country: userCountry,
        guests: plan.guestCount,
        budget: budget || totalCost || counterValue,
        venue: venueData,
        decor:
          decorData || generatedImage
            ? {
                ...(decorData || {}),
                image: generatedImage || decorData?.image,
              }
            : decorData,
        catering: cateringData,
        services: selectedServices.map((service) => ({
          id: String(service.id || service.name || service.category),
          category: service.category,
          name: service.name || service.title || service.category,
          price: service.price || 0,
          selectedPrice: service.selectedPrice || service.price || 0,
          image: service.image,
          customization: service,
        })),
        totalAmount: plan.totalCost,
        currentStage: "saved-event-plan",
        status: "saved",
        active: true,
      };
      try {
        const plansResponse = await client.get("/plans");
        const activePlan = (plansResponse.data || []).find(
          (item) => item.active && ["draft", "saved"].includes(item.status),
        );
        if (activePlan?.source === "events") {
          const choice = window.prompt("You already have an active event plan from the Events page. Type 1 to continue with Events Page selection, 2 to replace it with AI Event Planner, or 3 to cancel.", "2");
          if (choice === "1") {
            navigate("/events");
            return false;
          }
          if (choice !== "2") return false;
        }
        if (activePlan?._id) {
          await client.patch(`/plans/${activePlan._id}`, payload);
        } else {
          await client.post("/plans", payload);
        }
      } catch (error) {
        if (error.status === 409) {
          const refreshed = await client.get("/plans");
          const activePlan = (refreshed.data || []).find(
            (item) => item.active && ["draft", "saved"].includes(item.status),
          );
          if (!activePlan?._id) {
            toast.error("You already have an active event plan. Please choose which plan to continue.");
            return false;
          }
          await client.patch(`/plans/${activePlan._id}`, payload);
        } else {
          throw error;
        }
      }
    }
    const updatedPlans = [...savedPlans, plan];
    setSavedPlans(updatedPlans);
    localStorage.setItem(
      plannerStorageKey("wishgenie_saved_plans"),
      JSON.stringify(updatedPlans),
    );
    localStorage.setItem(
      "wishgenie_saved_plan",
      JSON.stringify({
        ...plan,
        title: plan.event,
        total: plan.totalCost,
        totalCost: plan.totalCost,
        active: true,
      }),
    );
    window.dispatchEvent(new CustomEvent("wishgenie:planning-updated"));
    setPlanSaved(true);
    toast.success("🎉 Plan saved to Order Summary!");
    setTimeout(() => setPlanSaved(false), 3000);
    return true;
  };
  const planCompleteCheck = useMemo(() => {
    if (isHomeEvent) {
      return selectedServices.some(
        (s) =>
          s.category === "home-decor" || s.category === "celebration-package",
      );
    }
    const categories = ["venues", "decor", "catering"];
    const selectedCategories = selectedServices.map((s) => s.category);
    return (
      selectedServices.length >= 3 &&
      categories.every((cat) => selectedCategories.includes(cat))
    );
  }, [selectedServices, isHomeEvent]);
  useEffect(() => {
    setPlanComplete(planCompleteCheck);
  }, [planCompleteCheck]);
  const totalCost = useMemo(() => {
    return selectedServices.reduce((sum, s) => sum + (s.selectedPrice || 0), 0);
  }, [selectedServices]);
  useEffect(() => {
    setCounterValue(totalCost);
  }, [totalCost]);
  const handleVenueOptionSelect = (option) => {
    setVenueOption(option);
    if (option === "have-venue") {
      toast.info("📍 Please enter your venue details");
    } else {
      toast.info("🧞 Genie is finding the best venues for you...");
      getAIVenueRecommendations({
        city: userCity,
        eventType: detectedEvent?.type || "general",
        guestCount: guestCount,
        budget: budget,
        theme: detectedEvent?.theme || null,
      }).then(() => {
        toast.success("✨ Venue suggestions ready!");
      });
    }
  };
  const handleVenueSubmit = (venue) => {
    setVenueData(venue);
    setIsVenueSelected(true);
    const venueService = {
      id: "venue-" + Date.now(),
      name: venue.name,
      price: venue.price || 0,
      category: "venues",
      selectedPrice: venue.price || 0,
      description: venue.address || venue.location || "",
      image:
        venue.images?.[0] ||
        "https://placehold.co/100x100/D4AF37/FFFFFF?text=Venue",
      rating: venue.rating,
      capacity: venue.capacity,
    };
    setSelectedServices((prev) => {
      const filtered = prev.filter((s) => s.category !== "venues");
      return [...filtered, venueService];
    });
    setShowGenieTransition(true);
    setGenieMessage("📍 Venue selected! Now let's plan your decor... ✨");
    setTimeout(() => {
      setShowGenieTransition(false);
      setCurrentStep("decor");
    }, 3000);
  };
  const handleDecorGenerate = async (prompt, imageFile) => {
    setIsGeneratingImage(true);
    try {
      let image = null;
      let analysis = null;
      if (imageFile) {
        analysis = await analyzeInspirationImage(imageFile);
        const analysisPrompt = `Create a decor design inspired by: Theme: ${analysis?.theme || "Elegant"}, Colors: ${(analysis?.colors || ["Gold", "White"]).join(", ")}, Elements: ${(analysis?.elements || ["Flowers", "Lights"]).join(", ")}, Vibe: ${analysis?.vibe || "Elegant"}. Create a unique design.`;
        image = await generateDecorImage(analysisPrompt);
      } else {
        image = await generateDecorImage(prompt);
      }
      image = imageSourceFrom(image);
      if (!image) throw new Error("The AI image API did not return an image.");
      setDecorData({
        image,
        theme: analysis?.theme || "AI Decor",
        colors: analysis?.colors || [],
        elements: analysis?.elements || [],
        description: analysis?.description || prompt,
        price: 0,
      });
      setShowDecorActions(true);
      toast.success("✨ Decor generated! Check it out below.");
    } catch (error) {
      console.error("Decor Generation Error:", error);
      toast.error("Could not generate decor. Please try again.");
    } finally {
      setIsGeneratingImage(false);
    }
  };
  const handleDecorSelect = () => {
    if (!decorData) return;
    setIsDecorSelected(true);
    const decorService = {
      id: "decor-" + Date.now(),
      name: `🎨 ${decorData.theme}`,
      price: decorData.price || 80000,
      category: "decor",
      selectedPrice: decorData.price || 80000,
      description: decorData.description,
      image: decorData.image,
      colors: decorData.colors,
      elements: decorData.elements,
    };
    setSelectedServices((prev) => {
      const filtered = prev.filter((s) => s.category !== "decor");
      return [...filtered, decorService];
    });
    setShowGenieTransition(true);
    setGenieMessage("🎨 Decor selected! Now let's plan your catering... 🍽️");
    setTimeout(() => {
      setShowGenieTransition(false);
      setCurrentStep("catering");
    }, 3000);
  };
  const handleDecorReject = () => {
    setDecorData(null);
    setShowDecorActions(false);
    resetGuidedPlan();
    toast.info("🔄 Let's generate a new decor design");
  };
  const handleCateringOptionSelect = (option) => {
    setCateringOption(option);
    if (option === "ai-suggest") {
      toast.info("🍽️ AI is suggesting catering options...");
      getAICateringSuggestions({
        eventType: detectedEvent?.type || "general",
        guestCount: guestCount,
        budget: budget,
      }).then(() => {
        toast.success("🍽️ Catering suggestions ready!");
      });
    } else if (option === "speak") {
      startCateringVoiceInput();
    } else {
      toast.info("✏️ Please type your catering requirements");
    }
  };
  const handleCateringSelect = (catering) => {
    setCateringData(catering);
    setIsCateringSelected(true);
    const cateringService = {
      id: "catering-" + Date.now(),
      name: "🍽️ " + (catering.name || "Custom Catering"),
      price: catering.totalPrice || catering.price || 0,
      category: "catering",
      selectedPrice: catering.totalPrice || catering.price || 0,
      description: catering.description || "Custom catering for your event",
      items: catering.items || [],
      cuisine: catering.cuisine || "Mixed",
    };
    setSelectedServices((prev) => {
      const filtered = prev.filter((s) => s.category !== "catering");
      return [...filtered, cateringService];
    });
    setCurrentStep("summary");
    toast.success("🎉 Your event plan is complete!");
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 5000);
  };
  const handleCustomCateringSubmit = () => {
    if (!cateringInputText.trim()) {
      toast.error("Please enter your catering requirements");
      return;
    }
    const catering = {
      name: "Custom Catering",
      description: cateringInputText,
      items: cateringInputText.split(",").map((item) => item.trim()),
      totalPrice: 1500 * (guestCount || 200),
      cuisine: "Custom",
    };
    handleCateringSelect(catering);
  };
  const guidedSignatureEvents = {
    muslim: [
      "Bridal Shower",
      "Mehendi",
      "Mayo",
      "Dholki",
      "Nikkah",
      "Walima",
      "Engagement",
      "Birthday",
      "Corporate Event",
      "Conference",
    ],
    christian: [
      "Engagement",
      "Bridal Shower",
      "Church Wedding Ceremony",
      "Wedding Reception",
      "Birthday",
      "Corporate Event",
      "Conference",
    ],
  };
  const guidedBudgetRange = useMemo(() => {
    const countryFactor =
      userCountry === "UAE" ? 1.8 : userCountry === "Saudi Arabia" ? 1.5 : 1;
    const eventFactor = /Wedding|Nikkah|Walima|Mehendi|Mayo/i.test(
      guidedEvent || "",
    )
      ? 1.35
      : /Corporate|Conference/i.test(guidedEvent || "")
        ? 1.2
        : 1;
    return {
      min: Math.round(50000 * countryFactor),
      max: Math.round(900000 * countryFactor * eventFactor),
    };
  }, [guidedEvent, userCountry]);
  const getGuidedBudgetCaps = () => ({
    venue: guidedMode === "home" ? 0 : venueBudget,
    decor: decorBudget,
    catering: cateringBudget,
  });
  const guidedBudgetCaps = useMemo(
    () => getGuidedBudgetCaps(),
    [venueBudget, decorBudget, cateringBudget, guidedMode],
  );
  const clearBudgetDependentPlan = () => {
    setGuidedVenueSuggestions([]);
    setGuidedCateringSuggestions([]);
    setGuidedGuestCountInput("200");
    setGuestCount(200);
    setVenueData(null);
    setDecorData(null);
    setCateringData(null);
    setVenueSuggestionOffset(0);
    setCateringSuggestionOffset(0);
    setGuidedError("");
  };
  const runGuidedTransition = (message, nextStep) => {
    const runId = ++guidedTransitionRunRef.current;
    setGuidedTransitionText(message);
    setGuidedTransition(true);
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 2200);
    const finishTransition = () => {
      if (guidedTransitionRunRef.current !== runId) return;
      setGuidedTransition(false);
      setGuidedStep(nextStep);
      if (nextStep === "summary") {
        setShowConfetti(true);
        setTimeout(() => setShowConfetti(false), 2200);
      }
    };
    const fallbackTimer = window.setTimeout(finishTransition, 14000);
    speakPlannerText(message).finally(() => {
      window.clearTimeout(fallbackTimer);
      window.setTimeout(finishTransition, 250);
    });
  };
  const celebrateGuidedMilestone = () => {
    setShowConfetti(true);
    window.setTimeout(() => setShowConfetti(false), 2200);
  };
  const notifyGuided = (type, message, id) => {
    toast.remove(id);
    return toast[type](message, {
      id,
    });
  };
  const recordGuidedInput = async (setter) => {
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        throw new Error("Voice recording is not supported by this browser.");
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "";
      const recorder = new MediaRecorder(
        stream,
        mimeType
          ? {
              mimeType,
            }
          : undefined,
      );
      const chunks = [];
      recorder.ondataavailable = (event) => chunks.push(event.data);
      recorder.onstop = async () => {
        setIsVoiceProcessing(true);
        try {
          const transcript = await voiceToTextWithWhisper(
            new Blob(chunks, {
              type: recorder.mimeType || "audio/webm",
            }),
          );
          if (!transcript)
            throw new Error(
              "No speech was detected. Please speak clearly and try again.",
            );
          setter(transcript);
          setGuidedError("");
          notifyGuided(
            "success",
            "Voice input added to your prompt.",
            "guided-voice-success",
          );
        } catch (error) {
          const message =
            error.message ||
            "We could not transcribe that recording. Please try again.";
          setGuidedError(message);
          notifyGuided("error", message, "guided-voice-error");
        } finally {
          setIsVoiceProcessing(false);
          setIsListening(false);
          stream.getTracks().forEach((track) => track.stop());
        }
      };
      recorder.start();
      setIsListening(true);
      notifyGuided("success", "Listening...", "guided-voice-listening");
      setTimeout(
        () => recorder.state === "recording" && recorder.stop(),
        10000,
      );
    } catch (error) {
      const message =
        error.name === "NotAllowedError"
          ? "Microphone access was blocked. Allow it in your browser settings and try again."
          : error.message || "Microphone access is required for voice input.";
      setGuidedError(message);
      notifyGuided("error", message, "guided-voice-error");
    }
  };
  const getGuestCountFromText = (text) => {
    const match = String(text || "").match(
      /\b(\d+)\s*(?:guests?|people|pax|logon|log)\b/i,
    );
    const count = Number.parseInt(match?.[1], 10);
    return count > 0 ? count : null;
  };
  const updateGuidedGuestCount = (value) => {
    const nextValue = String(value ?? "");
    setGuidedGuestCountInput(nextValue);
    const count = Number.parseInt(nextValue, 10);
    if (count > 0) {
      setGuestCount(count);
      setHomeGuestCount(count);
      setHomeGuestCountInput(String(count));
    }
  };
  const getGuidedGuestCount = () => {
    const explicitCount = Number.parseInt(guidedGuestCountInput, 10);
    return explicitCount > 0 ? explicitCount : Math.max(1, Number(guestCount) || 1);
  };
  const updateGuidedVenuePrompt = (value) => {
    setGuidedVenuePrompt(value);
    const count = getGuestCountFromText(value);
    if (count) updateGuidedGuestCount(count);
  };
  const updateGuidedCateringPrompt = (value) => {
    setGuidedCateringPrompt(value);
    const count = getGuestCountFromText(value);
    if (count) updateGuidedGuestCount(count);
  };
  const generateGuidedVenues = async () => {
    if (!guidedVenuePrompt.trim()) {
      setGuidedError(
        "Please describe the venue you want before generating suggestions.",
      );
      return;
    }
    setIsLoadingVenues(true);
    setGuidedError("");
    try {
      const venueCap = guidedBudgetCaps.venue;
      const activeGuestCount = getGuidedGuestCount();
      const input = {
        city: userCity,
        country: userCountry,
        eventType: guidedEvent || "Event",
        guestCount: activeGuestCount,
        budget: venueCap,
        theme: guidedVenuePrompt || "Elegant celebration",
      };
      const recommendations = await getVenuesWithAI(userCity, input);
      const source = normaliseVenuePrices(recommendations, input).slice(0, 3);
      if (!source.length)
        throw new Error("The AI service returned no venue recommendations.");
      const rotatedSource = [
        ...source.slice(venueSuggestionOffset),
        ...source.slice(0, venueSuggestionOffset),
      ];
      const rotated = rotatedSource.slice(0, 3).map((venue) => ({
        ...venue,
        location: venue.address || `${userCity}, ${userCountry}`,
        description:
          venue.reason ||
          `A suitable ${guidedEvent} venue in ${userCity} for your chosen budget.`,
      }));
      setGuidedVenueSuggestions(rotated);
      setVenueSuggestionOffset((offset) =>
        source.length ? (offset + 3) % source.length : 0,
      );
    } catch (error) {
      console.error("[Venue AI] Failed to prepare recommendations", error);
      setGuidedError(
        "Venue suggestions could not be generated right now. Your current suggestions have been kept; please try again.",
      );
    } finally {
      setIsLoadingVenues(false);
    }
  };
  const selectGuidedVenue = (venue) => {
    const venueCap = guidedBudgetCaps.venue;
    const selectedVenue = {
      ...venue,
      price: Math.min(Math.max(5000, currencyNumber(venue.price)), venueCap),
      capacity: Math.max(
        getGuidedGuestCount(),
        currencyNumber(venue.capacity) || getGuidedGuestCount(),
      ),
    };
    setVenueData(selectedVenue);
    setGuidedSelectedVenue(selectedVenue);
    setIsVenueSelected(true);
    runGuidedTransition(
      "Your venue is selected. Let us bring your decor vision to life.",
      "decor",
    );
  };
  const generateGuidedDecor = async () => {
    if (isGeneratingImage) return;
    const prompt =
      guidedDecorPrompt ||
      `Elegant ${guidedEvent || "home event"} decoration for ${getGuidedGuestCount()} guests in ${userCity}`;
    setIsGeneratingImage(true);
    setGuidedDecorImageError(false);
    setGuidedError("");
    try {
      let image = guidedDecorFile
        ? await callImageToImage(guidedDecorFile, prompt)
        : null;
      if (!guidedDecorFile) {
        const response = await callFluxImageGeneration(prompt);
        image = imageSourceFrom(response);
      }
      image = imageSourceFrom(image);
      if (guidedDecorFile && !image) {
        setGuidedError(
          "We could not apply the requested image edit. Your reference has been retained; please try again.",
        );
      }
      if (!plannerDatabase.decor.length) {
        throw new Error("No decor records are available in the database.");
      }
      const template = plannerDatabase.decor[Date.now() % plannerDatabase.decor.length];
      const decorCap = guidedBudgetCaps.decor;
      const decorImage = image || guidedDecorReference || template.image;
      setDecorData({
        ...template,
        image: decorImage,
        imageKey: isGeneratedImageDataUrl(decorImage) ? plannerImageKey("decor") : undefined,
        theme: template.name,
        description: guidedDecorPrompt || template.description,
        price: Math.min(template.price, decorCap),
      });
    } catch (error) {
      setGuidedError(
        error.message || "We could not generate an image right now.",
      );
      const template = plannerDatabase.decor[0];
      if (!template) return;
      setDecorData({
        ...template,
        image: guidedDecorReference || template.image,
        theme: template.name,
        description: guidedDecorPrompt || template.description,
        price: Math.min(template.price, guidedBudgetCaps.decor),
      });
    } finally {
      setIsGeneratingImage(false);
    }
  };
  const selectGuidedDecor = () => {
    if (!decorData) return;
    const next = guidedMode === "home" ? "catering-question" : "catering";
    runGuidedTransition(
      guidedMode === "home"
        ? "Your home decor is ready. One more question from the Genie."
        : "Your decor is selected. Now let us plan the catering.",
      next,
    );
  };
  const generateGuidedCatering = async () => {
    setIsLoadingCatering(true);
    setGuidedError("");
    try {
      const cateringCap = guidedBudgetCaps.catering;
      const activeGuestCount = getGuidedGuestCount();
      const recommendations = await getCateringWithAI({
        eventType: guidedEvent || "Home Event",
        guestCount: activeGuestCount,
        budget: cateringCap,
        cateringType: guidedCateringPrompt || "Balanced menu",
      });
      const normalisePackage = (item) => {
        const pricePerPlate = currencyNumber(item.pricePerPlate || item.price);
        const statedTotal = currencyNumber(item.totalPrice);
        return {
          ...item,
          items: Array.isArray(item.items)
            ? item.items
            : String(item.items || "")
                .split(",")
                .map((value) => value.trim())
                .filter(Boolean),
          pricePerPlate,
          totalPrice:
            pricePerPlate > 0
              ? pricePerPlate * activeGuestCount
              : statedTotal,
        };
      };
      const normalisedRecommendations = Array.isArray(recommendations)
        ? recommendations
            .map(normalisePackage)
            .filter((item) => item.name && item.totalPrice > 0)
        : [];
      const matchingRecommendations = normalisedRecommendations.filter(
        (item) => item.totalPrice <= cateringCap,
      );
      const budgetFittedRecommendations = normalisedRecommendations
        .slice(0, 3)
        .map((item, index) => {
          const packageTotal = Math.max(
            1000,
            Math.round(cateringCap * Math.min(0.96, 0.72 + index * 0.1)),
          );
          return {
            ...item,
            pricePerPlate: Math.max(
              1,
              Math.round(packageTotal / Math.max(1, activeGuestCount)),
            ),
            totalPrice: packageTotal,
            description:
              item.reason ||
              item.description ||
              `${item.cuisine || "Curated"} menu tailored to your selected budget.`,
          };
        });
      const source = matchingRecommendations.length
        ? matchingRecommendations
        : budgetFittedRecommendations;
      console.debug("[Catering AI] rendered recommendations", {
        received: normalisedRecommendations.length,
        withinBudget: matchingRecommendations.length,
        cateringBudget: cateringCap,
      });
      if (!source.length) {
        throw new Error("The AI service returned no catering recommendations.");
      }
      const rotatedSource = [
        ...source.slice(cateringSuggestionOffset),
        ...source.slice(0, cateringSuggestionOffset),
      ];
      setGuidedCateringSuggestions(
        rotatedSource.slice(0, 3).map((item) => ({
          ...item,
          description:
            item.reason ||
            `${item.cuisine || "Curated"} menu based on your request.`,
          totalPrice: item.totalPrice,
        })),
      );
      setCateringSuggestionOffset((offset) =>
        source.length ? (offset + 3) % source.length : 0,
      );
      if (!matchingRecommendations.length) {
        setGuidedError(
          `Showing AI menu estimates tailored to your Rs. ${cateringCap.toLocaleString()} catering allocation.`,
        );
      }
    } catch (error) {
      console.error("[Catering AI] Failed to prepare recommendations", error);
      setGuidedError(
        "Catering suggestions could not be generated right now. Your current suggestions have been kept; please try again.",
      );
    } finally {
      setIsLoadingCatering(false);
    }
  };
  const selectGuidedCatering = (item) => {
    setCateringData({
      ...item,
      totalPrice: Math.min(
        Math.max(1000, currencyNumber(item.totalPrice)),
        guidedBudgetCaps.catering,
      ),
      pricePerPlate: Math.max(
        1,
        Math.round(
          Math.min(
            Math.max(1000, currencyNumber(item.totalPrice)),
            guidedBudgetCaps.catering,
          ) / Math.max(1, getGuidedGuestCount()),
        ),
      ),
    });
    runGuidedTransition(
      "Everything is selected. Your complete event plan is ready.",
      "summary",
    );
  };
  const handleGuidedBudgetChange = (nextBudget) => {
    const next = Math.min(
      Math.max(Number(nextBudget), guidedBudgetRange.min),
      guidedBudgetRange.max,
    );
    if (next === guidedBudget) return;
    setGuidedBudget(next);
    setBudget(next);
    if (guidedMode === "home") {
      setVenueBudget(0);
      setDecorBudget(Math.round(next * 0.55));
      setCateringBudget(Math.round(next * 0.45));
    } else {
      setVenueBudget(Math.round(next * 0.5));
      setDecorBudget(Math.round(next * 0.2));
      setCateringBudget(Math.round(next * 0.3));
    }
    if (!guidedBudgetConfirmed) return;
    setGuidedError(
      "Budget updated. Generate new suggestions when you are ready.",
    );
  };
  const handleVenueBudgetChange = (nextBudget) => {
    const maximum = Math.max(0, overallBudget - decorBudget - cateringBudget);
    const next = Math.min(Math.max(Number(nextBudget), 0), maximum);
    setVenueBudget(next);
    setGuidedError(
      next !== Number(nextBudget)
        ? "Venue allocation was limited so all section budgets stay within your overall event budget."
        : "",
    );
  };
  const handleCateringBudgetChange = (nextBudget) => {
    const maximum = Math.max(0, overallBudget - venueBudget - decorBudget);
    const next = Math.min(Math.max(Number(nextBudget), 0), maximum);
    setCateringBudget(next);
    setGuidedError(
      next !== Number(nextBudget)
        ? "Catering allocation was limited so all section budgets stay within your overall event budget."
        : "",
    );
  };
  const confirmGuidedBudget = () => {
    setGuidedBudgetConfirmed(true);
    celebrateGuidedMilestone();
    if (guidedMode === "home") {
      setGuidedStep("decor");
      return;
    }
    setGuidedStep("venue-choice");
  };
  const resetGuidedPlan = () => {
    setGuidedStep("religion");
    setGuidedReligion(null);
    setGuidedMode(null);
    setGuidedEvent(null);
    setGuidedAreas([]);
    setGuidedVenueChoice(null);
    setGuidedVenueSuggestions([]);
    setGuidedVenuePrompt("");
    setGuidedVenueAddress("");
    setGuidedVenueDetails({ name: "", address: "", city: userCity, landmark: "" });
    setShowVenueChoice(true);
    setGuidedDecorPrompt("");
    setGuidedDecorReference(null);
    setGuidedDecorFile(null);
    setGuidedDecorImageError(false);
    setGuidedGallerySource(null);
    setGuidedCateringPrompt("");
    setGuidedCateringSuggestions([]);
    setVenueData(null);
    setGuidedSelectedVenue(null);
    setDecorData(null);
    setCateringData(null);
    setGuidedError("");
    setGuidedBudget(500000);
    setVenueBudget(250000);
    setDecorBudget(100000);
    setCateringBudget(150000);
    setGuidedBudgetConfirmed(false);
    sessionStorage.removeItem(plannerStorageKey("wishgenie_active_planner"));
  };
  const downloadInvoice = () => {
    const total =
      (venueData?.price || 0) +
      (decorData?.price || 0) +
      (cateringData?.totalPrice || 0);
    const rows = [
      ["Religion", guidedReligion || "Not selected"],
      ["Event", guidedEvent || "Event"],
      [
        "Venue",
        venueData
          ? `${venueData.name} - Rs. ${(venueData.price || 0).toLocaleString()}`
          : "Not included",
      ],
      [
        "Decor",
        decorData
          ? `${decorData.theme} - Rs. ${(decorData.price || 0).toLocaleString()}`
          : "Not included",
      ],
      [
        "Catering",
        cateringData
          ? `${cateringData.name} - Rs. ${(cateringData.totalPrice || 0).toLocaleString()}`
          : "Not included",
      ],
    ];
    const escapePdf = (value) =>
      String(value)
        .replace(/\\/g, "\\\\")
        .replace(/\(/g, "\\(")
        .replace(/\)/g, "\\)");
    const lines = [
      "WishGenie Planned Event Invoice",
      `Date: ${new Date().toLocaleDateString()}`,
      "",
      ...rows.map(([label, value]) => `${label}: ${value}`),
      "",
      `Grand Total: Rs. ${total.toLocaleString()}`,
    ];
    const stream = lines
      .map(
        (line, index) =>
          `BT /F1 ${index === 0 ? 20 : 12} Tf 52 ${760 - index * 24} Td (${escapePdf(line)}) Tj ET`,
      )
      .join("\n");
    const objects = [
      "<< /Type /Catalog /Pages 2 0 R >>",
      "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
      `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
    ];
    let pdf = "%PDF-1.4\n";
    const offsets = [0];
    objects.forEach((object, index) => {
      offsets.push(pdf.length);
      pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    });
    const xref = pdf.length;
    pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets
      .slice(1)
      .map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`)
      .join(
        "",
      )}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
    const url = URL.createObjectURL(
      new Blob([pdf], {
        type: "application/pdf",
      }),
    );
    const link = window.document.createElement("a");
    link.href = url;
    link.download = "wishgenie-event-invoice.pdf";
    link.click();
    URL.revokeObjectURL(url);
  };
  const handleGuidedReferenceUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (guidedDecorReference) URL.revokeObjectURL(guidedDecorReference);
    setGuidedDecorFile(file);
    setGuidedDecorReference(URL.createObjectURL(file));
    setGuidedError("");
    notifyGuided(
      "success",
      "Reference image uploaded successfully.",
      "guided-reference-upload",
    );
  };
  const goToPreviousGuidedStep = () => {
    const previous = {
      religion: null,
      category: "religion",
      event: "category",
      areas: "category",
      budget: guidedMode === "home" ? "areas" : "event",
      "venue-choice": "budget",
      venue: "venue-choice",
      decor: guidedMode === "home" ? "budget" : "venue-choice",
      "catering-question": "decor",
      catering: guidedMode === "home" ? "catering-question" : "decor",
      summary: cateringData ? "catering" : "catering-question",
    };
    const target = previous[guidedStep];
    if (target) {
      setGuidedStep(target);
    } else navigate("/");
  };
  const GuidedPlanner = () => {
    const hasActiveGuidedBudget =
      guidedBudgetConfirmed || guidedBudgetSteps.has(guidedStep);
    const cardClass = `glass-card planner-stable-card ${hasActiveGuidedBudget ? "planner-budget-locked" : ""} p-6 border-4 border-gold/30 max-w-3xl mx-auto mb-8`;
    const summaryVenue = guidedSelectedVenue || venueData;
    const guidedPlanTotal =
      (summaryVenue?.price || 0) +
      (decorData?.price || 0) +
      (cateringData?.totalPrice || 0);
    const guidedBudgetRemaining = overallBudget - guidedPlanTotal;
    const iconButton =
      "p-4 bg-white/50 rounded-xl border-4 border-maroon/20 hover:border-gold transition-all duration-300 text-left";
    const guidedEventOptions = guidedSignatureEvents[guidedReligion] || [];
    const SummaryVenue = () =>
      summaryVenue ? (
        <div className="p-4 bg-white/50 rounded-xl mb-3">
          <h4 className="font-semibold text-text-dark">
            Venue: {summaryVenue.name}
          </h4>
          <p className="text-sm text-text-soft">
            {summaryVenue.description ||
              summaryVenue.address ||
              summaryVenue.location}
          </p>
          <p className="text-sm text-maroon font-bold">
            Rs. {(summaryVenue.price || 0).toLocaleString()}
          </p>
        </div>
      ) : null;
    const VenueChoiceOptions = () => (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <button
          onClick={() => {
            setGuidedVenueChoice("owned");
            setShowVenueChoice(false);
            setGuidedStep("venue");
          }}
          className={`${iconButton} ${guidedVenueChoice === "owned" ? "border-gold bg-gold/10" : ""}`}
        >
          <FaMapMarkerAlt className="mb-2 text-3xl text-gold" />
          <h4 className="font-semibold text-text-dark">
            I already have a venue
          </h4>
        </button>
        <button
          onClick={() => {
            setGuidedVenueChoice("suggest");
            setShowVenueChoice(false);
            setGuidedStep("venue");
          }}
          className={`${iconButton} ${guidedVenueChoice === "suggest" ? "border-gold bg-gold/10" : ""}`}
        >
          <FaMagic className="mb-2 text-3xl text-gold" />
          <h4 className="font-semibold text-text-dark">
            Genie Suggest Venue
          </h4>
        </button>
      </div>
    );
    const proceedWithAddress = () => {
      if (
        !guidedVenueDetails.name.trim() ||
        !guidedVenueDetails.address.trim() ||
        !guidedVenueDetails.city.trim()
      )
        return toast.error(
          "Enter the venue name, complete address, and city first.",
        );
      const city = guidedVenueDetails.city.trim();
      selectGuidedVenue({
        name: guidedVenueDetails.name.trim(),
        address: guidedVenueDetails.address.trim(),
        location: city,
        landmark: guidedVenueDetails.landmark.trim(),
        price: 0,
        capacity: guestCount,
        images: ["https://placehold.co/480x320/D4AF37/FFFFFF?text=Venue"],
        description: `Existing venue in ${city}`,
      });
    };
    return (
      <div id="guided-planner-root">
        <AnimatePresence>
          {guidedTransition && (
            <motion.div
              initial={{
                opacity: 0,
              }}
              animate={{
                opacity: 1,
              }}
              exit={{
                opacity: 0,
              }}
              className="fixed inset-0 z-[250] bg-black/85 backdrop-blur-lg flex items-center justify-center p-4"
            >
              <motion.div
                initial={{
                  opacity: 0,
                  scale: 0.96,
                }}
                animate={{
                  opacity: 1,
                  scale: 1,
                }}
                transition={{
                  duration: 0.55,
                  ease: "easeOut",
                }}
                className="text-center max-w-sm relative"
              >
                <motion.div
                  className="absolute inset-8 rounded-full bg-gold/20 blur-3xl"
                  animate={{
                    opacity: [0.25, 0.5, 0.25],
                    scale: [0.92, 1.05, 0.92],
                  }}
                  transition={{
                    duration: 3.5,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                />
                {sparkles.slice(0, 10).map((sparkle) => (
                  <motion.span
                    key={sparkle.id}
                    className="absolute w-1.5 h-1.5 bg-gold rounded-full"
                    style={{
                      left: `${sparkle.x}%`,
                      top: `${sparkle.y}%`,
                    }}
                    animate={{
                      opacity: [0, 0.9, 0],
                      y: [8, -12, -22],
                    }}
                    transition={{
                      duration: 2.8,
                      delay: sparkle.delay,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  />
                ))}
                <img
                  src="/images/event-planner-genie.png"
                  alt="Magical Genie"
                  className="relative w-56 h-64 object-cover object-top mx-auto rounded-xl border-2 border-gold/40 shadow-2xl shadow-gold/30"
                />
                <p className="text-gold font-medium text-lg mt-4">
                  {guidedTransitionText}
                </p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="max-w-3xl mx-auto mb-3 flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={goToPreviousGuidedStep}
            className="px-3 py-2 border-2 border-maroon/20 rounded-full text-sm font-semibold text-text-dark flex items-center gap-2"
          >
            <FaArrowLeft /> Back
          </button>
        </div>
        <AnimatePresence>
          {imageLightbox && (
            <motion.div
              initial={{
                opacity: 0,
              }}
              animate={{
                opacity: 1,
              }}
              exit={{
                opacity: 0,
              }}
              className="fixed inset-0 z-[260] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
              onClick={() => setImageLightbox(null)}
            >
              <motion.div
                initial={{
                  scale: 0.96,
                }}
                animate={{
                  scale: 1,
                }}
                exit={{
                  scale: 0.96,
                }}
                className="relative max-w-5xl max-h-[90vh]"
                onClick={(event) => event.stopPropagation()}
              >
                <button
                  onClick={() => setImageLightbox(null)}
                  className="absolute -top-3 -right-3 z-10 w-9 h-9 rounded-full bg-white text-text-dark flex items-center justify-center"
                >
                  <FaTimes />
                </button>
                <img
                  src={imageLightbox}
                  alt="Expanded preview"
                  className="max-w-full max-h-[85vh] object-contain rounded-xl"
                />
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
        {guidedError && (
          <p className="max-w-3xl mx-auto mb-4 text-center text-sm text-red-500">
            {guidedError}
          </p>
        )}
        {hasActiveGuidedBudget && (
          <div className="max-w-3xl mx-auto mb-4 flex flex-col gap-2 rounded-2xl border-2 border-gold/40 bg-white/80 px-4 py-3 text-sm text-text-dark shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="font-semibold">Selected plan budget:</span>{" "}
              <span className="font-bold text-maroon">
                Rs. {budget.toLocaleString()}
              </span>
              <span className="ml-2 text-xs text-text-soft">
                {guidedMode === "home"
                  ? `Decor up to Rs. ${guidedBudgetCaps.decor.toLocaleString()} · Catering up to Rs. ${guidedBudgetCaps.catering.toLocaleString()}`
                  : `Venue up to Rs. ${guidedBudgetCaps.venue.toLocaleString()} · Decor up to Rs. ${guidedBudgetCaps.decor.toLocaleString()} · Catering up to Rs. ${guidedBudgetCaps.catering.toLocaleString()}`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setGuidedStep("budget")}
              className="shrink-0 rounded-full border-2 border-maroon px-4 py-1.5 text-xs font-semibold text-maroon transition hover:border-gold hover:bg-[#fff8eb]"
            >
              Change Budget
            </button>
          </div>
        )}
        {guidedStep === "religion" && (
          <div className={cardClass}>
            <h3 className="font-berkshire text-2xl text-text-dark text-center mb-2">
              Choose Your Religion
            </h3>
            <p className="text-text-soft text-sm text-center mb-5">
              This shapes the signature events available to you.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                onClick={() => {
                  setGuidedReligion("muslim");
                  setGuidedStep("category");
                }}
                className={iconButton}
              >
                <FaMosque className="text-gold text-3xl mb-2" />
                <h4 className="font-semibold text-text-dark">Muslim</h4>
              </button>
              <button
                onClick={() => {
                  setGuidedReligion("christian");
                  setGuidedStep("category");
                }}
                className={iconButton}
              >
                <FaChurch className="text-gold text-3xl mb-2" />
                <h4 className="font-semibold text-text-dark">Christian</h4>
              </button>
            </div>
          </div>
        )}
        {guidedStep === "category" && (
          <div className={cardClass}>
            <h3 className="font-berkshire text-2xl text-text-dark text-center mb-5">
              Choose Your Event Type
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <button
                onClick={() => {
                  if (!guidedSignatureEvents[guidedReligion]) {
                    toast.error("Please choose your religion first.");
                    setGuidedStep("religion");
                    return;
                  }
                  setGuidedStep("event");
                }}
                className={iconButton}
              >
                <FaMagic className="text-gold text-3xl mb-2" />
                <h4 className="font-semibold text-text-dark">
                  Signature Events
                </h4>
                <p className="text-xs text-text-soft mt-1">
                  Celebrations tailored to your tradition.
                </p>
              </button>
              <button
                onClick={() => {
                  setGuidedMode("home");
                  setGuidedEvent("Home Event");
                  setGuidedStep("areas");
                }}
                className={iconButton}
              >
                <FaHome className="text-gold text-3xl mb-2" />
                <h4 className="font-semibold text-text-dark">Home Events</h4>
                <p className="text-xs text-text-soft mt-1">
                  Decoration with optional catering.
                </p>
              </button>
            </div>
          </div>
        )}
        {guidedStep === "event" && (
          <div className={cardClass}>
            <h3 className="font-berkshire text-2xl text-text-dark text-center mb-5">
              Signature Events
            </h3>
            {guidedEventOptions.length ? <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {guidedEventOptions.map((event) => (
                <button
                  key={event}
                  onClick={() => {
                    setGuidedMode("signature");
                    setGuidedEvent(event);
                    setGuidedStep("budget");
                  }}
                  className="p-3 bg-white/50 rounded-xl border-2 border-maroon/20 hover:border-gold text-sm font-semibold text-text-dark"
                >
                  {event}
                </button>
              ))}
            </div> : <div className="rounded-xl border-2 border-maroon/15 bg-white/60 p-5 text-center">
              <p className="text-sm text-text-soft">
                Choose your religion first so we can show the right event options.
              </p>
              <button
                type="button"
                onClick={() => setGuidedStep("religion")}
                className="mt-4 rounded-full border-2 border-gold bg-maroon px-5 py-2 text-sm font-semibold text-white"
              >
                Choose Religion
              </button>
            </div>}
          </div>
        )}
        {guidedStep === "areas" && (
          <div className={cardClass}>
            <h3 className="font-berkshire text-2xl text-text-dark text-center mb-2">
              Choose Areas to Decorate
            </h3>
            <p className="text-text-soft text-sm text-center mb-5">
              Choose one or more areas.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                "Garden Area",
                "Roof",
                "Indoor Hall",
                "Entrance Gate",
                "Dining Area",
              ].map((area) => (
                <button
                  key={area}
                  onClick={() =>
                    setGuidedAreas((items) =>
                      items.includes(area)
                        ? items.filter((item) => item !== area)
                        : [...items, area],
                    )
                  }
                  className={`p-3 rounded-xl border-2 text-left font-semibold ${guidedAreas.includes(area) ? "bg-gold/20 border-gold text-text-dark" : "bg-white/50 border-maroon/20 text-text-dark"}`}
                >
                  {area}
                </button>
              ))}
            </div>
            <button
              onClick={() =>
                guidedAreas.length
                  ? setGuidedStep("budget")
                  : toast.error("Choose at least one area.")
              }
              className="btn-primary w-full mt-5 flex justify-center items-center gap-2"
            >
              <FaArrowRight /> Continue
            </button>
          </div>
        )}
        {guidedStep === "budget" && (
          <div className={cardClass}>
            <h3 className="font-berkshire text-2xl text-text-dark text-center mb-2">
              Set Your Overall Budget
            </h3>
            <p className="text-text-soft text-sm text-center mb-5">
              This is the maximum for your complete event plan.
            </p>
            <label className="mb-3 block text-sm font-semibold text-text-dark">
              Expected guests
              <input
                type="number"
                min="1"
                inputMode="numeric"
                value={guidedGuestCountInput}
                onChange={(event) => updateGuidedGuestCount(event.target.value)}
                onBlur={() => {
                  if (!(Number.parseInt(guidedGuestCountInput, 10) > 0)) {
                    updateGuidedGuestCount(getGuidedGuestCount());
                  }
                }}
                className="mt-2 w-full rounded-xl border-2 border-maroon/20 bg-white/50 p-3 text-text-dark outline-none focus:border-gold"
                placeholder="Enter the exact number of guests"
              />
            </label>
            <input
              type="range"
              min={guidedBudgetRange.min}
              max={guidedBudgetRange.max}
              step="5000"
              value={Math.min(
                Math.max(overallBudget, guidedBudgetRange.min),
                guidedBudgetRange.max,
              )}
              onChange={(e) => handleGuidedBudgetChange(Number(e.target.value))}
              className="w-full accent-gold"
            />
            <p className="text-sm text-text-soft text-center mt-2">
              Overall Budget: Rs. {overallBudget.toLocaleString()}
            </p>
            <p className="mt-2 text-center text-xs text-text-soft">
              {guidedMode === "home"
                ? `Decor allocation Rs. ${guidedBudgetCaps.decor.toLocaleString()} and catering allocation Rs. ${guidedBudgetCaps.catering.toLocaleString()}.`
                : `Venue allocation Rs. ${guidedBudgetCaps.venue.toLocaleString()}, decor allocation Rs. ${guidedBudgetCaps.decor.toLocaleString()}, and catering allocation Rs. ${guidedBudgetCaps.catering.toLocaleString()}.`}
            </p>
            <button
              onClick={confirmGuidedBudget}
              className="btn-primary w-full mt-5"
            >
              Apply Overall Budget
            </button>
          </div>
        )}
        {guidedStep === "venue-choice" && (
          <div className={cardClass}>
            <h3 className="mb-2 text-center font-berkshire text-2xl text-text-dark">
              Choose Your Venue Option
            </h3>
            <p className="mb-5 text-center text-sm text-text-soft">
              Select how you would like to arrange your venue.
            </p>
            <VenueChoiceOptions />
          </div>
        )}
        {guidedStep === "venue" && (
          <div className={cardClass}>
            <h3 className="font-berkshire text-2xl text-text-dark text-center mb-5">
              Venue
            </h3>
            {!guidedVenueChoice ? (
              <VenueChoiceOptions />
            ) : guidedVenueChoice === "owned" ? (
              <div className="space-y-4">
                <input value={guidedVenueDetails.name} onChange={(event) => setGuidedVenueDetails(current => ({ ...current, name: event.target.value }))} placeholder="Venue name" className="w-full p-3 bg-white/50 border-4 border-maroon/20 rounded-xl focus:border-gold focus:outline-none text-text-dark" />
                <div className="relative">
                  <textarea value={guidedVenueDetails.address} onChange={(event) => { setGuidedVenueAddress(event.target.value); setGuidedVenueDetails(current => ({ ...current, address: event.target.value })); }} placeholder="Complete venue address" rows="3" className="w-full resize-none p-3 bg-white/50 border-4 border-maroon/20 rounded-xl focus:border-gold focus:outline-none text-text-dark" />
                  <button onClick={() => recordGuidedInput((value) => { setGuidedVenueAddress(value); setGuidedVenueDetails(current => ({ ...current, address: value })); })} className="absolute right-3 bottom-3 text-gold"><FaMicrophone /></button>
                </div>
                <input value={guidedVenueDetails.city} onChange={(event) => setGuidedVenueDetails(current => ({ ...current, city: event.target.value }))} placeholder="City" className="w-full p-3 bg-white/50 border-4 border-maroon/20 rounded-xl focus:border-gold focus:outline-none text-text-dark" />
                <input value={guidedVenueDetails.landmark} onChange={(event) => setGuidedVenueDetails(current => ({ ...current, landmark: event.target.value }))} placeholder="Landmark or additional instructions (optional)" className="w-full p-3 bg-white/50 border-4 border-maroon/20 rounded-xl focus:border-gold focus:outline-none text-text-dark" />
                <button
                  onClick={proceedWithAddress}
                  className="btn-primary w-full"
                >
                  Confirm Venue
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="relative">
                  <textarea
                    value={guidedVenuePrompt}
                    onChange={(e) => updateGuidedVenuePrompt(e.target.value)}
                    placeholder={`I need an elegant ${guidedEvent} venue for around ${getGuidedGuestCount()} guests.`}
                    className="w-full p-3 bg-white/50 border-4 border-maroon/20 rounded-xl focus:border-gold focus:outline-none text-text-dark resize-none"
                    rows="3"
                  />
                  <button
                    onClick={() => recordGuidedInput(updateGuidedVenuePrompt)}
                    className="absolute right-3 bottom-3 text-gold"
                  >
                    <FaMicrophone />
                  </button>
                </div>
                <input
                  type="range"
                  min="0"
                  max={Math.max(
                    0,
                    overallBudget - decorBudget - cateringBudget,
                  )}
                  step="5000"
                  value={venueBudget}
                  onChange={(e) =>
                    handleVenueBudgetChange(Number(e.target.value))
                  }
                  className="w-full accent-gold"
                />
                <p className="text-sm text-text-soft text-center">
                  Venue Budget: Rs. {venueBudget.toLocaleString()} for {getGuidedGuestCount()} guests
                </p>
                <button
                  onClick={generateGuidedVenues}
                  disabled={isLoadingVenues}
                  className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isLoadingVenues ? "Generating..." : "Generate Suggestions"}
                </button>
                {isLoadingVenues && (
                  <div className="space-y-3">
                    {[0, 1, 2].map(index => (
                      <PlannerSuggestionSkeleton key={index} index={index} />
                    ))}
                  </div>
                )}
                {guidedVenueSuggestions.map((venue, index) => (
                  <div
                    key={venue.id || `${venue.name}-${index}`}
                    className="p-4 bg-white/50 rounded-xl border-2 border-maroon/20"
                  >
                    <h4 className="font-semibold text-text-dark">
                      {venue.name}
                    </h4>
                    <p className="mt-1 text-xs text-text-soft">
                      {venue.description}
                    </p>
                    <p className="mt-1 text-xs text-text-soft">
                      Suitable for {getGuidedGuestCount()} guests · Capacity {venue.capacity} · {venue.location}
                    </p>
                    <p className="mt-1 text-sm text-maroon font-bold">
                      Rs. {Number(venue.price || 0).toLocaleString()}
                    </p>
                    <button
                      onClick={() => selectGuidedVenue(venue)}
                      className="mt-2 px-3 py-1 bg-gold text-[#2D1B3D] rounded-full text-xs font-semibold"
                    >
                      Select
                    </button>
                  </div>
                ))}
                {guidedVenueSuggestions.length > 0 && (
                  <button
                    onClick={generateGuidedVenues}
                    className="w-full py-2 text-text-dark border-2 border-maroon/20 rounded-full font-semibold"
                  >
                    Suggest Another Venue
                  </button>
                )}
              </div>
            )}
          </div>
        )}
        {guidedStep === "decor" && (
          <div className={cardClass}>
            <h3 className="font-berkshire text-2xl text-text-dark text-center mb-5">
              Decor
            </h3>
            <div className="relative">
              <textarea
                value={guidedDecorPrompt}
                onChange={(e) => setGuidedDecorPrompt(e.target.value)}
                placeholder="Describe your decoration idea or the changes you want"
                className="w-full p-3 bg-white/50 border-4 border-maroon/20 rounded-xl focus:border-gold focus:outline-none text-text-dark resize-none"
                rows="3"
              />
              <button
                onClick={() => recordGuidedInput(setGuidedDecorPrompt)}
                className="absolute right-3 bottom-3 text-gold"
              >
                <FaMicrophone />
              </button>
            </div>
            <div className="flex gap-3 mt-3">
              <button
                onClick={() => guidedFileInputRef.current?.click()}
                className="flex-1 py-2 border-2 border-maroon/20 rounded-full text-text-dark font-semibold flex justify-center items-center gap-2"
              >
                <FaUpload /> Reference Image
              </button>
              <button
                onClick={generateGuidedDecor}
                disabled={isGeneratingImage}
                className="flex-1 btn-primary disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {isGeneratingImage ? "Generating..." : "Generate"}
              </button>
            </div>
            <input
              ref={guidedFileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleGuidedReferenceUpload}
            />
            {guidedDecorReference && (
              <div className="mt-4 p-3 bg-white/50 rounded-xl border-2 border-gold/30">
                <img
                  onClick={() => setImageLightbox(guidedDecorReference)}
                  src={guidedDecorReference}
                  alt="Reference decor"
                  className="w-full h-40 object-cover rounded-lg cursor-pointer"
                />
                <p className="text-sm text-green-600 mt-2 flex items-center gap-2">
                  <FaCheckCircle /> Reference image uploaded successfully
                </p>
              </div>
            )}
            {isGeneratingImage && !decorData && (
              <div className="mt-4 overflow-hidden rounded-xl border-2 border-gold/30 bg-white/60 p-3">
                <PlannerImageSkeleton label="Creating your decor..." />
              </div>
            )}
            {decorData && (
              <div className="mt-4 p-4 bg-white/50 rounded-xl border-2 border-gold/30">
                <div className="relative grid aspect-[4/3] min-h-[260px] w-full place-items-center overflow-hidden rounded-lg bg-white/70">
                  {isGeneratingImage ? <PlannerImageSkeleton label="Refreshing your decor..." /> : decorData.image && !guidedDecorImageError ? <img
                    onClick={() => setImageLightbox(decorData.image)}
                    onError={() => setGuidedDecorImageError(true)}
                    src={decorData.image}
                    alt="Generated decor"
                    className="h-full w-full cursor-pointer object-contain"
                  /> : <div className="p-6 text-center text-sm text-text-soft">
                    The decor image could not be displayed. Generate again or adjust the prompt.
                  </div>}
                </div>
                <h4 className="font-semibold text-text-dark mt-3">
                  {decorData.theme}
                </h4>
                <p className="text-sm text-text-soft">
                  {decorData.description}
                </p>
                <p className="text-sm text-maroon font-bold">
                  Rs. {decorData.price.toLocaleString()}
                </p>
                <div className="flex gap-3 mt-3">
                  <button
                    onClick={generateGuidedDecor}
                    disabled={isGeneratingImage}
                    className="flex-1 py-2 border-2 border-maroon/20 rounded-full font-semibold disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {isGeneratingImage ? "Generating..." : "Generate Again"}
                  </button>
                  <button
                    onClick={selectGuidedDecor}
                    className="flex-1 btn-primary"
                  >
                    Select
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
        {guidedStep === "catering-question" && (
          <div className={cardClass}>
            <img
              src="/images/event-planner-genie.png"
              alt="Genie"
              className="w-40 h-40 object-cover object-top rounded-xl mx-auto border-2 border-gold/30"
            />
            <h3 className="font-berkshire text-2xl text-text-dark text-center mt-4">
              Do you also need catering for your event?
            </h3>
            <div className="grid grid-cols-2 gap-4 mt-5">
              <button
                onClick={() => setGuidedStep("catering")}
                className="btn-primary"
              >
                Yes
              </button>
              <button
                onClick={() => setGuidedStep("summary")}
                className="py-3 rounded-full border-2 border-maroon/20 text-text-dark font-semibold"
              >
                No
              </button>
            </div>
          </div>
        )}
        {guidedStep === "catering" && (
          <div className={cardClass}>
            <h3 className="font-berkshire text-2xl text-text-dark text-center mb-5">
              Catering
            </h3>
            <div className="relative">
              <textarea
                value={guidedCateringPrompt}
                onChange={(e) => updateGuidedCateringPrompt(e.target.value)}
                placeholder="Describe cuisine, BBQ, desserts, drinks, and guest requirements"
                className="w-full p-3 bg-white/50 border-4 border-maroon/20 rounded-xl focus:border-gold focus:outline-none text-text-dark resize-none"
                rows="3"
              />
              <button
                onClick={() => recordGuidedInput(updateGuidedCateringPrompt)}
                className="absolute right-3 bottom-3 text-gold"
              >
                <FaMicrophone />
              </button>
            </div>
            <input
              type="range"
              min="0"
              max={Math.max(0, overallBudget - venueBudget - decorBudget)}
              step="5000"
              value={cateringBudget}
              onChange={(e) =>
                handleCateringBudgetChange(Number(e.target.value))
              }
              className="mt-3 w-full accent-gold"
            />
            <p className="text-center text-sm text-text-soft">
              Catering Budget: Rs. {cateringBudget.toLocaleString()} for {getGuidedGuestCount()} guests
            </p>
            <button
              onClick={generateGuidedCatering}
              disabled={isLoadingCatering}
              className="btn-primary w-full mt-3 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoadingCatering
                ? "Generating..."
                : "Generate Catering Suggestions"}
            </button>
            {isLoadingCatering && (
              <div className="mt-3 space-y-3">
                {[0, 1, 2].map(index => (
                  <PlannerSuggestionSkeleton key={index} index={index} />
                ))}
              </div>
            )}
            {guidedError && (
              <p className="mt-3 text-center text-sm text-red-600">
                {guidedError}
              </p>
            )}
            {guidedCateringSuggestions.map((item, index) => (
              <div
                key={item.id || `${item.name}-${index}`}
                className="mt-3 p-4 bg-white/50 rounded-xl border-2 border-maroon/20"
              >
                <h4 className="font-semibold text-text-dark">{item.name}</h4>
                <p className="text-sm text-text-soft">{item.description}</p>
                <p className="text-xs text-text-soft mt-1">
                  {item.items?.join(" · ")}
                </p>
                <p className="text-sm text-maroon font-bold mt-1">
                  Rs. {Number(item.totalPrice || 0).toLocaleString()}
                </p>
                <p className="mt-1 text-xs text-text-soft">
                  For {getGuidedGuestCount()} guests at Rs. {Number(item.pricePerPlate || 0).toLocaleString()} per guest
                </p>
                <button
                  onClick={() => selectGuidedCatering(item)}
                  className="mt-2 px-3 py-1 bg-gold text-[#2D1B3D] rounded-full text-xs font-semibold"
                >
                  Select
                </button>
              </div>
            ))}
            {guidedCateringSuggestions.length > 0 && (
              <button
                onClick={generateGuidedCatering}
                className="w-full py-2 mt-3 text-text-dark border-2 border-maroon/20 rounded-full font-semibold"
              >
                Generate Another Package
              </button>
            )}
          </div>
        )}
        {guidedStep === "summary" && (
          <div className={cardClass}>
            <h3 className="font-berkshire text-2xl text-text-dark text-center mb-5">
              Planned Summary
            </h3>
            <SummaryVenue />
            <div className="p-4 bg-white/50 rounded-xl mb-3">
              <img
                onClick={() => setImageLightbox(decorData?.image)}
                src={decorData?.image}
                alt="Decor"
                className="w-full h-40 object-cover rounded-lg mb-3 cursor-pointer"
              />
              <h4 className="font-semibold text-text-dark">
                Decor: {decorData?.theme}
              </h4>
              <p className="text-sm text-text-soft">{decorData?.description}</p>
              <p className="text-sm text-maroon font-bold">
                Rs. {(decorData?.price || 0).toLocaleString()}
              </p>
            </div>
            {cateringData && (
              <div className="p-4 bg-white/50 rounded-xl mb-3">
                <h4 className="font-semibold text-text-dark">
                  Catering: {cateringData.name}
                </h4>
                <p className="text-sm text-text-soft">
                  {cateringData.items?.join(" · ")}
                </p>
                <p className="text-sm text-maroon font-bold">
                  Rs. {(cateringData.totalPrice || 0).toLocaleString()}
                </p>
              </div>
            )}
            <div className="flex justify-between border-t-2 border-gold/30 pt-3 font-bold text-text-dark">
              <span>Grand Total</span>
              <span className="text-maroon">
                Rs. {guidedPlanTotal.toLocaleString()}
              </span>
            </div>
            <p
              className={`mt-2 text-sm ${guidedBudgetRemaining < 0 ? "text-red-600" : "text-text-soft"}`}
            >
              {guidedBudgetRemaining < 0
                ? `Over overall budget by Rs. ${Math.abs(guidedBudgetRemaining).toLocaleString()}`
                : `Remaining overall budget: Rs. ${guidedBudgetRemaining.toLocaleString()}`}
            </p>
            <button
              onClick={downloadInvoice}
              className="w-full py-3 mt-5 border-2 border-maroon/20 rounded-full font-semibold text-text-dark"
            >
              Download Invoice
            </button>
            <button
              onClick={() => {
                if (guidedPlanTotal > overallBudget)
                  return toast.error(
                    "Your selected items exceed the overall event budget. Adjust the relevant section budget first.",
                  );
                setIsPlannedClicked(true);
                setShowSaveDialog(true);
              }}
              className="btn-primary w-full mt-3 flex justify-center items-center gap-2"
            >
              <FaThumbsUp /> I Planned My Event
            </button>
            <button
              onClick={resetGuidedPlan}
              className="w-full py-2 mt-3 text-text-dark border-2 border-maroon/20 rounded-full font-semibold"
            >
              Discard Plan
            </button>
          </div>
        )}
      </div>
    );
  };
  const GenieTransition = () => {
    return (
      <AnimatePresence>
        {showGenieTransition && (
          <motion.div
            initial={{
              opacity: 0,
            }}
            animate={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-lg flex items-center justify-center"
          >
            <motion.div
              initial={{
                scale: 0.96,
                opacity: 0,
              }}
              animate={{
                scale: 1,
                opacity: 1,
              }}
              exit={{
                scale: 0.98,
                opacity: 0,
              }}
              transition={{
                duration: 0.5,
                ease: "easeOut",
              }}
              className="text-center max-w-md mx-4"
            >
              <motion.div
                animate={{
                  opacity: [0.9, 1, 0.9],
                }}
                transition={{
                  duration: 3.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="text-8xl mb-6 relative"
              >
                🧞
                {[...Array(12)].map((_, i) => (
                  <motion.div
                    key={i}
                    className="absolute w-2 h-2 bg-gold rounded-full"
                    style={{
                      left: `${(i * 17 + 9) % 100}%`,
                      top: `${(i * 29 + 11) % 100}%`,
                    }}
                    animate={{
                      scale: [0, 1.5, 0],
                      opacity: [0, 1, 0],
                      y: [0, -18 - (i % 4) * 5, -28],
                      x: [0, (i % 2 ? 1 : -1) * (8 + (i % 3) * 4), 0],
                    }}
                    transition={{
                      duration: 3 + (i % 2) * 0.5,
                      repeat: Infinity,
                      delay: i * 0.12,
                    }}
                  />
                ))}
              </motion.div>

              <motion.div
                className="w-32 h-32 rounded-full border-4 border-gold/30 mx-auto mb-6"
                animate={{
                  scale: [1, 1.2, 1],
                  opacity: [0.3, 0.8, 0.3],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
              />

              <motion.div
                initial={{
                  width: 0,
                }}
                animate={{
                  width: "100%",
                }}
                transition={{
                  duration: 2.5,
                }}
                className="h-1 bg-gradient-to-r from-gold via-maroon to-gold rounded-full mx-auto max-w-xs mb-4"
              />

              <p className="text-gold text-xl font-medium animate-pulse">
                {genieMessage || "✨ Making your wish come true..."}
              </p>

              <div className="flex justify-center gap-2 mt-4">
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    animate={{
                      y: [0, -10, 0],
                    }}
                    transition={{
                      duration: 0.6,
                      repeat: Infinity,
                      delay: i * 0.2,
                    }}
                    className="w-3 h-3 bg-gold rounded-full"
                  />
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    );
  };
  const FinalSummary = () => {
    const totalBudget =
      (venueData?.price || 0) +
      (decorData?.price || 0) +
      (cateringData?.totalPrice || 0);
    return (
      <motion.div
        initial={{
          opacity: 0,
          y: 30,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        className="glass-card p-6 border-4 border-gold/30 mb-8"
      >
        <h3 className="font-berkshire text-2xl text-text-dark text-center mb-6">
          🎉 Your Event Summary
        </h3>

        {venueData && (
          <div className="flex gap-4 p-4 bg-white/50 rounded-xl mb-4">
            <img
              src={
                venueData.images?.[0] ||
                "https://placehold.co/100x100/D4AF37/FFFFFF?text=Venue"
              }
              alt={venueData.name}
              className="w-24 h-24 rounded-lg object-cover"
              onError={(e) =>
                (e.target.src =
                  "https://placehold.co/100x100/D4AF37/FFFFFF?text=Venue")
              }
            />
            <div>
              <h4 className="font-semibold text-text-dark">
                📍 {venueData.name}
              </h4>
              <p className="text-sm text-text-soft">
                {venueData.address || venueData.location || userCity}
              </p>
              <p className="text-sm text-text-soft">
                👥 Capacity: {venueData.capacity || "N/A"} guests
              </p>
              <p className="text-sm text-maroon font-bold">
                ₹{(venueData.price || 0).toLocaleString()}
              </p>
            </div>
          </div>
        )}

        {decorData && (
          <div className="flex gap-4 p-4 bg-white/50 rounded-xl mb-4">
            <img
              src={
                decorData.image ||
                "https://placehold.co/100x100/D4AF37/FFFFFF?text=Decor"
              }
              alt="Decor"
              className="w-24 h-24 rounded-lg object-cover"
              onError={(e) =>
                (e.target.src =
                  "https://placehold.co/100x100/D4AF37/FFFFFF?text=Decor")
              }
            />
            <div>
              <h4 className="font-semibold text-text-dark">
                🎨 {decorData.theme}
              </h4>
              <p className="text-sm text-text-soft">
                Colors: {decorData.colors?.join(", ")}
              </p>
              <div className="flex flex-wrap gap-1 mt-1">
                {decorData.elements?.map((el, i) => (
                  <span
                    key={i}
                    className="text-xs bg-gold/10 px-2 py-0.5 rounded-full text-text-soft"
                  >
                    ✨ {el}
                  </span>
                ))}
              </div>
              <p className="text-sm text-text-soft">{decorData.description}</p>
              <p className="text-sm text-maroon font-bold">
                ₹{(decorData.price || 80000).toLocaleString()}
              </p>
            </div>
          </div>
        )}

        {cateringData && (
          <div className="p-4 bg-white/50 rounded-xl mb-4">
            <h4 className="font-semibold text-text-dark">
              🍽️ {cateringData.name || "Catering"}
            </h4>
            <p className="text-sm text-text-soft">{cateringData.description}</p>
            {cateringData.items && (
              <div className="flex flex-wrap gap-2 mt-2">
                {cateringData.items.map((item, i) => (
                  <span
                    key={i}
                    className="text-xs bg-maroon/10 px-2 py-0.5 rounded-full text-text-soft"
                  >
                    🍴 {item}
                  </span>
                ))}
              </div>
            )}
            <p className="text-sm text-maroon font-bold mt-1">
              ₹{(cateringData.totalPrice || 0).toLocaleString()}
            </p>
          </div>
        )}

        <div className="pt-3 border-t-2 border-gold-light flex justify-between font-bold">
          <span className="text-lg">Total Budget</span>
          <span className="text-maroon text-2xl">
            ₹{totalBudget.toLocaleString()}
          </span>
        </div>

        <div className="mt-4 flex flex-wrap gap-3">
          <motion.button
            onClick={handlePlannedMyEvent}
            whileHover={{
              scale: 1.02,
            }}
            whileTap={{
              scale: 0.98,
            }}
            className="flex-1 py-3 bg-gradient-to-r from-gold to-gold-soft text-[#2D1B3D] rounded-full font-semibold flex items-center justify-center gap-2 shadow-lg shadow-gold/30 border-2 border-gold"
          >
            <FaThumbsUp className="w-4 h-4" />
            🎉 I Planned My Event
          </motion.button>
          <motion.button
            onClick={() => {
              setCurrentStep("catering");
              setIsCateringSelected(false);
              toast.info("🔄 Let's review your catering");
            }}
            whileHover={{
              scale: 1.02,
            }}
            whileTap={{
              scale: 0.98,
            }}
            className="flex-1 py-3 bg-white/50 text-text-dark border-2 border-maroon/20 rounded-full font-semibold"
          >
            🔄 Back
          </motion.button>
        </div>
      </motion.div>
    );
  };
  const handlePackViewDetails = (pack) => {
    setSelectedDiscountedPack(pack);
    setPackGuestCount(Math.min(guestCount || 50, pack.maxGuests || 100));
    setPackGuestInput(
      Math.min(guestCount || 50, pack.maxGuests || 100).toString(),
    );
    setPackGuestError("");
    setShowPackModal(true);
  };
  const handlePackGuestChange = (e) => {
    const val = e.target.value;
    setPackGuestInput(val);
    const num = parseInt(val);
    if (!isNaN(num) && num > 0) {
      if (num > (selectedDiscountedPack?.maxGuests || 200)) {
        setPackGuestError(
          `⚠ This package supports up to ${selectedDiscountedPack?.maxGuests || 200} guests. Please choose another package or reduce the guest count.`,
        );
      } else {
        setPackGuestError("✓ Great! This package is perfect for your event.");
        setPackGuestCount(num);
      }
    } else {
      setPackGuestError("");
    }
  };
  const handleSelectPack = () => {
    if (!selectedDiscountedPack) return;
    const pack = selectedDiscountedPack;
    const price = pack.price || 50000;
    const service = {
      id: pack.id,
      name: pack.name,
      price: price,
      category: "discounted-pack",
      selectedPrice: price,
      description: `${pack.description || ""} - ${pack.badge || ""}`,
      includes: pack.includes || [],
      badge: pack.badge,
      icon: "🎁",
      maxGuests: pack.maxGuests || 100,
      guestCount: packGuestCount,
      duration: pack.duration || "6 Hours",
    };
    setSelectedServices((prev) => {
      const filtered = prev.filter((s) => s.category !== "discounted-pack");
      return [...filtered, service];
    });
    setShowPackModal(false);
    toast.success(`🎉 ${pack.name} added to your plan!`);
  };
  const handleCustomConfirm = () => {
    if (customDecor.trim() && customMenu.trim()) {
      setHomeDecorationType(customDecor);
      setHomeMenuType(customMenu);
      setUseAISuggestions(false);
      setCustomConfirmed(true);
      setSelectedAIOption("custom");
      setShowCustomModal(false);
      const currentGuests = homeGuestCount || guestCount || 200;
      const decorPrice = getHomeDecorPriceByGuestCount(currentGuests);
      const menuPricePerPlate = 1800;
      const menuTotalPrice = menuPricePerPlate * currentGuests;
      setSelectedServices((prev) => {
        const filtered = prev.filter(
          (s) =>
            s.category !== "home-decor-ai" &&
            s.category !== "home-menu-ai" &&
            s.category !== "home-decor-custom" &&
            s.category !== "home-menu-custom",
        );
        const decorService = {
          id: "custom-decor-" + Date.now(),
          name: `🎨 ${customDecor}`,
          price: decorPrice,
          category: "home-decor-custom",
          selectedPrice: decorPrice,
          description: `Custom decoration for ${currentGuests} guests`,
        };
        const menuService = {
          id: "custom-menu-" + Date.now(),
          name: `🍽️ ${customMenu}`,
          price: menuTotalPrice,
          category: "home-menu-custom",
          selectedPrice: menuTotalPrice,
          description: `Custom menu for ${currentGuests} guests (₹${menuPricePerPlate}/plate)`,
        };
        return [...filtered, decorService, menuService];
      });
      toast.success(
        `✅ Custom decor (₹${decorPrice.toLocaleString()}) & menu (₹${menuTotalPrice.toLocaleString()}) saved!`,
      );
      const suggestions = `🎨 Decoration: ${customDecor} (₹${decorPrice.toLocaleString()})\n🍽️ Menu: ${customMenu} (₹${menuTotalPrice.toLocaleString()})\n\n💡 You customized your own plan for ${currentGuests} guests!`;
      setHomeSuggestions(suggestions);
      setHomeTypingComplete(false);
      setHomeSuggestionTyping("");
    } else {
      toast.error("Please fill in both fields");
    }
  };
  const startDemo = useCallback(() => {
    setSelectedServices([]);
    setCounterValue(0);
    setShowSuggestions(false);
    setPlanComplete(false);
    setAiResponse("");
    setTypingAI("");
    setAiTypingComplete(false);
    setMagicComplete(false);
    setShowCreateButton(false);
    setToastShown(false);
    setDemoToastShown(false);
    setIsHomeEvent(false);
    setSelectedHomeAreas([]);
    setIsDiscarded(false);
    setIsGenerating(false);
    setIsUserMode(false);
    setHomeAreaSelected(false);
    setHomeSuggestions("");
    setHomeSuggestionTyping("");
    setHomeTypingComplete(false);
    setUseAISuggestions(true);
    setCustomConfirmed(false);
    setSelectedAIOption(null);
    setShowDiscountedPacks(false);
    setSelectedDiscountedPack(null);
    setShowPackModal(false);
    setCelebrationMenuToggle(false);
    setCelebrationGuestCount(50);
    setCelebrationGuestInput("50");
    setCelebrationLoading(false);
    setCelebrationPackagesRevealed(false);
    setGiftIconClicked(false);
    setHomeGiftIconClicked(false);
    setGeneratedImage(null);
    setAiDecorSuggestions([]);
    setAiVenueSuggestions([]);
    setAiCateringSuggestions([]);
    setAiEventData(null);
    setImageAnalysisResult(null);
    setPlanningMode(null);
    setCurrentStep("mode-select");
    setVenueOption(null);
    setVenueData(null);
    setDecorData(null);
    setCateringData(null);
    setShowGenieTransition(false);
    setIsVenueSelected(false);
    setIsDecorSelected(false);
    setIsCateringSelected(false);
    setVenueInputText("");
    setCateringInputText("");
    setCateringOption(null);
    setShowDecorActions(false);
    setIsMagicActive(true);
    setTimeout(() => {
      setShowGenieBubble(false);
      setTimeout(() => {
        setMagicStep(1);
        const text = "Royal Mehendi for 200 guests";
        let index = 0;
        if (inputRef.current) {
          inputRef.current.focus();
        }
        const interval = setInterval(() => {
          if (index < text.length) {
            setDescription(text.slice(0, index + 1));
            index++;
          } else {
            clearInterval(interval);
            setTimeout(() => {
              const detected = detectEventType(description);
              setDetectedEvent(detected);
              const guestMatch = description.match(
                /\b(\d+)\s*(logon|guests|people|log)\b/i,
              );
              if (guestMatch) setGuestCount(parseInt(guestMatch[1]));
              setShowDemoPrompts(false);
              setTimeout(() => {
                setShowGenieBubble(false);
                setBudgetAutoSlide(true);
                const targetBudget = 500000;
                const steps = 10;
                const increment = targetBudget / steps;
                let current = 100000;
                let stepCount = 0;
                const slideInterval = setInterval(() => {
                  stepCount++;
                  current = Math.min(current + increment, targetBudget);
                  setBudget(Math.floor(current));
                  if (stepCount >= steps) {
                    clearInterval(slideInterval);
                    setBudgetAutoSlide(false);
                    setShowGenieBubble(false);
                    const eventName = detected.name;
                    const displayGuests = guestCount || 200;
                    if (detected.type === "home-event") {
                      const areaNames = Object.keys(plannerDatabase.homeDecor)
                        .map((key) => plannerDatabase.homeDecor[key].name)
                        .join(", ");
                      const fullText = `🤖 I detect a ${eventName} at HOME for ${displayGuests} guests.\n📍 Location: ${userCity}, ${userCountry}\n🏠 Venue Type: Home Event\n\n✨ Available Decoration Areas:\n${areaNames}\n\n💡 Select areas below to see packages based on your guest count.`;
                      setAiResponse(fullText);
                      setAiTypingComplete(true);
                      setShowSuggestions(true);
                    } else {
                      const venues = getVenuesByCity(userCity);
                      const decor = getDecorByCity();
                      const catering = getCateringByCity();
                      const venueName = venues[0]?.name || "Garden Palace";
                      const decorName = decor[0]?.name || "Royal Gold Theme";
                      const cateringName =
                        catering[0]?.name || "Premium Buffet";
                      const fullText = `🤖 I recommend for ${userCity}, ${userCountry}:\n📍 Venue: ${venueName}\n🎨 Decor: ${decorName}\n🍽️ Catering: ${cateringName}\n✨ For your ${eventName} event with ${displayGuests} guests.`;
                      let idx = 0;
                      setTypingAI("");
                      const typeInterval = setInterval(() => {
                        if (idx < fullText.length) {
                          setTypingAI(fullText.slice(0, idx + 1));
                          idx++;
                        } else {
                          clearInterval(typeInterval);
                          setAiResponse(fullText);
                          setAiTypingComplete(true);
                          setTimeout(() => {
                            setIsThinking(true);
                            setTimeout(() => {
                              setIsThinking(false);
                              setShowSuggestions(true);
                              const filteredVenues = filterByBudget(
                                venues,
                                targetBudget,
                              );
                              const filteredDecor = filterByBudget(
                                decor,
                                targetBudget,
                              );
                              const filteredCatering = filterByBudget(
                                catering,
                                targetBudget,
                              );
                              setSelectedServices([]);
                              setCounterValue(0);
                              setIsGenerating(false);
                              setShowConfetti(true);
                              setTimeout(() => setShowConfetti(false), 5000);
                              if (!toastShown) {
                                setToastShown(true);
                              }
                            }, 2000);
                          }, 1000);
                        }
                      }, 40);
                    }
                  }
                }, 350);
              }, 2000);
            }, 1500);
          }
        }, 80);
      }, 1000);
    }, 2500);
  }, [description, guestCount, demoToastShown, userCity, userCountry]);
  useEffect(() => {
    const demoSeen = localStorage.getItem("wishgenie_demo_seen");
    if (!isMagicActive && !description && !demoSeen) {
      startDemo();
    }
  }, [isMagicActive, description, startDemo]);
  const handleGeneratePlan = useCallback(async () => {
    if (
      !description ||
      description.trim() === "" ||
      description.trim().length === 0
    ) {
      toast.error("Please describe your event!");
      return;
    }
    setIsUserMode(true);
    setIsGenerating(true);
    setIsDiscarded(false);
    try {
      const aiResult = await understandEventWithAI(description);
      const detected = detectEventType(description);
      const eventData = {
        ...detected,
        ...aiResult,
        city: aiResult?.city || userCity,
        guestCount: aiResult?.guestCount || guestCount,
        budget: aiResult?.budget || budget,
        theme: aiResult?.theme || null,
        isHomeEvent: aiResult?.isHomeEvent || detected.isHome || false,
      };
      setDetectedEvent(detected);
      setIsHomeEvent(eventData.isHomeEvent);
      if (eventData.guestCount) {
        setGuestCount(eventData.guestCount);
        setHomeGuestCount(eventData.guestCount);
        setHomeGuestCountInput(eventData.guestCount.toString());
      }
      if (eventData.budget) {
        setBudget(eventData.budget);
      }
      setShowDemoPrompts(false);
      setSelectedHomeAreas([]);
      setSelectedServices([]);
      setCounterValue(0);
      setHomeAreaSelected(false);
      setHomeDecorationType("");
      setHomeMenuType("");
      setHomeSuggestions("");
      setHomeSuggestionTyping("");
      setHomeTypingComplete(false);
      setUseAISuggestions(true);
      setCustomConfirmed(false);
      setSelectedAIOption(null);
      setAiDecor("");
      setAiMenu("");
      setShowDiscountedPacks(false);
      setSelectedDiscountedPack(null);
      setShowPackModal(false);
      setCelebrationMenuToggle(false);
      setCelebrationGuestCount(50);
      setCelebrationGuestInput("50");
      setCelebrationLoading(false);
      setCelebrationPackagesRevealed(false);
      setGiftIconClicked(false);
      setHomeGiftIconClicked(false);
      setGeneratedImage(null);
      setPlanningMode(null);
      setCurrentStep("mode-select");
      setVenueOption(null);
      setVenueData(null);
      setDecorData(null);
      setCateringData(null);
      setShowGenieTransition(false);
      setIsVenueSelected(false);
      setIsDecorSelected(false);
      setIsCateringSelected(false);
      setVenueInputText("");
      setCateringInputText("");
      setCateringOption(null);
      setShowDecorActions(false);
      setShowGenieBubble(true);
      setGenieMessage(`🤖 AI is analyzing your event...`);
      setTimeout(() => {
        setShowGenieBubble(false);
        const eventName = detected.name;
        const displayGuests = eventData.guestCount || guestCount || 200;
        if (eventData.isHomeEvent || detected.type === "home-event") {
          const areaNames = Object.keys(plannerDatabase.homeDecor)
            .map((key) => plannerDatabase.homeDecor[key].name)
            .join(", ");
          const fullText = `🤖 I detect a ${eventName} at HOME for ${displayGuests} guests.\n📍 Location: ${eventData.city || userCity}, ${userCountry}\n🏠 Venue Type: Home Event\n\n✨ Available Decoration Areas:\n${areaNames}\n\n💡 Select areas below to see packages based on your guest count.`;
          setAiResponse(fullText);
          setAiTypingComplete(true);
          setShowSuggestions(true);
          setIsGenerating(false);
        } else {
          getAIVenueRecommendations(eventData).then((aiVenues) => {
            getAIDecorRecommendations(eventData).then((aiDecor) => {
              getAICateringSuggestions(eventData).then((aiCatering) => {
                const venues =
                  aiVenues.length > 0
                    ? aiVenues
                    : getVenuesByCity(eventData.city || userCity);
                const decor = aiDecor.length > 0 ? aiDecor : getDecorByCity();
                const catering =
                  aiCatering.length > 0 ? aiCatering : getCateringByCity();
                const venueName = venues[0]?.name || "Garden Palace";
                const decorName = decor[0]?.name || "Royal Gold Theme";
                const cateringName = catering[0]?.name || "Premium Buffet";
                const fullText = `🤖 AI recommends for ${eventData.city || userCity}, ${userCountry}:\n📍 Venue: ${venueName}\n🎨 Decor: ${decorName}\n🍽️ Catering: ${cateringName}\n✨ For your ${eventName} event with ${displayGuests} guests.\n\n${eventData.theme ? `🎨 Theme: ${eventData.theme}` : ""}`;
                let idx = 0;
                setTypingAI("");
                const typeInterval = setInterval(() => {
                  if (idx < fullText.length) {
                    setTypingAI(fullText.slice(0, idx + 1));
                    idx++;
                  } else {
                    clearInterval(typeInterval);
                    setAiResponse(fullText);
                    setAiTypingComplete(true);
                    setTimeout(() => {
                      setIsThinking(true);
                      setTimeout(() => {
                        setIsThinking(false);
                        setShowSuggestions(true);
                        const filteredVenues = filterByBudget(venues, budget);
                        const filteredDecor = filterByBudget(decor, budget);
                        const filteredCatering = filterByBudget(
                          catering,
                          budget,
                        );
                        setSelectedServices([]);
                        setCounterValue(0);
                        setIsGenerating(false);
                        setShowConfetti(true);
                        setTimeout(() => setShowConfetti(false), 5000);
                        if (!toastShown) {
                          setToastShown(true);
                          toast.success(
                            "✨ AI suggestions ready! Select services you like.",
                          );
                        }
                      }, 2000);
                    }, 1000);
                  }
                }, 40);
              });
            });
          });
        }
      }, 1500);
    } catch (error) {
      console.error("Generate Plan Error:", error);
      toast.error("Something went wrong. Please try again.");
      setIsGenerating(false);
    }
  }, [description, budget, guestCount, userCity, userCountry, toastShown]);
  const handleHomeAreaToggle = (areaKey) => {
    setHomeAreaSelected(true);
    const currentGuests = homeGuestCount || guestCount || 200;
    const areaData = plannerDatabase.homeDecor[areaKey];
    if (!areaData) return;
    const pkg = getPackageByGuestCount(areaData.packages, currentGuests);
    if (!pkg) return;
    const areaPrice = getHomeDecorPriceByArea(areaKey);
    setSelectedHomeAreas((prev) => {
      if (prev.includes(areaKey)) {
        return prev.filter((key) => key !== areaKey);
      } else {
        return [...prev, areaKey];
      }
    });
    setSelectedServices((prev) => {
      const filtered = prev.filter((s) => s.category !== "home-decor");
      const newServices = selectedHomeAreas.includes(areaKey)
        ? prev.filter((s) => s.id !== pkg.id)
        : [
            ...prev,
            {
              id: pkg.id,
              name: `${areaData.name} - ${pkg.name}`,
              price: areaPrice,
              category: "home-decor",
              selectedPrice: areaPrice,
              description: pkg.description,
              guests: pkg.guests,
              area: areaKey,
            },
          ];
      return newServices;
    });
    const isSelected = selectedHomeAreas.includes(areaKey);
    toast.success(
      isSelected
        ? `❌ ${areaData.name} removed`
        : `✅ ${areaData.name} added (₹${areaPrice.toLocaleString()})`,
    );
  };
  const handleHomeGuestCountChange = (e) => {
    const val = e.target.value;
    setHomeGuestCountInput(val);
    const num = parseInt(val);
    if (!isNaN(num) && num > 0) {
      setHomeGuestCount(num);
      setGuestCount(num);
      setCelebrationGuestCount(Math.min(num, 200));
      setCelebrationGuestInput(Math.min(num, 200).toString());
      setPackGuestCount(Math.min(num, 200));
      setPackGuestInput(Math.min(num, 200).toString());
      if (selectedHomeAreas.length > 0) {
        selectedHomeAreas.forEach((areaKey) => {
          const areaData = plannerDatabase.homeDecor[areaKey];
          if (!areaData) return;
          const pkg = getPackageByGuestCount(areaData.packages, num);
          if (!pkg) return;
          const areaPrice = getHomeDecorPriceByArea(areaKey);
          setSelectedServices((prev) => {
            const withoutOld = prev.filter((s) => s.area !== areaKey);
            return [
              ...withoutOld,
              {
                id: pkg.id + "-" + Date.now(),
                name: `${areaData.name} - ${pkg.name}`,
                price: areaPrice,
                category: "home-decor",
                selectedPrice: areaPrice,
                description: pkg.description,
                guests: pkg.guests,
                area: areaKey,
              },
            ];
          });
        });
      }
    }
  };
  const handleCancelPlan = () => {
    window.location.reload();
  };
  const handleCreateMyEvent = () => {
    setSparkleTrail(true);
    setShowCreateButton(false);
    setShowGenieBubble(false);
    setShowConfetti(false);
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }
      setSparkleTrail(false);
      setDescription("");
      setSelectedServices([]);
      setShowSuggestions(false);
      setCounterValue(0);
      setMagicComplete(false);
      setShowLines(false);
      setAiResponse("");
      setTypingAI("");
      setAiTypingComplete(false);
      setMagicStep(0);
      setIsMagicActive(false);
      setIsGenerating(false);
      setIsUserMode(false);
      setToastShown(false);
      setDemoToastShown(false);
      setPlanComplete(false);
      setShowDemoPrompts(true);
      setIsHomeEvent(false);
      setSelectedHomeAreas([]);
      setIsDiscarded(false);
      setHomeAreaSelected(false);
      setHomeDecorationType("");
      setHomeMenuType("");
      setHomeSuggestions("");
      setHomeSuggestionTyping("");
      setHomeTypingComplete(false);
      setHomeGuestCountInput("50");
      setHomeGuestCount(50);
      setPlanSaved(false);
      setUseAISuggestions(true);
      setCustomConfirmed(false);
      setSelectedAIOption(null);
      setShowCustomModal(false);
      setCustomDecor("");
      setCustomMenu("");
      setShowDiscountedPacks(false);
      setSelectedDiscountedPack(null);
      setShowPackModal(false);
      setCelebrationMenuToggle(false);
      setCelebrationGuestCount(50);
      setCelebrationGuestInput("50");
      setCelebrationLoading(false);
      setCelebrationPackagesRevealed(false);
      setGiftIconClicked(false);
      setHomeGiftIconClicked(false);
      setGeneratedImage(null);
      setAiDecorSuggestions([]);
      setAiVenueSuggestions([]);
      setAiCateringSuggestions([]);
      setAiEventData(null);
      setImageAnalysisResult(null);
      setPlanningMode(null);
      setCurrentStep("mode-select");
      setVenueOption(null);
      setVenueData(null);
      setDecorData(null);
      setCateringData(null);
      setShowGenieTransition(false);
      setIsVenueSelected(false);
      setIsDecorSelected(false);
      setIsCateringSelected(false);
      setVenueInputText("");
      setCateringInputText("");
      setCateringOption(null);
      setShowDecorActions(false);
    }, 1500);
  };
  const handleSelectService = (category, service) => {
    setSelectedServices((prev) => {
      const withoutCategory = prev.filter((item) => item.category !== category);
      let price = service.price;
      if (category === "catering")
        price = (service.price || 0) * (guestCount || 200);
      return [
        ...withoutCategory,
        {
          ...service,
          category,
          selectedPrice: price,
        },
      ];
    });
  };
  const handleRemoveSelected = (id, category) => {
    if (category === "home-decor") {
      setSelectedHomeAreas((prev) =>
        prev.filter((area) => {
          const service = selectedServices.find((s) => s.id === id);
          return service?.area !== area;
        }),
      );
    }
    setSelectedServices((prev) =>
      prev.filter((s) => !(s.id === id && s.category === category)),
    );
  };
  const handleBudgetChange = (val) => {
    setBudget(val);
    if (showSuggestions && detectedEvent && isUserMode) {
      setSelectedServices([]);
      setCounterValue(0);
      setPlanComplete(false);
    }
    if (val !== 100000) {
      setGiftIconClicked(false);
      setShowDiscountedPacks(false);
      setHomeGiftIconClicked(false);
    }
  };
  const handlePlannedMyEvent = () => {
    setIsPlannedClicked(true);
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 5000);
    setTimeout(() => {
      setShowSaveDialog(true);
    }, 2000);
  };
  const handleGiftIconClick = () => {
    setGiftIconClicked(true);
    setShowDiscountedPacks(true);
    toast.success("🎁 Genie's Discounted Packs unlocked!");
  };
  const handleHomeGiftIconClick = () => {
    setHomeGiftIconClicked(true);
    setCelebrationLoading(true);
    toast.success("🏠 Finding your perfect home packages...");
    setTimeout(() => {
      setCelebrationLoading(false);
      setCelebrationPackagesRevealed(true);
      toast.success("🎉 Home Celebration Packages ready!");
    }, 1500);
  };
  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadedImage(URL.createObjectURL(file));
    setShowImageUploader(true);
    const result = await analyzeInspirationImage(file);
    if (result) {
      setImageAnalysisResult(result);
      toast.success("✨ Image analyzed! Check the results below.");
    }
  };
  const handleGenerateDecorImage = async () => {
    if (!aiDecorSuggestions.length) {
      toast.error("Please get AI decor suggestions first!");
      return;
    }
    const decor = aiDecorSuggestions[0];
    const prompt =
      decor.imagePrompt ||
      `${decor.name} theme for ${detectedEvent?.name || "event"} with ${decor.colors?.join(" and ") || "gold"} colors. ${decor.description}. Realistic photography style.`;
    setImageGenerationPrompt(prompt);
    await generateDecorImage(prompt);
  };
  const handleSavePlan = async () => {
    try {
      const saved = await savePlan();
      if (!saved) return;
    } catch (error) {
      toast.error(error.message || "Could not save your plan.");
      return;
    }
    setShowSaveDialog(false);
    handleDiscardPlan(true);
    window.dispatchEvent(
      new CustomEvent("wishgenie:booking-prompt", {
        detail: {
          source: "Event Planner plan",
          onContinue: () => setShowPageDialog(true),
        },
      }),
    );
    isBlocking.current = false;
  };
  const handleDiscardPlan = (silent = false) => {
    setShowSaveDialog(false);
    setSelectedServices([]);
    setShowSuggestions(false);
    setCounterValue(0);
    setPlanComplete(false);
    setIsPlannedClicked(false);
    setShowDemoPrompts(true);
    setIsDiscarded(true);
    setIsUserMode(false);
    setIsGenerating(false);
    setToastShown(false);
    setAiResponse("");
    setTypingAI("");
    setAiTypingComplete(false);
    setDescription("");
    setHomeAreaSelected(false);
    setSelectedHomeAreas([]);
    setHomeDecorationType("");
    setHomeMenuType("");
    setHomeSuggestions("");
    setHomeSuggestionTyping("");
    setHomeTypingComplete(false);
    setUseAISuggestions(true);
    setCustomConfirmed(false);
    setSelectedAIOption(null);
    setShowDiscountedPacks(false);
    setSelectedDiscountedPack(null);
    setShowPackModal(false);
    setCelebrationMenuToggle(false);
    setCelebrationGuestCount(50);
    setCelebrationGuestInput("50");
    setCelebrationLoading(false);
    setCelebrationPackagesRevealed(false);
    setGiftIconClicked(false);
    setHomeGiftIconClicked(false);
    setGeneratedImage(null);
    setPlanningMode(null);
    setCurrentStep("mode-select");
    setVenueOption(null);
    setVenueData(null);
    setDecorData(null);
    setCateringData(null);
    setShowGenieTransition(false);
    setIsVenueSelected(false);
    setIsDecorSelected(false);
    setIsCateringSelected(false);
    setVenueInputText("");
    setCateringInputText("");
    setCateringOption(null);
    setShowDecorActions(false);
    resetGuidedPlan();
    isBlocking.current = false;
    if (!silent) toast.info("Plan discarded.");
  };
  const handlePageSelect = (path) => {
    setShowPageDialog(false);
    setPendingPath(null);
    setIsPlannedClicked(false);
    isBlocking.current = false;
    toast.success("✨ Plan saved to your order summary!");
    navigate(path);
  };
  const handleNext = () => {
    if (selectedServices.length === 0) {
      toast.error("Select at least one service!");
      return;
    }
    setShowSaveDialog(true);
    setPendingPath("/cake-builder");
  };
  const goToServices = () => {
    if (selectedServices.length === 0) {
      toast.error("Please select services first!");
      return;
    }
    setShowSaveDialog(true);
    setPendingPath("/services");
  };
  const venues = getVenuesByCity(userCity);
  const decor = getDecorByCity();
  const catering = getCateringByCity();
  const showSelectedServices = selectedServices.length > 0;
  const filteredVenues = filterByBudget(venues, budget);
  const filteredDecor = filterByBudget(decor, budget);
  const filteredCatering = filterByBudget(catering, budget);
  const displayGuests = isHomeEvent
    ? homeGuestCount || guestCount
    : guestCount || 200;
  const showGiftIcon =
    !isHomeEvent &&
    showSuggestions &&
    budget === 100000 &&
    !showDiscountedPacks &&
    !giftIconClicked;
  const showHomeGiftIcon =
    isHomeEvent &&
    showSuggestions &&
    budget <= 100000 &&
    !celebrationPackagesRevealed &&
    !homeGiftIconClicked &&
    !celebrationLoading;
  const displayServices = selectedServices.filter(
    (s) =>
      s.category === "home-decor" ||
      s.category === "home-decor-ai" ||
      s.category === "home-menu-ai" ||
      s.category === "home-decor-custom" ||
      s.category === "home-menu-custom" ||
      s.category === "venues" ||
      s.category === "decor" ||
      s.category === "catering" ||
      s.category === "discounted-pack" ||
      s.category === "celebration-package",
  );
  return (
    <div className="pt-24 pb-16 min-h-screen relative overflow-x-hidden">
      <GenieTransition />

      {}
      <AnimatePresence>
        {showCustomModal && (
          <motion.div
            initial={{
              opacity: 0,
            }}
            animate={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            className="fixed inset-0 z-[400] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{
                scale: 0.9,
                y: 30,
              }}
              animate={{
                scale: 1,
                y: 0,
              }}
              exit={{
                scale: 0.9,
                y: 30,
              }}
              className="bg-white/95 backdrop-blur-xl rounded-2xl p-8 max-w-md w-full border-4 border-gold/30 shadow-2xl"
            >
              <div className="text-center">
                <div className="text-5xl mb-4">🪄</div>
                <h3 className="font-berkshire text-2xl text-text-dark mb-2">
                  Plan Your Own Decor & Menu
                </h3>
                <p className="text-text-soft text-sm mb-6">
                  Tell us what you have in mind for your event!
                </p>

                <div className="space-y-4 text-left">
                  <div>
                    <label className="block text-text-dark font-semibold text-sm mb-1">
                      🎨 Decoration Theme
                    </label>
                    <input
                      type="text"
                      value={customDecor}
                      onChange={(e) => setCustomDecor(e.target.value)}
                      placeholder="e.g., Butterfly Decor, Fairy Lights & Floral Setup"
                      className="w-full p-3 bg-white/50 border-4 border-maroon/20 rounded-xl focus:border-gold focus:outline-none transition-all duration-300 text-text-dark"
                    />
                  </div>
                  <div>
                    <label className="block text-text-dark font-semibold text-sm mb-1">
                      🍽️ Menu Plan
                    </label>
                    <input
                      type="text"
                      value={customMenu}
                      onChange={(e) => setCustomMenu(e.target.value)}
                      placeholder="e.g., BBQ Buffet, Buffet with BBQ & Desserts"
                      className="w-full p-3 bg-white/50 border-4 border-maroon/20 rounded-xl focus:border-gold focus:outline-none transition-all duration-300 text-text-dark"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-3 mt-6">
                  <motion.button
                    onClick={handleCustomConfirm}
                    whileHover={{
                      scale: 1.02,
                    }}
                    whileTap={{
                      scale: 0.98,
                    }}
                    className="px-6 py-3 bg-gradient-to-r from-gold to-gold-soft text-[#2D1B3D] rounded-full font-semibold flex items-center justify-center gap-2 shadow-lg shadow-gold/30 border-2 border-gold"
                  >
                    <FaCheckCircle /> Confirm My Plan
                  </motion.button>
                  <motion.button
                    onClick={() => setShowCustomModal(false)}
                    whileHover={{
                      scale: 1.02,
                    }}
                    whileTap={{
                      scale: 0.98,
                    }}
                    className="px-6 py-2 text-text-soft hover:text-text-dark rounded-full font-semibold"
                  >
                    Cancel
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {}
      <AnimatePresence>
        {showPackModal && selectedDiscountedPack && (
          <motion.div
            initial={{
              opacity: 0,
            }}
            animate={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            className="fixed inset-0 z-[500] bg-black/70 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div
              initial={{
                scale: 0.9,
                y: 30,
              }}
              animate={{
                scale: 1,
                y: 0,
              }}
              exit={{
                scale: 0.9,
                y: 30,
              }}
              className="bg-white rounded-2xl p-6 md:p-8 max-w-lg w-full max-h-[90vh] overflow-y-auto border-4 border-pink-200/50 shadow-2xl"
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <div
                    className={`inline-block px-3 py-1 rounded-full text-xs font-bold text-white bg-gradient-to-r ${selectedDiscountedPack.badgeColor || "from-pink-400 to-pink-600"} mb-2`}
                  >
                    {selectedDiscountedPack.badge || "✨ Special Deal"}
                  </div>
                  <h3 className="font-berkshire text-2xl text-[#2D1B3D]">
                    {selectedDiscountedPack.name}
                  </h3>
                </div>
                <button
                  onClick={() => setShowPackModal(false)}
                  className="text-text-soft hover:text-text-dark text-2xl"
                >
                  ×
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <h4 className="font-semibold text-[#2D1B3D] text-sm flex items-center gap-2">
                    <FaBuilding className="text-pink-500" /> Includes
                  </h4>
                  <ul className="ml-6 text-sm text-text-soft space-y-1">
                    {selectedDiscountedPack.includes?.map((item, i) => (
                      <li key={i}>• {item}</li>
                    )) || <li>• Full event setup</li>}
                  </ul>
                </div>

                <div className="bg-pink-50 rounded-xl p-4">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="text-text-soft">👥 Maximum Guests</p>
                      <p className="font-semibold text-[#2D1B3D]">
                        {selectedDiscountedPack.maxGuests || 100}
                      </p>
                    </div>
                    <div>
                      <p className="text-text-soft">⏳ Duration</p>
                      <p className="font-semibold text-[#2D1B3D]">
                        {selectedDiscountedPack.duration || "6 Hours"}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="text-center">
                  <p className="text-3xl font-bold text-pink-600">
                    ₹{(selectedDiscountedPack.price || 50000).toLocaleString()}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-[#2D1B3D] mb-1">
                    How many guests are you expecting?
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={selectedDiscountedPack.maxGuests || 200}
                    value={packGuestInput}
                    onChange={handlePackGuestChange}
                    className="w-full p-3 bg-white/80 border-2 border-pink-200 rounded-xl focus:border-pink-400 focus:outline-none text-[#2D1B3D]"
                    placeholder="Enter expected number of guests"
                  />
                  <p className="text-xs mt-1 text-text-soft">
                    Maximum: {selectedDiscountedPack.maxGuests || 200} Guests
                  </p>
                  {packGuestError && (
                    <p
                      className={`text-xs mt-1 ${packGuestError.includes("⚠") ? "text-red-500" : "text-green-500"}`}
                    >
                      {packGuestError}
                    </p>
                  )}
                </div>

                <div className="flex gap-3 mt-4">
                  <button
                    onClick={() => setShowPackModal(false)}
                    className="flex-1 py-3 border-2 border-pink-200 text-text-soft rounded-full font-semibold hover:border-pink-400 transition-all duration-300"
                  >
                    ♡ Save for Later
                  </button>
                  <button
                    onClick={handleSelectPack}
                    className="flex-1 py-3 bg-gradient-to-r from-pink-400 to-pink-500 text-white rounded-full font-semibold hover:shadow-lg hover:shadow-pink-300/50 transition-all duration-300"
                  >
                    ✨ Select Package
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {}
      <AnimatePresence>
        {generatedImage && (
          <motion.div
            initial={{
              opacity: 0,
            }}
            animate={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            className="fixed inset-0 z-[500] bg-black/70 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{
                scale: 0.9,
                y: 30,
              }}
              animate={{
                scale: 1,
                y: 0,
              }}
              exit={{
                scale: 0.9,
                y: 30,
              }}
              className="bg-white rounded-2xl p-6 md:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto border-4 border-pink-200/50 shadow-2xl"
            >
              <div className="flex justify-between items-start mb-4">
                <h3 className="font-berkshire text-2xl text-[#2D1B3D]">
                  ✨ AI Generated Decor
                </h3>
                <button
                  onClick={() => setGeneratedImage(null)}
                  className="text-text-soft hover:text-text-dark text-2xl"
                >
                  ×
                </button>
              </div>

              <div className="rounded-xl overflow-hidden border-2 border-pink-200">
                <img
                  src={generatedImage}
                  alt="AI Generated Decor"
                  className="w-full h-auto"
                />
              </div>

              <div className="mt-4 text-sm text-text-soft">
                <p className="font-medium text-[#2D1B3D]">Prompt:</p>
                <p className="text-xs bg-pink-50 p-3 rounded-xl">
                  {imageGenerationPrompt}
                </p>
              </div>

              <div className="flex gap-3 mt-4">
                <button
                  onClick={() => {
                    const imageService = {
                      id: "ai-image-" + Date.now(),
                      name: "✨ AI Generated Decor Image",
                      price: 0,
                      category: "ai-image",
                      selectedPrice: 0,
                      description: "AI generated decor inspiration",
                      image: generatedImage,
                    };
                    setSelectedServices((prev) => [...prev, imageService]);
                    setGeneratedImage(null);
                    toast.success("✅ AI Decor image added to your plan!");
                  }}
                  className="flex-1 py-3 bg-gradient-to-r from-pink-400 to-pink-500 text-white rounded-full font-semibold hover:shadow-lg hover:shadow-pink-300/50 transition-all duration-300"
                >
                  ✨ Use This Design
                </button>
                <button
                  onClick={handleGenerateDecorImage}
                  className="flex-1 py-3 border-2 border-pink-200 text-text-soft rounded-full font-semibold hover:border-pink-400 transition-all duration-300"
                >
                  🔄 Generate Another
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {}
      <AnimatePresence>
        {showImageUploader && (
          <motion.div
            initial={{
              opacity: 0,
            }}
            animate={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            className="fixed inset-0 z-[500] bg-black/70 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{
                scale: 0.9,
                y: 30,
              }}
              animate={{
                scale: 1,
                y: 0,
              }}
              exit={{
                scale: 0.9,
                y: 30,
              }}
              className="bg-white rounded-2xl p-6 md:p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto border-4 border-pink-200/50 shadow-2xl"
            >
              <div className="flex justify-between items-start mb-4">
                <h3 className="font-berkshire text-2xl text-[#2D1B3D]">
                  🖼️ Inspiration Image Analyzer
                </h3>
                <button
                  onClick={() => {
                    setShowImageUploader(false);
                    setUploadedImage(null);
                    setImageAnalysisResult(null);
                  }}
                  className="text-text-soft hover:text-text-dark text-2xl"
                >
                  ×
                </button>
              </div>

              {uploadedImage && (
                <div className="rounded-xl overflow-hidden border-2 border-pink-200 mb-4">
                  <img
                    src={uploadedImage}
                    alt="Inspiration"
                    className="w-full h-auto"
                  />
                </div>
              )}

              {isAnalyzingImage && (
                <div className="flex flex-col items-center justify-center py-8">
                  <motion.div
                    animate={{
                      rotate: 360,
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: "linear",
                    }}
                    className="text-4xl mb-4"
                  >
                    🔍
                  </motion.div>
                  <p className="text-text-soft font-medium">
                    Analyzing your inspiration image...
                  </p>
                </div>
              )}

              {imageAnalysisResult && (
                <div className="space-y-4">
                  <div className="bg-pink-50 rounded-xl p-4">
                    <h4 className="font-semibold text-[#2D1B3D]">
                      🎨 Detected Theme
                    </h4>
                    <p className="text-text-soft">
                      {imageAnalysisResult.theme || "Not detected"}
                    </p>
                  </div>
                  <div className="bg-pink-50 rounded-xl p-4">
                    <h4 className="font-semibold text-[#2D1B3D]">🎨 Colors</h4>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {(
                        imageAnalysisResult.colors || ["Pink", "White", "Gold"]
                      ).map((color, i) => (
                        <span
                          key={i}
                          className="text-xs bg-white px-3 py-1 rounded-full border border-pink-200"
                        >
                          {color}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="bg-pink-50 rounded-xl p-4">
                    <h4 className="font-semibold text-[#2D1B3D]">
                      ✨ Elements
                    </h4>
                    <div className="flex flex-wrap gap-2 mt-1">
                      {(
                        imageAnalysisResult.elements || [
                          "Flowers",
                          "Fairy Lights",
                          "Stage",
                        ]
                      ).map((item, i) => (
                        <span
                          key={i}
                          className="text-xs bg-white px-3 py-1 rounded-full border border-pink-200"
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="bg-pink-50 rounded-xl p-4">
                    <h4 className="font-semibold text-[#2D1B3D]">💡 Vibe</h4>
                    <p className="text-text-soft">
                      {imageAnalysisResult.vibe || "Romantic & Elegant"}
                    </p>
                  </div>

                  <button
                    onClick={async () => {
                      const prompt = `Create a decor design inspired by: Theme: ${imageAnalysisResult.theme || "Romantic"}, Colors: ${(imageAnalysisResult.colors || ["Pink", "White"]).join(", ")}, Elements: ${(imageAnalysisResult.elements || ["Flowers", "Lights"]).join(", ")}, Vibe: ${imageAnalysisResult.vibe || "Elegant"}. Create a unique design.`;
                      setImageGenerationPrompt(prompt);
                      await generateDecorImage(prompt);
                      setShowImageUploader(false);
                    }}
                    className="w-full py-3 bg-gradient-to-r from-pink-400 to-pink-500 text-white rounded-full font-semibold hover:shadow-lg hover:shadow-pink-300/50 transition-all duration-300"
                  >
                    ✨ Generate New Decor Based on This Image
                  </button>
                </div>
              )}

              {!isAnalyzingImage && !imageAnalysisResult && (
                <div className="text-center py-8">
                  <p className="text-text-soft">
                    Upload an inspiration image to analyze its style
                  </p>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="mt-4 px-6 py-3 bg-gradient-to-r from-pink-400 to-pink-500 text-white rounded-full font-semibold hover:shadow-lg hover:shadow-pink-300/50 transition-all duration-300"
                  >
                    📤 Upload Image
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {}
      <div className="container mx-auto px-4 mb-4">
        <div className="bg-[#2D1B3D]/60 backdrop-blur-md border border-gold/20 rounded-full px-4 py-2 inline-flex items-center gap-2 text-sm">
          <span className="text-gold">📍</span>
          <span className="text-white/80">
            {userCity}, {userCountry}
          </span>
        </div>
      </div>

      {}
      <AnimatePresence>
        {showSaveDialog && (
          <motion.div
            initial={{
              opacity: 0,
            }}
            animate={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            className="fixed inset-0 z-[300] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{
                scale: 0.9,
                y: 30,
              }}
              animate={{
                scale: 1,
                y: 0,
              }}
              exit={{
                scale: 0.9,
                y: 30,
              }}
              className="bg-white/95 backdrop-blur-xl rounded-2xl p-8 max-w-md w-full border-4 border-gold/30 shadow-2xl"
            >
              <div className="text-center">
                <div className="text-5xl mb-4">🪔</div>
                <h3 className="font-berkshire text-2xl text-text-dark mb-2">
                  {isPlannedClicked ? "🎉 Plan Complete!" : "Save Your Plan?"}
                </h3>
                <p className="text-text-soft text-sm mb-6">
                  {isPlannedClicked
                    ? "Your event plan is ready! Would you like to save it to your order summary?"
                    : "Would you like to add this plan to your order summary?"}
                </p>
                <div className="flex flex-col gap-3">
                  <motion.button
                    onClick={handleSavePlan}
                    whileHover={{
                      scale: 1.02,
                    }}
                    whileTap={{
                      scale: 0.98,
                    }}
                    className="px-6 py-3 bg-gradient-to-r from-gold to-gold-soft text-[#2D1B3D] rounded-full font-semibold flex items-center justify-center gap-2 shadow-lg shadow-gold/30 border-2 border-gold"
                  >
                    <FaSave /> Save
                  </motion.button>
                  <motion.button
                    onClick={handleDiscardPlan}
                    whileHover={{
                      scale: 1.02,
                    }}
                    whileTap={{
                      scale: 0.98,
                    }}
                    className="px-6 py-3 bg-red-500/10 text-red-500 border-2 border-red-500/30 rounded-full font-semibold flex items-center justify-center gap-2"
                  >
                    <FaTimes /> Discard
                  </motion.button>
                  {!isPlannedClicked && (
                    <motion.button
                      onClick={() => setShowSaveDialog(false)}
                      whileHover={{
                        scale: 1.02,
                      }}
                      whileTap={{
                        scale: 0.98,
                      }}
                      className="px-6 py-3 text-text-soft hover:text-text-dark rounded-full font-semibold"
                    >
                      Stay Here
                    </motion.button>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {}
      <AnimatePresence>
        {showPageDialog && (
          <motion.div
            initial={{
              opacity: 0,
            }}
            animate={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            className="fixed inset-0 z-[300] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{
                scale: 0.9,
                y: 30,
              }}
              animate={{
                scale: 1,
                y: 0,
              }}
              exit={{
                scale: 0.9,
                y: 30,
              }}
              className="bg-white/95 backdrop-blur-xl rounded-2xl p-8 max-w-md w-full border-4 border-gold/30 shadow-2xl"
            >
              <div className="text-center">
                <div className="text-5xl mb-4">🗺️</div>
                <h3 className="font-berkshire text-2xl text-text-dark mb-2">
                  Where to go next?
                </h3>
                <p className="text-text-soft text-sm mb-6">
                  Choose where you'd like to continue your event planning
                  journey.
                </p>
                <div className="flex flex-col gap-3">
                  <motion.button
                    onClick={() => handlePageSelect("/cake-builder")}
                    whileHover={{
                      scale: 1.02,
                    }}
                    whileTap={{
                      scale: 0.98,
                    }}
                    className="px-6 py-3 bg-gradient-to-r from-pink-400/20 to-purple-400/20 text-purple-600 border-2 border-purple-300/50 rounded-full font-semibold flex items-center justify-center gap-2"
                  >
                    🎂 Go to Cake Builder
                  </motion.button>
                  <motion.button
                    onClick={() => handlePageSelect("/services")}
                    whileHover={{
                      scale: 1.02,
                    }}
                    whileTap={{
                      scale: 0.98,
                    }}
                    className="px-6 py-3 bg-gradient-to-r from-blue-400/20 to-cyan-400/20 text-blue-600 border-2 border-blue-300/50 rounded-full font-semibold flex items-center justify-center gap-2"
                  >
                    ✨ Explore More Services
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {}
      {showConfetti && (
        <div className="fixed inset-0 z-[200] pointer-events-none overflow-hidden">
          {confettiPieces.map((piece) => (
            <motion.div
              key={piece.id}
              className="absolute rounded-sm"
              style={{
                left: `${piece.left}%`,
                top: "-20px",
                width: piece.size,
                height: piece.size * 0.6,
                backgroundColor: piece.color,
                rotate: piece.rotation,
              }}
              animate={{
                y: ["-20px", `${window.innerHeight + 20}px`],
                x: [0, piece.xOffset],
                rotate: [
                  piece.rotation,
                  piece.rotation + 360 * piece.rotateDirection,
                ],
              }}
              transition={{
                duration: piece.duration,
                delay: piece.delay,
                ease: "easeOut",
              }}
            />
          ))}
        </div>
      )}

      {}
      {sparkleTrail && (
        <motion.div
          initial={{
            opacity: 0,
          }}
          animate={{
            opacity: 1,
          }}
          exit={{
            opacity: 0,
          }}
          className="fixed inset-0 z-[100] pointer-events-none"
        >
          {sparkles.map((sp) => (
            <motion.div
              key={sp.id}
              className="absolute w-2 h-2 bg-gold rounded-full"
              initial={{
                x: 0,
                y: 0,
                scale: 0,
                opacity: 1,
              }}
              animate={{
                x: (sp.x - 50) * 6,
                y: (sp.y - 50) * 4 - 50,
                scale: [0, 2, 0],
                opacity: [1, 1, 0],
              }}
              transition={{
                duration: 1.2,
                delay: sp.delay,
                ease: "easeOut",
              }}
            />
          ))}
        </motion.div>
      )}

      <div className="container mx-auto px-4">
        {}
        <AnimatePresence>
          {showGenieBubble && (
            <motion.div
              initial={{
                opacity: 0,
                y: 30,
                scale: 0.8,
              }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
              }}
              exit={{
                opacity: 0,
                y: -30,
                scale: 0.8,
              }}
              transition={{
                duration: 0.6,
                type: "spring",
                stiffness: 200,
                damping: 20,
              }}
              className="fixed top-24 left-1/2 -translate-x-1/2 z-50"
            >
              <div className="bg-gradient-to-r from-gold/20 to-maroon/20 backdrop-blur-xl border-2 border-gold/40 rounded-2xl px-6 py-3 shadow-2xl shadow-gold/20">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">🧞</span>
                  <p className="text-white font-medium text-sm md:text-base">
                    {genieMessage}
                  </p>
                </div>
                <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-4 h-4 bg-gold/20 rotate-45 border-r-2 border-b-2 border-gold/40" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {}
        <div className="text-center mb-10">
          <div className="flex justify-center items-center gap-4 mb-4">
            <img
              src="public/images/plan-1.png"
              alt="Event Planning"
              className="w-20 h-20 md:w-24 md:h-24 rounded-2xl object-cover border-4 border-gold/30"
              onError={(e) =>
                (e.target.src =
                  "https://placehold.co/100x100/8B2A5C/FFFFFF?text=📅")
              }
            />
            <div>
              <div className="section-badge inline-block animate-pulse-glow">
                ✨ AI Event Planner ✨
              </div>
              <h1 className="text-2xl md:text-3xl font-berkshire text-text-dark mt-2">
                Plan Your Perfect Event
              </h1>
            </div>
            <img
              src="public/images/plan-2.png"
              alt="AI Planning"
              className="w-20 h-20 md:w-24 md:h-24 rounded-2xl object-cover border-4 border-gold/30"
              onError={(e) =>
                (e.target.src =
                  "https://placehold.co/100x100/D4AF37/FFFFFF?text=🤖")
              }
            />
          </div>
          <p className="text-text-soft text-sm">
            Describe your event, and let AI suggest the best options
          </p>
        </div>

        {GuidedPlanner()}

        <div className={guidedStep ? "hidden" : ""}>
          {}
          {!planningMode && showSuggestions && !isHomeEvent && (
            <motion.div
              initial={{
                opacity: 0,
                y: 20,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              className="max-w-3xl mx-auto mb-8"
            >
              <div className="glass-card p-6 border-4 border-gold/30">
                <h3 className="font-berkshire text-2xl text-text-dark text-center mb-4">
                  🧞 How would you like to plan?
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <motion.button
                    whileHover={{
                      scale: 1.02,
                    }}
                    whileTap={{
                      scale: 0.98,
                    }}
                    onClick={() => {
                      setPlanningMode("ai-signature");
                      setCurrentStep("venue");
                      toast.info("📍 Let's plan your Signature Event!");
                    }}
                    className="p-6 bg-gradient-to-br from-gold/10 to-maroon/10 rounded-xl border-4 border-gold/30 hover:border-gold transition-all duration-300"
                  >
                    <div className="text-4xl mb-3">✨</div>
                    <h4 className="font-semibold text-text-dark">
                      AI Signature Events
                    </h4>
                    <p className="text-xs text-text-soft mt-1">
                      Weddings • Engagement • Corporate • More
                    </p>
                  </motion.button>

                  <motion.button
                    whileHover={{
                      scale: 1.02,
                    }}
                    whileTap={{
                      scale: 0.98,
                    }}
                    onClick={() => {
                      setPlanningMode("home-event");
                      setCurrentStep("venue");
                      setIsHomeEvent(true);
                      toast.info("🏠 Let's plan your Home Event!");
                    }}
                    className="p-6 bg-gradient-to-br from-green-400/10 to-emerald-400/10 rounded-xl border-4 border-green-400/30 hover:border-green-400 transition-all duration-300"
                  >
                    <div className="text-4xl mb-3">🏠</div>
                    <h4 className="font-semibold text-text-dark">
                      Home Events
                    </h4>
                    <p className="text-xs text-text-soft mt-1">
                      Home Wedding • Birthday • Dholki • Gatherings
                    </p>
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}

          {}
          {planningMode && currentStep === "venue" && (
            <motion.div
              initial={{
                opacity: 0,
                y: 20,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              className="max-w-3xl mx-auto mb-8"
            >
              <div className="glass-card p-6 border-4 border-gold/30">
                <h3 className="font-berkshire text-2xl text-text-dark text-center mb-4">
                  📍 Plan Your Venue
                </h3>

                {!venueOption ? (
                  <div className="space-y-4">
                    <p className="text-text-soft text-sm text-center">
                      How would you like to plan your venue?
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <motion.button
                        whileHover={{
                          scale: 1.02,
                        }}
                        whileTap={{
                          scale: 0.98,
                        }}
                        onClick={() => handleVenueOptionSelect("have-venue")}
                        className="p-4 bg-white/50 rounded-xl border-4 border-maroon/20 hover:border-gold transition-all duration-300"
                      >
                        <div className="text-3xl mb-2">📍</div>
                        <h4 className="font-semibold text-text-dark">
                          I already have a venue
                        </h4>
                        <p className="text-xs text-text-soft">
                          Enter your venue details
                        </p>
                      </motion.button>

                      <motion.button
                        whileHover={{
                          scale: 1.02,
                        }}
                        whileTap={{
                          scale: 0.98,
                        }}
                        onClick={() => handleVenueOptionSelect("suggest-venue")}
                        className="p-4 bg-white/50 rounded-xl border-4 border-maroon/20 hover:border-gold transition-all duration-300"
                      >
                        <div className="text-3xl mb-2">🧞</div>
                        <h4 className="font-semibold text-text-dark">
                          Let Genie suggest a venue
                        </h4>
                        <p className="text-xs text-text-soft">
                          AI recommendations for you
                        </p>
                      </motion.button>
                    </div>
                  </div>
                ) : venueOption === "have-venue" ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setVenueOption(null)}
                        className="text-text-soft hover:text-text-dark text-sm"
                      >
                        ← Back
                      </button>
                    </div>

                    <div className="space-y-3">
                      <label className="block text-text-dark font-semibold text-sm">
                        Enter your venue name or address
                      </label>
                      <div className="relative">
                        <input
                          ref={venueInputRef}
                          type="text"
                          value={venueInputText}
                          onChange={(e) => setVenueInputText(e.target.value)}
                          placeholder="e.g., Pearl Continental, Karachi"
                          className="w-full p-3 bg-white/50 border-4 border-maroon/20 rounded-xl focus:border-gold focus:outline-none text-text-dark"
                        />
                        <button
                          onClick={startVenueVoiceInput}
                          className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-gold/20 text-gold hover:bg-gold/40 transition-all duration-300"
                        >
                          <FaMicrophone className="w-4 h-4" />
                        </button>
                      </div>

                      <motion.button
                        whileHover={{
                          scale: 1.02,
                        }}
                        whileTap={{
                          scale: 0.98,
                        }}
                        onClick={() => {
                          if (!venueInputText.trim()) {
                            toast.error("Please enter your venue details");
                            return;
                          }
                          const venue = {
                            name: venueInputText,
                            address: venueInputText,
                            location: userCity,
                            price: 0,
                            images: [
                              "https://placehold.co/200x150/D4AF37/FFFFFF?text=Venue",
                            ],
                          };
                          handleVenueSubmit(venue);
                        }}
                        className="w-full py-3 bg-gradient-to-r from-gold to-gold-soft text-[#2D1B3D] rounded-full font-semibold"
                      >
                        ✅ Confirm Venue
                      </motion.button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setVenueOption(null)}
                        className="text-text-soft hover:text-text-dark text-sm"
                      >
                        ← Back
                      </button>
                    </div>

                    {isLoadingVenues ? (
                      <div className="space-y-3 py-2">
                        {[0, 1, 2].map(index => (
                          <PlannerSuggestionSkeleton key={index} index={index} withImage />
                        ))}
                      </div>
                    ) : false ? (
                      <div className="text-center py-8">
                        <motion.div
                          animate={{
                            rotate: 360,
                          }}
                          transition={{
                            duration: 1,
                            repeat: Infinity,
                          }}
                          className="text-4xl mb-4"
                        >
                          🧞
                        </motion.div>
                        <p className="text-text-soft">
                          Genie is finding venues for you...
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-text-soft text-sm">
                          ✨ Here are the best venues for your event
                        </p>
                        {aiVenueSuggestions.length > 0 ? (
                          aiVenueSuggestions.map((venue, idx) => (
                            <motion.div
                              key={idx}
                              initial={{
                                opacity: 0,
                                y: 10,
                              }}
                              animate={{
                                opacity: 1,
                                y: 0,
                              }}
                              transition={{
                                delay: idx * 0.1,
                              }}
                              className="bg-white/50 rounded-xl p-4 border-4 border-maroon/20"
                            >
                              <div className="flex gap-4">
                                <img
                                  src={
                                    venue.images?.[0] ||
                                    "https://placehold.co/100x100/D4AF37/FFFFFF?text=Venue"
                                  }
                                  alt={venue.name}
                                  className="w-20 h-20 rounded-lg object-cover"
                                  onError={(e) =>
                                    (e.target.src =
                                      "https://placehold.co/100x100/D4AF37/FFFFFF?text=Venue")
                                  }
                                />
                                <div className="flex-1">
                                  <h4 className="font-semibold text-text-dark">
                                    {venue.name}
                                  </h4>
                                  <p className="text-xs text-text-soft">
                                    {venue.address ||
                                      venue.location ||
                                      userCity}
                                  </p>
                                  <p className="text-xs text-text-soft">
                                    👥 Capacity: {venue.capacity || 200} guests
                                  </p>
                                  <p className="text-xs text-maroon font-bold">
                                    ₹{(venue.price || 0).toLocaleString()}
                                  </p>
                                  <button
                                    onClick={() => handleVenueSubmit(venue)}
                                    className="mt-1 text-xs px-3 py-1 bg-gold text-[#2D1B3D] rounded-full font-semibold"
                                  >
                                    Select
                                  </button>
                                </div>
                              </div>
                            </motion.div>
                          ))
                        ) : (
                          <p className="text-text-soft text-center">
                            No venue suggestions found. Try describing your
                            event differently.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {}
          {planningMode && currentStep === "decor" && (
            <motion.div
              initial={{
                opacity: 0,
                y: 20,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              className="max-w-3xl mx-auto mb-8"
            >
              <div className="glass-card p-6 border-4 border-gold/30">
                <h3 className="font-berkshire text-2xl text-text-dark text-center mb-4">
                  🎨 Plan Your Decor
                </h3>

                <p className="text-text-soft text-sm text-center mb-4">
                  How would you like to describe your decor?
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
                  <button
                    onClick={() => {
                      const prompt = window.prompt(
                        "Describe your decor vision:",
                        "Royal gold wedding decor with flowers and fairy lights",
                      );
                      if (prompt && prompt.trim()) {
                        handleDecorGenerate(prompt, null);
                      }
                    }}
                    className="p-3 bg-white/50 rounded-xl border-4 border-maroon/20 hover:border-gold transition-all duration-300"
                  >
                    <div className="text-2xl mb-1">✏️</div>
                    <p className="text-xs font-semibold">Type</p>
                  </button>

                  <button
                    onClick={startVenueVoiceInput}
                    className="p-3 bg-white/50 rounded-xl border-4 border-maroon/20 hover:border-gold transition-all duration-300"
                  >
                    <div className="text-2xl mb-1">🎤</div>
                    <p className="text-xs font-semibold">Speak</p>
                  </button>

                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="p-3 bg-white/50 rounded-xl border-4 border-maroon/20 hover:border-gold transition-all duration-300"
                  >
                    <div className="text-2xl mb-1">🖼️</div>
                    <p className="text-xs font-semibold">Upload Image</p>
                  </button>
                </div>

                {isGeneratingImage && (
                  <>
                    <div className="overflow-hidden rounded-xl border-4 border-gold/30 bg-white/60 p-3">
                      <PlannerImageSkeleton label="Genie is creating your decor..." />
                    </div>
                    <div className="hidden">
                    <motion.div
                      animate={{
                        rotate: 360,
                      }}
                      transition={{
                        duration: 1,
                        repeat: Infinity,
                      }}
                      className="text-4xl mb-4"
                    >
                      🎨
                    </motion.div>
                    <p className="text-text-soft">
                      Genie is creating your decor...
                    </p>
                    </div>
                  </>
                )}

                {decorData && showDecorActions && (
                  <motion.div
                    initial={{
                      opacity: 0,
                      y: 20,
                    }}
                    animate={{
                      opacity: 1,
                      y: 0,
                    }}
                    className="space-y-4"
                  >
                    <div className="bg-white/50 rounded-xl overflow-hidden border-4 border-gold/30">
                      <img
                        src={decorData.image}
                        alt="AI Decor"
                        className="w-full h-48 object-cover"
                        onError={(e) =>
                          (e.target.src =
                            "https://placehold.co/600x300/D4AF37/FFFFFF?text=AI+Decor")
                        }
                      />
                    </div>

                    <div className="p-4 bg-white/50 rounded-xl">
                      <h4 className="font-semibold text-text-dark">
                        🎨 {decorData.theme}
                      </h4>
                      <p className="text-sm text-text-soft">
                        Colors: {decorData.colors?.join(", ")}
                      </p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {decorData.elements?.map((el, i) => (
                          <span
                            key={i}
                            className="text-xs bg-gold/10 px-2 py-0.5 rounded-full text-text-soft"
                          >
                            ✨ {el}
                          </span>
                        ))}
                      </div>
                      <p className="text-sm text-text-soft mt-2">
                        {decorData.description}
                      </p>
                    </div>

                    <div className="flex gap-3">
                      <motion.button
                        whileHover={{
                          scale: 1.02,
                        }}
                        whileTap={{
                          scale: 0.98,
                        }}
                        onClick={handleDecorReject}
                        className="flex-1 py-2 bg-red-500/20 text-red-500 border-2 border-red-500/30 rounded-full font-semibold"
                      >
                        🔄 Reject
                      </motion.button>
                      <motion.button
                        whileHover={{
                          scale: 1.02,
                        }}
                        whileTap={{
                          scale: 0.98,
                        }}
                        onClick={() => {
                          const prompt = window.prompt(
                            "Describe your decor differently:",
                            decorData.theme + " theme with different colors",
                          );
                          if (prompt && prompt.trim()) {
                            handleDecorGenerate(prompt, null);
                          }
                        }}
                        className="flex-1 py-2 bg-blue-500/20 text-blue-500 border-2 border-blue-500/30 rounded-full font-semibold"
                      >
                        🔄 Generate Again
                      </motion.button>
                      <motion.button
                        whileHover={{
                          scale: 1.02,
                        }}
                        whileTap={{
                          scale: 0.98,
                        }}
                        onClick={handleDecorSelect}
                        className="flex-1 py-2 bg-gradient-to-r from-gold to-gold-soft text-[#2D1B3D] rounded-full font-semibold"
                      >
                        ✅ Select
                      </motion.button>
                    </div>
                  </motion.div>
                )}
              </div>
            </motion.div>
          )}

          {}
          {planningMode && currentStep === "catering" && (
            <motion.div
              initial={{
                opacity: 0,
                y: 20,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              className="max-w-3xl mx-auto mb-8"
            >
              <div className="glass-card p-6 border-4 border-gold/30">
                <h3 className="font-berkshire text-2xl text-text-dark text-center mb-4">
                  🍽️ Plan Your Catering
                </h3>

                {!cateringOption ? (
                  <div className="space-y-4">
                    <p className="text-text-soft text-sm text-center">
                      How would you like to plan your catering?
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <motion.button
                        whileHover={{
                          scale: 1.02,
                        }}
                        whileTap={{
                          scale: 0.98,
                        }}
                        onClick={() => handleCateringOptionSelect("ai-suggest")}
                        className="p-4 bg-white/50 rounded-xl border-4 border-maroon/20 hover:border-gold transition-all duration-300"
                      >
                        <div className="text-3xl mb-2">🧞</div>
                        <h4 className="font-semibold text-text-dark">
                          AI Suggestions
                        </h4>
                        <p className="text-xs text-text-soft">
                          Get AI recommendations
                        </p>
                      </motion.button>

                      <motion.button
                        whileHover={{
                          scale: 1.02,
                        }}
                        whileTap={{
                          scale: 0.98,
                        }}
                        onClick={() => handleCateringOptionSelect("speak")}
                        className="p-4 bg-white/50 rounded-xl border-4 border-maroon/20 hover:border-gold transition-all duration-300"
                      >
                        <div className="text-3xl mb-2">🎤</div>
                        <h4 className="font-semibold text-text-dark">Speak</h4>
                        <p className="text-xs text-text-soft">
                          Tell us what you want
                        </p>
                      </motion.button>

                      <motion.button
                        whileHover={{
                          scale: 1.02,
                        }}
                        whileTap={{
                          scale: 0.98,
                        }}
                        onClick={() => handleCateringOptionSelect("type")}
                        className="p-4 bg-white/50 rounded-xl border-4 border-maroon/20 hover:border-gold transition-all duration-300"
                      >
                        <div className="text-3xl mb-2">✏️</div>
                        <h4 className="font-semibold text-text-dark">Type</h4>
                        <p className="text-xs text-text-soft">
                          Type your requirements
                        </p>
                      </motion.button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setCateringOption(null)}
                        className="text-text-soft hover:text-text-dark text-sm"
                      >
                        ← Back
                      </button>
                    </div>

                    {isLoadingCatering && (
                      <>
                        <div className="space-y-3 py-2">
                          {[0, 1, 2].map(index => (
                            <PlannerSuggestionSkeleton key={index} index={index} />
                          ))}
                        </div>
                        <div className="hidden">
                        <motion.div
                          animate={{
                            rotate: 360,
                          }}
                          transition={{
                            duration: 1,
                            repeat: Infinity,
                          }}
                          className="text-4xl mb-4"
                        >
                          🍽️
                        </motion.div>
                        <p className="text-text-soft">
                          Genie is finding catering options...
                        </p>
                        </div>
                      </>
                    )}

                    {cateringOption === "ai-suggest" &&
                      aiCateringSuggestions.length > 0 && (
                        <div className="space-y-3">
                          {aiCateringSuggestions.map((item, idx) => (
                            <motion.div
                              key={idx}
                              initial={{
                                opacity: 0,
                                y: 10,
                              }}
                              animate={{
                                opacity: 1,
                                y: 0,
                              }}
                              transition={{
                                delay: idx * 0.1,
                              }}
                              className="bg-white/50 rounded-xl p-4 border-4 border-maroon/20"
                            >
                              <h4 className="font-semibold text-text-dark">
                                🍽️ {item.name}
                              </h4>
                              <p className="text-sm text-text-soft">
                                {item.description}
                              </p>
                              <div className="flex flex-wrap gap-1 mt-1">
                                {item.items?.map((i, idx2) => (
                                  <span
                                    key={idx2}
                                    className="text-xs bg-maroon/10 px-2 py-0.5 rounded-full text-text-soft"
                                  >
                                    🍴 {i}
                                  </span>
                                ))}
                              </div>
                              <p className="text-sm text-maroon font-bold mt-1">
                                ₹{(item.totalPrice || 0).toLocaleString()}
                              </p>
                              <button
                                onClick={() => handleCateringSelect(item)}
                                className="mt-2 px-4 py-1 bg-gold text-[#2D1B3D] rounded-full text-sm font-semibold"
                              >
                                Select
                              </button>
                            </motion.div>
                          ))}
                        </div>
                      )}

                    {(cateringOption === "type" ||
                      cateringOption === "speak") && (
                      <div className="space-y-3">
                        <label className="block text-text-dark font-semibold text-sm">
                          {cateringOption === "speak"
                            ? "🎤 Speak your catering requirements"
                            : "✏️ Type your catering requirements"}
                        </label>
                        <div className="relative">
                          <input
                            ref={cateringInputRef}
                            type="text"
                            value={cateringInputText}
                            onChange={(e) =>
                              setCateringInputText(e.target.value)
                            }
                            placeholder="e.g., BBQ, Biryani, Desserts, Drinks"
                            className="w-full p-3 bg-white/50 border-4 border-maroon/20 rounded-xl focus:border-gold focus:outline-none text-text-dark"
                          />
                          {cateringOption === "speak" && (
                            <button
                              onClick={startCateringVoiceInput}
                              className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-gold/20 text-gold hover:bg-gold/40 transition-all duration-300"
                            >
                              <FaMicrophone className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                        <motion.button
                          whileHover={{
                            scale: 1.02,
                          }}
                          whileTap={{
                            scale: 0.98,
                          }}
                          onClick={handleCustomCateringSubmit}
                          className="w-full py-3 bg-gradient-to-r from-gold to-gold-soft text-[#2D1B3D] rounded-full font-semibold"
                        >
                          ✅ Confirm Catering
                        </motion.button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {}
          {planningMode && currentStep === "summary" && <FinalSummary />}

          {}
          <div
            className={`max-w-3xl mx-auto mb-8 ${guidedStep ? "hidden" : ""}`}
          >
            <div
              className={`glass-card p-6 transition-all duration-700 ${magicStep === 1 ? "ring-4 ring-gold ring-offset-4 ring-offset-white/30 shadow-[0_0_60px_rgba(212,175,55,0.15)]" : ""}`}
            >
              <label className="block text-text-dark font-semibold mb-2 flex items-center gap-2">
                <FaMagic className="text-gold" /> Describe Your Event
              </label>

              <div className="relative">
                <textarea
                  ref={inputRef}
                  value={description}
                  onChange={(e) => {
                    setDescription(e.target.value);
                    if (e.target.value === "") setShowDemoPrompts(true);
                  }}
                  placeholder="Describe your event... (e.g., 200 logon ka muslim wedding with garden theme, or Bridal shower for 50 guests)"
                  className={`w-full p-4 bg-white/50 border-4 rounded-xl focus:outline-none transition-all duration-500 resize-none text-text-dark placeholder-text-soft/50 ${magicStep === 1 ? "border-gold" : "border-maroon/20 focus:border-gold"}`}
                  rows="4"
                  maxLength={500}
                />

                <button
                  onClick={isListening ? stopVoiceInput : startVoiceInput}
                  className={`absolute bottom-4 right-4 p-2 rounded-full transition-all duration-300 ${isListening ? "bg-red-500 text-white animate-pulse" : "bg-gold/20 text-gold hover:bg-gold/40"}`}
                  title={isListening ? "Stop Recording" : "Speak your event"}
                >
                  {isVoiceProcessing ? (
                    <motion.div
                      animate={{
                        rotate: 360,
                      }}
                      transition={{
                        duration: 1,
                        repeat: Infinity,
                        ease: "linear",
                      }}
                    >
                      <FaRobot className="w-5 h-5" />
                    </motion.div>
                  ) : (
                    <FaMicrophone className="w-5 h-5" />
                  )}
                </button>
              </div>

              {voiceTranscript && !isListening && (
                <motion.div
                  initial={{
                    opacity: 0,
                    y: -10,
                  }}
                  animate={{
                    opacity: 1,
                    y: 0,
                  }}
                  className="mt-2 text-xs text-green-500 flex items-center gap-2"
                >
                  <FaCheck className="w-3 h-3" />
                  <span>Voice input transcribed: "{voiceTranscript}"</span>
                </motion.div>
              )}

              {isAnalyzingEvent && (
                <motion.div
                  initial={{
                    opacity: 0,
                  }}
                  animate={{
                    opacity: 1,
                  }}
                  className="mt-2 text-xs text-gold flex items-center gap-2"
                >
                  <motion.div
                    animate={{
                      rotate: 360,
                    }}
                    transition={{
                      duration: 1,
                      repeat: Infinity,
                      ease: "linear",
                    }}
                  >
                    <FaBrain className="w-3 h-3" />
                  </motion.div>
                  <span>AI is understanding your event...</span>
                </motion.div>
              )}

              <div className="flex justify-between items-center mt-3">
                <p className="text-xs text-text-soft">
                  {description.length}/500 characters
                </p>
                <div className="flex items-center gap-3 flex-wrap">
                  {description && description.length > 10 && (
                    <motion.button
                      onClick={handleGeneratePlan}
                      whileHover={{
                        scale: 1.02,
                      }}
                      whileTap={{
                        scale: 0.98,
                      }}
                      className="px-4 py-2 bg-gradient-to-r from-purple-400/20 to-pink-400/20 text-purple-600 border-2 border-purple-300/50 rounded-full text-sm font-semibold flex items-center gap-2 hover:shadow-lg hover:shadow-purple-300/20 transition-all duration-300"
                      disabled={isAnalyzingEvent}
                    >
                      <FaRobot className="w-4 h-4" />
                      {isAnalyzingEvent ? "Analyzing..." : "AI Understand"}
                    </motion.button>
                  )}

                  <motion.button
                    ref={generateBtnRef}
                    className={`btn-primary flex items-center gap-2 transition-all duration-500 border-2 border-gold ${isGenerating ? "animate-pulse-glow" : ""}`}
                    onClick={() => {
                      if (!description || description.trim() === "") {
                        toast.error("Please describe your event!");
                        return;
                      }
                      if (!isMagicActive && !isDiscarded) {
                        handleGeneratePlan();
                      } else if (isDiscarded) {
                        setIsDiscarded(false);
                        handleGeneratePlan();
                      } else {
                        handleGeneratePlan();
                      }
                    }}
                    whileHover={{
                      scale: 1.02,
                    }}
                    whileTap={{
                      scale: 0.98,
                    }}
                    transition={{
                      type: "spring",
                      stiffness: 400,
                      damping: 17,
                    }}
                    disabled={isGenerating}
                  >
                    ✨ Generate Plan <FaArrowRight />
                  </motion.button>

                  {(showSuggestions || selectedServices.length > 0) && (
                    <motion.button
                      onClick={handleCancelPlan}
                      whileHover={{
                        scale: 1.02,
                      }}
                      whileTap={{
                        scale: 0.98,
                      }}
                      className="px-4 py-2 bg-red-500/20 text-red-500 border-2 border-red-500/30 rounded-full text-sm font-semibold flex items-center gap-2 hover:bg-red-500/30 transition-all duration-300"
                    >
                      <FaTimes className="w-3 h-3" /> Cancel Plan
                    </motion.button>
                  )}
                </div>
              </div>
            </div>
          </div>

          {}
          <AnimatePresence>
            {showDemoPrompts &&
              !description &&
              !isMagicActive &&
              !guidedStep && (
                <motion.div
                  initial={{
                    opacity: 0,
                    y: 20,
                  }}
                  animate={{
                    opacity: 1,
                    y: 0,
                  }}
                  exit={{
                    opacity: 0,
                    y: -20,
                  }}
                  transition={{
                    duration: 0.5,
                  }}
                  className="max-w-3xl mx-auto mb-8"
                >
                  <div className="glass-card p-5 border-4 border-gold/20">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="text-gold">💡</span>
                      <span className="font-semibold text-text-dark">
                        Try these examples:
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {demoPrompts.map((prompt, idx) => (
                        <motion.button
                          key={idx}
                          initial={{
                            opacity: 0,
                            scale: 0.9,
                          }}
                          animate={{
                            opacity: 1,
                            scale: 1,
                          }}
                          transition={{
                            delay: idx * 0.05,
                            duration: 0.3,
                          }}
                          whileHover={{
                            scale: 1.03,
                            y: -2,
                          }}
                          onClick={() => {
                            setDescription(prompt.text);
                            setShowDemoPrompts(false);
                            setIsDiscarded(false);
                            setTimeout(() => {
                              handleGeneratePlan();
                            }, 150);
                          }}
                          className="flex items-center gap-2 px-3 py-2 bg-white/50 rounded-full text-sm text-text-dark hover:bg-gold/20 transition-all duration-300 border border-maroon/10"
                        >
                          <span>{prompt.icon}</span>
                          <span className="truncate max-w-[200px]">
                            {prompt.text}
                          </span>
                        </motion.button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
          </AnimatePresence>

          {}
          <AnimatePresence>
            {(typingAI || aiResponse) && !isThinking && (
              <motion.div
                initial={{
                  opacity: 0,
                  y: -15,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                exit={{
                  opacity: 0,
                  y: -15,
                }}
                transition={{
                  duration: 0.5,
                }}
                className="max-w-3xl mx-auto mb-8"
              >
                <div className="glass-card p-5 border-4 border-gold/30 bg-gradient-to-r from-gold/5 to-transparent">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-2xl">
                      {detectedEvent?.icon || "🤖"}
                    </span>
                    <span className="font-semibold text-text-dark">
                      AI Assistant
                    </span>
                    {aiEventData && (
                      <span className="text-xs text-green-500 bg-green-50 px-2 py-0.5 rounded-full">
                        AI Understanding ✓
                      </span>
                    )}
                  </div>
                  <div className="text-text-soft whitespace-pre-line text-base leading-relaxed">
                    {(typingAI || aiResponse).split("\n").map((line, i) => (
                      <div key={i}>{line}</div>
                    ))}
                    {typingAI && !aiTypingComplete && (
                      <span className="animate-pulse text-gold text-xl ml-1">
                        |
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {}
          <AnimatePresence>
            {isThinking && (
              <motion.div
                initial={{
                  opacity: 0,
                  scale: 0.95,
                }}
                animate={{
                  opacity: 1,
                  scale: 1,
                }}
                exit={{
                  opacity: 0,
                  scale: 0.95,
                }}
                transition={{
                  duration: 0.5,
                }}
                className="max-w-3xl mx-auto mb-8 text-center"
              >
                <div className="glass-card p-8 border-4 border-gold/30">
                  <motion.div
                    ref={logoRef}
                    animate={{
                      rotate: 360,
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: "linear",
                    }}
                    className="text-6xl mb-4"
                  >
                    <img
                      src="/logo.1.png"
                      alt="WishGenie"
                      className="w-20 h-20 md:w-24 md:h-24 object-contain mx-auto"
                      onError={(e) =>
                        (e.target.src =
                          "https://placehold.co/100x100/D4AF37/FFFFFF?text=WG")
                      }
                    />
                  </motion.div>
                  <p className="text-gold text-lg font-medium">
                    Reading your wish...
                  </p>
                  <div className="flex justify-center gap-2 mt-4">
                    {[0, 1, 2].map((i) => (
                      <motion.div
                        key={i}
                        animate={{
                          y: [0, -10, 0],
                        }}
                        transition={{
                          duration: 0.6,
                          repeat: Infinity,
                          delay: i * 0.2,
                          ease: "easeInOut",
                        }}
                        className="w-3 h-3 bg-gold rounded-full"
                      />
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {}
          <div className="max-w-3xl mx-auto mb-10 relative">
            <div
              className={`glass-card p-6 transition-all duration-700 ${budgetAutoSlide ? "ring-4 ring-gold ring-offset-4 ring-offset-white/30 shadow-[0_0_40px_rgba(212,175,55,0.15)]" : ""}`}
            >
              <label className="block text-text-dark font-semibold mb-3 flex items-center gap-2">
                <FaRupeeSign className="text-gold" /> Budget: ₹
                {budget.toLocaleString()} ({Math.floor(budget / 100000)} Lakh)
              </label>
              <input
                type="range"
                min={100000}
                max={800000}
                step={50000}
                value={budget}
                onChange={(e) => handleBudgetChange(parseInt(e.target.value))}
                className="w-full h-2 bg-maroon/20 rounded-lg appearance-none cursor-pointer accent-maroon transition-all duration-300"
                style={{
                  background: `linear-gradient(to right, #D4AF37 0%, #D4AF37 ${((budget - 100000) / 700000) * 100}%, #8B2A5C20 ${((budget - 100000) / 700000) * 100}%, #8B2A5C20 100%)`,
                }}
              />
              <div className="flex justify-between text-xs text-text-soft mt-2">
                <span>₹1 Lakh</span>
                <span>₹3 Lakh</span>
                <span>₹5 Lakh</span>
                <span>₹7 Lakh</span>
                <span>₹8 Lakh</span>
              </div>
            </div>

            {showGiftIcon && (
              <motion.div
                initial={{
                  opacity: 0,
                  x: -30,
                }}
                animate={{
                  opacity: 1,
                  x: [0, 15, 0, -15, 0],
                  y: [0, -5, 0, 5, 0],
                }}
                transition={{
                  x: {
                    duration: 3,
                    repeat: Infinity,
                    ease: "easeInOut",
                  },
                  y: {
                    duration: 2.5,
                    repeat: Infinity,
                    ease: "easeInOut",
                  },
                  opacity: {
                    duration: 0.5,
                  },
                }}
                className="absolute -top-6 -right-6 z-20 cursor-pointer"
                onClick={handleGiftIconClick}
              >
                <motion.div
                  whileHover={{
                    scale: 1.15,
                  }}
                  whileTap={{
                    scale: 0.9,
                  }}
                  className="bg-gradient-to-br from-gold to-gold-soft rounded-full p-3 shadow-2xl shadow-gold/50 border-2 border-white/20"
                >
                  <span className="text-2xl">🎁</span>
                </motion.div>
                <motion.div
                  initial={{
                    opacity: 0,
                    scale: 0,
                  }}
                  animate={{
                    opacity: 1,
                    scale: 1,
                  }}
                  transition={{
                    delay: 0.5,
                  }}
                  className="absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap text-[8px] text-gold font-medium bg-[#2D1B3D]/80 backdrop-blur-sm px-2 py-0.5 rounded-full border border-gold/30"
                >
                  👆 Unlock Deals
                </motion.div>
              </motion.div>
            )}

            {showHomeGiftIcon && (
              <motion.div
                initial={{
                  opacity: 0,
                  x: -30,
                }}
                animate={{
                  opacity: 1,
                  x: [0, 15, 0, -15, 0],
                  y: [0, -5, 0, 5, 0],
                }}
                transition={{
                  x: {
                    duration: 3,
                    repeat: Infinity,
                    ease: "easeInOut",
                  },
                  y: {
                    duration: 2.5,
                    repeat: Infinity,
                    ease: "easeInOut",
                  },
                  opacity: {
                    duration: 0.5,
                  },
                }}
                className="absolute -top-6 -right-6 z-20 cursor-pointer"
                onClick={handleHomeGiftIconClick}
              >
                <motion.div
                  whileHover={{
                    scale: 1.15,
                  }}
                  whileTap={{
                    scale: 0.9,
                  }}
                  className="bg-gradient-to-br from-gold to-gold-soft rounded-full p-3 shadow-2xl shadow-gold/50 border-2 border-white/20"
                >
                  <span className="text-2xl">🏠</span>
                </motion.div>
                <motion.div
                  initial={{
                    opacity: 0,
                    scale: 0,
                  }}
                  animate={{
                    opacity: 1,
                    scale: 1,
                  }}
                  transition={{
                    delay: 0.5,
                  }}
                  className="absolute -bottom-7 left-1/2 -translate-x-1/2 whitespace-nowrap text-[8px] text-gold font-medium bg-[#2D1B3D]/80 backdrop-blur-sm px-2 py-0.5 rounded-full border border-gold/30"
                >
                  👆 View Home Packs
                </motion.div>
              </motion.div>
            )}
          </div>

          {}
          {showDiscountedPacks && !isHomeEvent && (
            <motion.div
              initial={{
                opacity: 0,
                y: 20,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              transition={{
                duration: 0.6,
              }}
              className="mb-12"
            >
              <div className="bg-gradient-to-br from-[#FFF7FB] to-[#FCE7F3] rounded-2xl p-6 md:p-8 border-4 border-pink-200/50 relative overflow-hidden">
                <div className="absolute top-0 right-0 text-8xl opacity-5">
                  🎁
                </div>
                <div className="absolute bottom-0 left-0 text-6xl opacity-5">
                  ✨
                </div>
                <div className="absolute top-1/2 left-1/4 text-4xl opacity-3">
                  ⭐
                </div>

                <div className="relative z-10">
                  <div className="inline-block bg-gradient-to-r from-pink-500 to-pink-600 text-white px-4 py-1.5 rounded-full text-xs font-semibold mb-4 shadow-lg shadow-pink-500/30">
                    🎁 Exclusive WishGenie Gift
                  </div>

                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-3xl">🎁</span>
                    <h2 className="font-berkshire text-2xl md:text-3xl text-[#2D1B3D]">
                      Genie's Discounted Packs
                    </h2>
                  </div>

                  <p className="text-text-soft text-sm max-w-2xl">
                    <span className="text-pink-500 font-medium">
                      ✨ A special gift from WishGenie!
                    </span>{" "}
                    Planning a home event on a budget? We've created these
                    exclusive all-in-one packages for users with a budget of{" "}
                    <span className="font-semibold text-[#2D1B3D]">
                      ₹{budget.toLocaleString()} or less
                    </span>
                    . Each package includes{" "}
                    <span className="font-medium">
                      Venue Setup, Decoration, and Catering
                    </span>
                    —so you can celebrate stress-free without exceeding your
                    budget.
                  </p>

                  <div className="mt-4 text-xs text-text-soft/60 bg-pink-50/50 p-3 rounded-xl border border-pink-200/50">
                    <span className="font-medium text-pink-600">
                      📊 Estimated Package Based on Market Rates
                    </span>
                    <span className="text-text-soft/50 ml-2">
                      • Budget optimized for your needs • May vary based on
                      location and availability
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-3">
                      <label className="text-sm font-medium text-[#2D1B3D]">
                        How many guests?
                      </label>
                      <input
                        type="number"
                        min="1"
                        max={200}
                        value={packGuestInput}
                        onChange={(e) => {
                          const val = e.target.value;
                          setPackGuestInput(val);
                          const num = parseInt(val);
                          if (!isNaN(num) && num > 0) {
                            setPackGuestCount(Math.min(num, 200));
                            setGuestCount(Math.min(num, 200));
                            setHomeGuestCount(Math.min(num, 200));
                            setHomeGuestCountInput(
                              Math.min(num, 200).toString(),
                            );
                            setCelebrationGuestCount(Math.min(num, 200));
                            setCelebrationGuestInput(
                              Math.min(num, 200).toString(),
                            );
                          }
                        }}
                        className="w-24 p-2 bg-white/80 border-2 border-pink-200 rounded-xl focus:border-pink-400 focus:outline-none text-[#2D1B3D] text-sm"
                        placeholder="50"
                      />
                      <span className="text-xs text-text-soft">
                        Max 200 guests
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mt-6">
                    {getDiscountedPacks(detectedEvent?.type || "general").map(
                      (pack, idx) => {
                        const isSelected = selectedServices.some(
                          (s) =>
                            s.id === pack.id &&
                            s.category === "discounted-pack",
                        );
                        return (
                          <motion.div
                            key={pack.id}
                            initial={{
                              opacity: 0,
                              y: 20,
                            }}
                            animate={{
                              opacity: 1,
                              y: 0,
                            }}
                            transition={{
                              delay: idx * 0.08,
                            }}
                            whileHover={{
                              y: -4,
                            }}
                            className={`bg-white/90 backdrop-blur-sm rounded-xl border-2 p-4 transition-all duration-300 ${isSelected ? "border-pink-400 shadow-lg shadow-pink-200/50" : "border-pink-100 hover:border-pink-300"}`}
                          >
                            <div
                              className={`inline-block px-3 py-1 rounded-full text-xs font-bold text-white bg-gradient-to-r ${pack.badgeColor || "from-pink-400 to-pink-600"} mb-3`}
                            >
                              {pack.badge || "✨ Special Deal"}
                            </div>

                            <div className="text-3xl mb-2">🎁</div>
                            <h4 className="font-semibold text-[#2D1B3D] text-lg">
                              {pack.name}
                            </h4>
                            <p className="text-text-soft text-xs">
                              {pack.description || "Complete event package"}
                            </p>

                            <div className="mt-3 flex items-center gap-2 text-xs text-text-soft">
                              <span>
                                👥 Up to {pack.maxGuests || 100} guests
                              </span>
                            </div>

                            <div className="mt-3">
                              <span className="text-pink-600 font-bold text-xl">
                                ₹{(pack.price || 50000).toLocaleString()}
                              </span>
                            </div>

                            <button
                              onClick={() => handlePackViewDetails(pack)}
                              className="w-full mt-3 py-2 border-2 border-pink-200 text-text-soft rounded-full text-sm font-semibold hover:border-pink-400 hover:text-pink-600 transition-all duration-300"
                            >
                              View Details →
                            </button>
                          </motion.div>
                        );
                      },
                    )}
                  </div>

                  <div className="mt-4 text-xs text-text-soft/50 text-center flex items-center justify-center gap-2">
                    <span>🤖</span>
                    These packages are handpicked for your budget of ₹
                    {budget.toLocaleString()}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {}
          {isHomeEvent && showSuggestions && (
            <div className="mb-10">
              <div className="mb-6">
                <label className="block text-text-dark font-semibold mb-2 flex items-center gap-2">
                  <FaUser className="text-gold" /> Number of Guests
                </label>
                <input
                  type="number"
                  min="1"
                  value={homeGuestCountInput}
                  onChange={handleHomeGuestCountChange}
                  className="w-full max-w-xs p-3 bg-white/50 border-4 border-maroon/20 rounded-xl focus:border-gold focus:outline-none transition-all duration-300 text-text-dark"
                  placeholder="Enter number of guests"
                />
                <p className="text-xs text-text-soft mt-1">
                  Enter guest count to see recommended packages
                </p>
              </div>

              <h3 className="font-berkshire text-2xl text-text-dark text-center mb-6">
                🏠 Select Decoration Areas for {homeGuestCount || displayGuests}{" "}
                Guests
              </h3>
              <p className="text-center text-text-soft text-sm mb-4">
                ✨ Select multiple areas • Each area has different price
              </p>

              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {Object.keys(plannerDatabase.homeDecor).map((key) => {
                  const area = plannerDatabase.homeDecor[key];
                  if (!area) return null;
                  const Icon = area.icon || FaHome;
                  const areaPrice = getHomeDecorPriceByArea(key);
                  const isSelected = selectedHomeAreas.includes(key);
                  return (
                    <motion.div
                      key={key}
                      whileHover={{
                        y: -4,
                        scale: 1.02,
                      }}
                      whileTap={{
                        scale: 0.98,
                      }}
                      onClick={() => handleHomeAreaToggle(key)}
                      className={`bg-white/85 backdrop-blur-sm rounded-xl p-4 text-center border-4 cursor-pointer transition-all duration-300 ${isSelected ? "border-gold shadow-lg shadow-gold/30" : "border-maroon/15 hover:border-gold"}`}
                    >
                      <Icon
                        className={`w-8 h-8 mx-auto mb-2 ${isSelected ? "text-gold" : "text-maroon"}`}
                      />
                      <h4 className="font-semibold text-text-dark text-sm">
                        {area.name}
                      </h4>
                      <p className="text-xs text-text-soft mt-1">
                        ₹{areaPrice.toLocaleString()}
                      </p>
                      {isSelected && (
                        <div className="mt-2 text-xs text-green-500 font-semibold">
                          ✓ Selected
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </div>

              {homeAreaSelected && (
                <div className="mt-6">
                  <div className="flex flex-wrap items-center justify-center gap-3 mb-4">
                    <motion.button
                      onClick={() => {
                        setUseAISuggestions(true);
                        setCustomConfirmed(false);
                        setSelectedAIOption("ai");
                        const eventType = detectedEvent?.type || "general";
                        const currentGuests =
                          homeGuestCount || guestCount || 200;
                        let decorOptions = [];
                        let menuOptions = [];
                        if (eventType === "birthday") {
                          decorOptions = [
                            "🎈 Colorful Balloon Theme",
                            "🎂 Cake & Candy Theme",
                            "🌟 Starry Night Theme",
                            "🌈 Rainbow Theme",
                            "🦄 Unicorn Theme",
                          ];
                          menuOptions = [
                            "🍕 Pizza Party",
                            "🍔 Burger Bar",
                            "🍣 Sushi Platter",
                            "🍰 Dessert Buffet",
                            "🥗 Healthy Bites",
                          ];
                        } else if (eventType === "corporate") {
                          decorOptions = [
                            "💼 Professional Theme",
                            "🏢 Corporate Elegance",
                            "💡 Modern Minimal",
                            "🌟 Brand Color Theme",
                            "📊 Conference Setup",
                          ];
                          menuOptions = [
                            "🍽️ Executive Buffet",
                            "🥗 Power Lunch",
                            "🍱 Bento Box",
                            "☕ Coffee & Snacks",
                            "🍴 Fine Dining",
                          ];
                        } else if (eventType === "engagement") {
                          decorOptions = [
                            "💍 Romantic Theme",
                            "🌹 Rose & Gold",
                            "✨ Fairy Light Theme",
                            "🕯️ Candle Light",
                            "🌸 Floral Romance",
                          ];
                          menuOptions = [
                            "🍽️ Romantic Dinner",
                            "🥂 Champagne & Bites",
                            "🍣 Sushi & Sake",
                            "🍰 Engagement Cake",
                            "🍷 Wine & Cheese",
                          ];
                        } else if (eventType === "bridal-shower") {
                          decorOptions = [
                            "👰 Bridal White Theme",
                            "🌸 Floral Bridal",
                            "✨ Elegant Pearl",
                            "💐 Rose & Lace",
                            "🌟 Golden Glam",
                          ];
                          menuOptions = [
                            "🍽️ Brunch Buffet",
                            "🥂 Mimosa & Bites",
                            "🍣 Sushi Platter",
                            "🧁 Cupcake Tower",
                            "🍓 Fruit & Cheese",
                          ];
                        } else {
                          decorOptions = [
                            "✨ Royal Gold Theme",
                            "🌸 Floral Paradise",
                            "🕰️ Vintage Charm",
                            "🌿 Minimal Elegance",
                            "👑 Crystal Dream",
                          ];
                          menuOptions = [
                            "🍽️ Premium Buffet",
                            "🔥 BBQ Feast",
                            "🍛 Desi Thaal",
                            "🍝 Continental Delight",
                            "🦞 Seafood Special",
                          ];
                        }
                        const randomDecor =
                          decorOptions[
                            Math.floor(Math.random() * decorOptions.length)
                          ];
                        const randomMenu =
                          menuOptions[
                            Math.floor(Math.random() * menuOptions.length)
                          ];
                        const decorPrice =
                          getHomeDecorPriceByGuestCount(currentGuests);
                        const menuPricePerPlate = 1500;
                        const menuTotalPrice =
                          menuPricePerPlate * currentGuests;
                        setAiDecor(randomDecor);
                        setAiMenu(randomMenu);
                        setHomeDecorationType(randomDecor);
                        setHomeMenuType(randomMenu);
                        setSelectedServices((prev) => {
                          const filtered = prev.filter(
                            (s) =>
                              s.category !== "home-decor-ai" &&
                              s.category !== "home-menu-ai" &&
                              s.category !== "home-decor-custom" &&
                              s.category !== "home-menu-custom",
                          );
                          const decorService = {
                            id: "ai-decor-" + Date.now(),
                            name: `🎨 ${randomDecor}`,
                            price: decorPrice,
                            category: "home-decor-ai",
                            selectedPrice: decorPrice,
                            description: `AI suggested decoration for ${currentGuests} guests`,
                          };
                          const menuService = {
                            id: "ai-menu-" + Date.now(),
                            name: `🍽️ ${randomMenu}`,
                            price: menuTotalPrice,
                            category: "home-menu-ai",
                            selectedPrice: menuTotalPrice,
                            description: `AI suggested menu for ${currentGuests} guests`,
                          };
                          return [...filtered, decorService, menuService];
                        });
                        const suggestions = `🎨 Decoration: ${randomDecor} (₹${decorPrice.toLocaleString()})\n🍽️ Menu: ${randomMenu} (₹${menuTotalPrice.toLocaleString()})\n\n✨ AI recommends these based on your event type and guest count.\n💡 Menu is optional — you can change it anytime!`;
                        setHomeSuggestions(suggestions);
                        setHomeTypingComplete(false);
                        setHomeSuggestionTyping("");
                        toast.success(
                          `✨ AI Suggestions added! Decor: ₹${decorPrice.toLocaleString()}, Menu: ₹${menuTotalPrice.toLocaleString()}`,
                        );
                      }}
                      whileHover={{
                        scale: 1.05,
                      }}
                      whileTap={{
                        scale: 0.95,
                      }}
                      className={`px-5 py-2 rounded-full font-semibold text-sm flex items-center gap-2 transition-all duration-300 border-2 ${selectedAIOption === "ai" && !customConfirmed ? "bg-gradient-to-r from-gold to-gold-soft text-[#2D1B3D] border-gold shadow-lg shadow-gold/30" : "bg-white/50 text-text-dark border-maroon/20 hover:border-gold hover:bg-white/80"}`}
                    >
                      <FaMagic className="w-4 h-4" /> ✨ Go with AI Suggestions
                    </motion.button>

                    <motion.button
                      onClick={() => {
                        setShowCustomModal(true);
                      }}
                      whileHover={{
                        scale: 1.05,
                      }}
                      whileTap={{
                        scale: 0.95,
                      }}
                      className={`px-5 py-2 rounded-full font-semibold text-sm flex items-center gap-2 transition-all duration-300 border-2 ${selectedAIOption === "custom" ? "bg-gradient-to-r from-green-400 to-green-500 text-white border-green-400 shadow-lg shadow-green-400/30" : "bg-white/50 text-text-dark border-maroon/20 hover:border-gold hover:bg-white/80"}`}
                    >
                      <FaPen className="w-4 h-4" /> ✨ I'll Plan My Own
                    </motion.button>
                  </div>

                  {customConfirmed && (
                    <motion.div
                      initial={{
                        opacity: 0,
                        scale: 0.8,
                      }}
                      animate={{
                        opacity: 1,
                        scale: 1,
                      }}
                      className="text-center text-green-500 font-semibold text-sm mb-3"
                    >
                      ✅ Using your custom decor & menu plan!
                    </motion.div>
                  )}

                  {homeSuggestions && (
                    <motion.div
                      initial={{
                        opacity: 0,
                        y: 20,
                      }}
                      animate={{
                        opacity: 1,
                        y: 0,
                      }}
                      className="p-6 bg-gradient-to-r from-gold/10 via-maroon/10 to-gold/10 rounded-xl border-4 border-gold/30 overflow-hidden relative"
                    >
                      <div className="absolute top-0 right-0 text-6xl opacity-10 animate-float">
                        ✨
                      </div>
                      <div
                        className="absolute bottom-0 left-0 text-4xl opacity-10 animate-float"
                        style={{
                          animationDelay: "1s",
                        }}
                      >
                        🪔
                      </div>

                      <motion.div
                        initial={{
                          scale: 0,
                        }}
                        animate={{
                          scale: 1,
                        }}
                        transition={{
                          type: "spring",
                          stiffness: 300,
                          damping: 15,
                        }}
                        className="inline-block mb-3"
                      >
                        <FaMagic className="text-gold text-2xl" />
                      </motion.div>

                      <h4 className="font-semibold text-text-dark mb-3 text-lg">
                        ✨ AI Suggestions
                      </h4>

                      <div className="text-text-soft whitespace-pre-line text-sm font-medium leading-relaxed">
                        {homeSuggestionTyping.split("\n").map((line, i) => (
                          <motion.div
                            key={i}
                            initial={{
                              opacity: 0,
                              x: -10,
                            }}
                            animate={{
                              opacity: 1,
                              x: 0,
                            }}
                            transition={{
                              delay: i * 0.3,
                            }}
                            className="py-1"
                          >
                            {line}
                            {i === 0 && !homeTypingComplete && (
                              <span className="animate-pulse text-gold text-xl ml-1">
                                |
                              </span>
                            )}
                          </motion.div>
                        ))}

                        {homeTypingComplete && (
                          <motion.div
                            initial={{
                              opacity: 0,
                              y: 10,
                            }}
                            animate={{
                              opacity: 1,
                              y: 0,
                            }}
                            transition={{
                              delay: 0.3,
                            }}
                            className="mt-3 text-xs text-text-soft/70 border-t border-gold/20 pt-3"
                          >
                            💡 Menu is optional — you can choose any menu you
                            like!
                          </motion.div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </div>
              )}
            </div>
          )}

          {}
          {isHomeEvent && showSuggestions && celebrationPackagesRevealed && (
            <motion.div
              initial={{
                opacity: 0,
                y: 20,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              transition={{
                duration: 0.6,
              }}
              className="mb-12"
            >
              <div className="bg-gradient-to-br from-[#FFF7FB] to-[#FCE7F3] rounded-2xl p-6 md:p-8 border-4 border-pink-200/50 relative overflow-hidden">
                <div className="absolute top-0 right-0 text-8xl opacity-5">
                  🏠
                </div>
                <div className="absolute bottom-0 left-0 text-6xl opacity-5">
                  ✨
                </div>
                <div className="absolute top-1/2 left-1/4 text-4xl opacity-3">
                  ⭐
                </div>

                <div className="relative z-10">
                  <div className="inline-block bg-gradient-to-r from-pink-500 to-pink-600 text-white px-4 py-1.5 rounded-full text-xs font-semibold mb-4 shadow-lg shadow-pink-500/30">
                    🏠 Exclusive Home Packages
                  </div>

                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-3xl">🏠</span>
                    <h2 className="font-berkshire text-2xl md:text-3xl text-[#2D1B3D]">
                      Home Celebration Packages
                    </h2>
                  </div>
                  <p className="text-text-soft text-sm max-w-2xl">
                    <span className="text-pink-500 font-medium">
                      ✨ A special gift from WishGenie!
                    </span>{" "}
                    Planning a home event on a budget? We've created these
                    exclusive all-in-one packages for celebrations with a budget
                    of{" "}
                    <span className="font-semibold text-[#2D1B3D]">
                      ₹{budget.toLocaleString()} or less
                    </span>
                    . Each package includes{" "}
                    <span className="font-medium">
                      Decoration and optional Catering
                    </span>
                    —so you can celebrate stress-free without exceeding your
                    budget.
                  </p>

                  <div className="mt-4 text-xs text-text-soft/60 bg-pink-50/50 p-3 rounded-xl border border-pink-200/50">
                    <span className="font-medium text-pink-600">
                      📊 Estimated Package Based on Market Rates
                    </span>
                    <span className="text-text-soft/50 ml-2">
                      • Budget optimized for your needs • May vary based on
                      location and availability
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-3">
                      <label className="text-sm font-medium text-[#2D1B3D]">
                        How many guests?
                      </label>
                      <input
                        type="number"
                        min="1"
                        max={200}
                        value={celebrationGuestInput}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCelebrationGuestInput(val);
                          const num = parseInt(val);
                          if (!isNaN(num) && num > 0) {
                            setCelebrationGuestCount(Math.min(num, 200));
                            setGuestCount(Math.min(num, 200));
                            setHomeGuestCount(Math.min(num, 200));
                            setHomeGuestCountInput(
                              Math.min(num, 200).toString(),
                            );
                            setPackGuestCount(Math.min(num, 200));
                            setPackGuestInput(Math.min(num, 200).toString());
                          }
                        }}
                        className="w-24 p-2 bg-white/80 border-2 border-pink-200 rounded-xl focus:border-pink-400 focus:outline-none text-[#2D1B3D] text-sm"
                        placeholder="50"
                      />
                      <span className="text-xs text-text-soft">
                        Max 200 guests
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mt-6">
                    {getCelebrationPackages(
                      detectedEvent?.type || "general",
                    ).map((pkg, idx) => {
                      const currentGuests = celebrationGuestCount || 50;
                      const withMenu = celebrationMenuToggle;
                      const price = getCelebrationPackagePrice(
                        pkg,
                        withMenu,
                        currentGuests,
                      );
                      const isSelected = selectedServices.some(
                        (s) =>
                          s.id === pkg.id &&
                          s.category === "celebration-package",
                      );
                      return (
                        <motion.div
                          key={pkg.id}
                          initial={{
                            opacity: 0,
                            y: 20,
                          }}
                          animate={{
                            opacity: 1,
                            y: 0,
                          }}
                          transition={{
                            delay: idx * 0.08,
                          }}
                          whileHover={{
                            y: -4,
                          }}
                          className={`bg-white/90 backdrop-blur-sm rounded-xl border-2 p-4 transition-all duration-300 ${isSelected ? "border-pink-400 shadow-lg shadow-pink-200/50" : "border-pink-100 hover:border-pink-300"}`}
                        >
                          <div
                            className={`inline-block px-3 py-1 rounded-full text-xs font-bold text-white bg-gradient-to-r ${pkg.badgeColor || "from-pink-400 to-pink-600"} mb-3`}
                          >
                            {pkg.badge || "✨ Special Deal"}
                          </div>

                          <div className="text-3xl mb-2">🎁</div>
                          <h4 className="font-semibold text-[#2D1B3D] text-lg">
                            {pkg.name}
                          </h4>
                          <p className="text-text-soft text-xs">
                            {pkg.description || "Home celebration package"}
                          </p>

                          <div className="mt-3 flex items-center gap-2 text-xs text-text-soft">
                            <span>👥 Up to {pkg.maxGuests || 100} guests</span>
                          </div>

                          <div className="mt-2 flex flex-wrap gap-1">
                            {pkg.includes?.slice(0, 3).map((item, i) => (
                              <span
                                key={i}
                                className="text-[10px] text-text-soft/70 bg-pink-50 px-2 py-0.5 rounded-full"
                              >
                                ✓ {item}
                              </span>
                            ))}
                            {pkg.includes?.length > 3 && (
                              <span className="text-[10px] text-text-soft/50">
                                +{pkg.includes.length - 3}
                              </span>
                            )}
                          </div>

                          <div className="mt-3">
                            <span className="text-pink-600 font-bold text-xl">
                              ₹{(price || 50000).toLocaleString()}
                            </span>
                            {withMenu && (
                              <span className="text-xs text-text-soft/50 ml-2">
                                (with menu)
                              </span>
                            )}
                          </div>

                          <button
                            onClick={() => {
                              const service = {
                                id: pkg.id,
                                name: pkg.name,
                                price: price || 50000,
                                category: "celebration-package",
                                selectedPrice: price || 50000,
                                description: `${pkg.description || ""} ${withMenu ? "(With Menu)" : "(Decor Only)"}`,
                                includes: pkg.includes || [],
                                badge: pkg.badge || "Special Deal",
                                maxGuests: pkg.maxGuests || 100,
                                guestCount: currentGuests,
                                withMenu: withMenu,
                                menuItems: withMenu ? pkg.menuItems : [],
                              };
                              setSelectedServices((prev) => {
                                const filtered = prev.filter(
                                  (s) => s.category !== "celebration-package",
                                );
                                return [...filtered, service];
                              });
                              toast.success(
                                `✅ ${pkg.name} added to your plan!`,
                              );
                            }}
                            className={`w-full mt-3 py-2 rounded-full text-sm font-semibold transition-all duration-300 ${isSelected ? "bg-pink-500 text-white" : "bg-gradient-to-r from-pink-400 to-pink-500 text-white hover:shadow-lg hover:shadow-pink-300/50"}`}
                          >
                            {isSelected ? "✓ Selected" : "✨ Add to Plan"}
                          </button>
                        </motion.div>
                      );
                    })}
                  </div>

                  <div className="mt-6 flex items-center justify-center gap-4 bg-white/80 rounded-full px-6 py-3 border-2 border-pink-200">
                    <span className="text-[#2D1B3D] text-sm font-medium">
                      Customize Your Package
                    </span>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs ${!celebrationMenuToggle ? "text-pink-600 font-semibold" : "text-text-soft"}`}
                      >
                        Decor Only
                      </span>
                      <button
                        onClick={() =>
                          setCelebrationMenuToggle(!celebrationMenuToggle)
                        }
                        className={`relative w-12 h-6 rounded-full transition-all duration-300 ${celebrationMenuToggle ? "bg-pink-500" : "bg-gray-300"}`}
                      >
                        <motion.div
                          className="absolute top-1 w-4 h-4 bg-white rounded-full shadow-md"
                          animate={{
                            x: celebrationMenuToggle ? 28 : 4,
                          }}
                          transition={{
                            type: "spring",
                            stiffness: 400,
                            damping: 20,
                          }}
                        />
                      </button>
                      <span
                        className={`text-xs ${celebrationMenuToggle ? "text-pink-600 font-semibold" : "text-text-soft"}`}
                      >
                        Decor + Catering
                      </span>
                    </div>
                  </div>

                  {celebrationMenuToggle && (
                    <motion.div
                      initial={{
                        opacity: 0,
                        height: 0,
                      }}
                      animate={{
                        opacity: 1,
                        height: "auto",
                      }}
                      exit={{
                        opacity: 0,
                        height: 0,
                      }}
                      className="mt-4 p-4 bg-white/80 rounded-xl border-2 border-pink-100"
                    >
                      <p className="text-xs font-medium text-[#2D1B3D] flex items-center gap-2">
                        🍽️ Menu Included
                      </p>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {getCelebrationPackages(
                          detectedEvent?.type || "general",
                        )[0]?.menuItems?.map((item, i) => (
                          <span
                            key={i}
                            className="text-xs text-text-soft bg-pink-50 px-2 py-0.5 rounded-full"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                      <p className="text-[10px] text-text-soft/60 mt-2">
                        *Menu items may vary by package
                      </p>
                    </motion.div>
                  )}

                  <div className="mt-4 text-xs text-text-soft/50 text-center flex items-center justify-center gap-2">
                    <span>🤖</span>
                    These packages are handpicked for your home event with a
                    budget of ₹{budget.toLocaleString()}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {}
          {isHomeEvent && showSuggestions && celebrationLoading && (
            <motion.div
              initial={{
                opacity: 0,
              }}
              animate={{
                opacity: 1,
              }}
              className="flex flex-col items-center justify-center py-16"
            >
              <motion.div
                animate={{
                  rotate: 360,
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "linear",
                }}
                className="text-6xl mb-4"
              >
                <img
                  src="/logo.1.png"
                  alt="WishGenie"
                  className="w-20 h-20 md:w-24 md:h-24 object-contain"
                  onError={(e) =>
                    (e.target.src =
                      "https://placehold.co/100x100/D4AF37/FFFFFF?text=WG")
                  }
                />
              </motion.div>
              <p className="text-gold text-lg font-medium">
                Finding your perfect home packages...
              </p>
              <div className="flex justify-center gap-2 mt-4">
                {[0, 1, 2].map((i) => (
                  <motion.div
                    key={i}
                    animate={{
                      y: [0, -10, 0],
                    }}
                    transition={{
                      duration: 0.6,
                      repeat: Infinity,
                      delay: i * 0.2,
                      ease: "easeInOut",
                    }}
                    className="w-3 h-3 bg-pink-400 rounded-full"
                  />
                ))}
              </div>
            </motion.div>
          )}

          {}
          {showSuggestions && !isHomeEvent && aiDecorSuggestions.length > 0 && (
            <motion.div
              initial={{
                opacity: 0,
                y: 20,
              }}
              animate={{
                opacity: 1,
                y: 0,
              }}
              className="mb-10"
            >
              <div className="glass-card p-6 border-4 border-purple-200/50">
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-3xl">🎨</span>
                  <h3 className="font-berkshire text-2xl text-text-dark">
                    AI Decor Inspiration
                  </h3>
                  <span className="text-xs bg-purple-100 text-purple-600 px-2 py-0.5 rounded-full">
                    ✨ New
                  </span>
                </div>

                <div className="flex flex-wrap gap-3">
                  <motion.button
                    onClick={handleGenerateDecorImage}
                    whileHover={{
                      scale: 1.02,
                    }}
                    whileTap={{
                      scale: 0.98,
                    }}
                    className="px-5 py-2 bg-gradient-to-r from-purple-400 to-purple-500 text-white rounded-full font-semibold text-sm flex items-center gap-2 shadow-lg shadow-purple-300/30"
                    disabled={isGeneratingImage}
                  >
                    {isGeneratingImage ? (
                      <>
                        <motion.div
                          animate={{
                            rotate: 360,
                          }}
                          transition={{
                            duration: 1,
                            repeat: Infinity,
                            ease: "linear",
                          }}
                        >
                          <FaMagic className="w-4 h-4" />
                        </motion.div>
                        Generating...
                      </>
                    ) : (
                      <>
                        <FaMagic className="w-4 h-4" /> Generate My Dream Decor
                      </>
                    )}
                  </motion.button>

                  <motion.button
                    onClick={() => fileInputRef.current?.click()}
                    whileHover={{
                      scale: 1.02,
                    }}
                    whileTap={{
                      scale: 0.98,
                    }}
                    className="px-5 py-2 bg-gradient-to-r from-pink-400 to-pink-500 text-white rounded-full font-semibold text-sm flex items-center gap-2 shadow-lg shadow-pink-300/30"
                  >
                    <FaUpload className="w-4 h-4" /> Upload Inspiration Image
                  </motion.button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />

                  <motion.button
                    onClick={() => setShowImageUploader(true)}
                    whileHover={{
                      scale: 1.02,
                    }}
                    whileTap={{
                      scale: 0.98,
                    }}
                    className="px-5 py-2 border-2 border-purple-300 text-purple-600 rounded-full font-semibold text-sm flex items-center gap-2"
                  >
                    <FaCamera className="w-4 h-4" /> Analyze Image
                  </motion.button>
                </div>

                {aiDecorSuggestions.length > 0 && (
                  <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                    {aiDecorSuggestions.slice(0, 2).map((decor, idx) => (
                      <motion.div
                        key={idx}
                        initial={{
                          opacity: 0,
                          y: 10,
                        }}
                        animate={{
                          opacity: 1,
                          y: 0,
                        }}
                        transition={{
                          delay: idx * 0.1,
                        }}
                        className="bg-white/80 rounded-xl p-4 border-2 border-purple-100"
                      >
                        <h4 className="font-semibold text-text-dark">
                          {decor.name}
                        </h4>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {decor.colors?.map((color, i) => (
                            <span
                              key={i}
                              className="text-xs bg-purple-50 px-2 py-0.5 rounded-full"
                            >
                              {color}
                            </span>
                          ))}
                        </div>
                        <p className="text-xs text-text-soft mt-2">
                          {decor.description}
                        </p>
                        <p className="text-xs text-maroon font-semibold mt-1">
                          ₹{(decor.price || 0).toLocaleString()}
                        </p>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {}
          {showSuggestions && !isHomeEvent && (
            <motion.div
              initial={{
                opacity: 0,
              }}
              animate={{
                opacity: 1,
              }}
              transition={{
                duration: 0.6,
              }}
              className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10"
            >
              <div className="space-y-4">
                <h3 className="font-berkshire text-xl text-text-dark flex items-center gap-2">
                  <FaBuilding className="text-gold" /> Venues
                  {filteredVenues.length > 0 && (
                    <span className="text-xs text-text-soft font-normal">
                      ({filteredVenues.length} options)
                    </span>
                  )}
                  {isLoadingVenues && (
                    <motion.div
                      animate={{
                        rotate: 360,
                      }}
                      transition={{
                        duration: 1,
                        repeat: Infinity,
                        ease: "linear",
                      }}
                    >
                      <FaRobot className="w-4 h-4 text-gold" />
                    </motion.div>
                  )}
                </h3>
                <div className="space-y-3">
                  {isLoadingVenues && [0, 1, 2].map(index => (
                    <PlannerSuggestionSkeleton key={`venue-skeleton-${index}`} index={index} withImage />
                  ))}
                  {!isLoadingVenues && filteredVenues.map((item, idx) => (
                    <motion.div
                      key={item.id}
                      initial={{
                        opacity: 0,
                        scale: 0.9,
                      }}
                      animate={{
                        opacity: 1,
                        scale: 1,
                      }}
                      transition={{
                        delay: idx * 0.1,
                        duration: 0.4,
                        type: "spring",
                        stiffness: 300,
                        damping: 20,
                      }}
                      whileHover={{
                        y: -3,
                      }}
                      className={`bg-white/85 backdrop-blur-sm rounded-xl overflow-hidden border-4 cursor-pointer transition-all duration-300 ${selectedServices.find((s) => s.id === item.id && s.category === "venues") ? "border-gold shadow-lg shadow-gold/30" : "border-maroon/15 hover:border-gold"}`}
                      onClick={() => handleSelectService("venues", item)}
                    >
                      <div className="flex gap-3 p-3">
                        <img
                          src={
                            item.images?.[0] ||
                            "https://placehold.co/100x100/D4AF37/FFFFFF?text=Venue"
                          }
                          alt={item.name}
                          className="w-20 h-20 rounded-lg object-cover"
                        />
                        <div className="flex-1">
                          <h4 className="font-semibold text-text-dark text-sm">
                            {item.name}
                          </h4>
                          <p className="text-xs text-text-soft">{userCity}</p>
                          <div className="flex justify-between items-center mt-1">
                            <span className="text-maroon font-bold text-sm">
                              ₹{item.price.toLocaleString()}
                            </span>
                            <div className="flex items-center gap-0.5">
                              <FaStar className="w-3 h-3 text-gold" />
                              <span className="text-xs">{item.rating}</span>
                            </div>
                          </div>
                          <button
                            className={`mt-1 text-xs px-3 py-1 rounded-full border-2 transition-all duration-300 ${selectedServices.find((s) => s.id === item.id && s.category === "venues") ? "bg-gold text-white border-gold" : "border-maroon text-maroon hover:bg-maroon hover:text-white"}`}
                          >
                            {selectedServices.find(
                              (s) =>
                                s.id === item.id && s.category === "venues",
                            )
                              ? "✓ Selected"
                              : "Select"}
                          </button>
                        </div>
                      </div>
                      {selectedServices.find(
                        (s) => s.id === item.id && s.category === "venues",
                      ) &&
                        showLines && (
                          <motion.div
                            initial={{
                              scaleX: 0,
                            }}
                            animate={{
                              scaleX: 1,
                            }}
                            transition={{
                              duration: 0.6,
                            }}
                            className="h-1 bg-gradient-to-r from-gold to-maroon"
                          />
                        )}
                    </motion.div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-berkshire text-xl text-text-dark flex items-center gap-2">
                  <FaPaintBrush className="text-gold" /> Decor
                  {isLoadingDecor && (
                    <motion.div
                      animate={{
                        rotate: 360,
                      }}
                      transition={{
                        duration: 1,
                        repeat: Infinity,
                        ease: "linear",
                      }}
                    >
                      <FaRobot className="w-4 h-4 text-gold" />
                    </motion.div>
                  )}
                </h3>
                <div className="space-y-3">
                  {isLoadingDecor && [0, 1, 2].map(index => (
                    <PlannerSuggestionSkeleton key={`decor-skeleton-${index}`} index={index} withImage />
                  ))}
                  {!isLoadingDecor && filteredDecor.map((item, idx) => (
                    <motion.div
                      key={item.id}
                      initial={{
                        opacity: 0,
                        scale: 0.9,
                      }}
                      animate={{
                        opacity: 1,
                        scale: 1,
                      }}
                      transition={{
                        delay: 0.3 + idx * 0.1,
                        duration: 0.4,
                        type: "spring",
                        stiffness: 300,
                        damping: 20,
                      }}
                      whileHover={{
                        y: -3,
                      }}
                      className={`bg-white/85 backdrop-blur-sm rounded-xl overflow-hidden border-4 cursor-pointer transition-all duration-300 ${selectedServices.find((s) => s.id === item.id && s.category === "decor") ? "border-gold shadow-lg shadow-gold/30" : "border-maroon/15 hover:border-gold"}`}
                      onClick={() => handleSelectService("decor", item)}
                    >
                      <div className="flex gap-3 p-3">
                        <img
                          src={
                            item.image ||
                            "https://placehold.co/100x100/D4AF37/FFFFFF?text=Decor"
                          }
                          alt={item.name}
                          className="w-20 h-20 rounded-lg object-cover"
                        />
                        <div className="flex-1">
                          <h4 className="font-semibold text-text-dark text-sm">
                            {item.name}
                          </h4>
                          <p className="text-xs text-text-soft">
                            {item.theme || item.category}
                          </p>
                          <div className="flex justify-between items-center mt-1">
                            <span className="text-maroon font-bold text-sm">
                              ₹{item.price.toLocaleString()}
                            </span>
                            <div className="flex items-center gap-0.5">
                              <FaStar className="w-3 h-3 text-gold" />
                              <span className="text-xs">{item.rating}</span>
                            </div>
                          </div>
                          <button
                            className={`mt-1 text-xs px-3 py-1 rounded-full border-2 transition-all duration-300 ${selectedServices.find((s) => s.id === item.id && s.category === "decor") ? "bg-gold text-white border-gold" : "border-maroon text-maroon hover:bg-maroon hover:text-white"}`}
                          >
                            {selectedServices.find(
                              (s) => s.id === item.id && s.category === "decor",
                            )
                              ? "✓ Selected"
                              : "Select"}
                          </button>
                        </div>
                      </div>
                      {selectedServices.find(
                        (s) => s.id === item.id && s.category === "decor",
                      ) &&
                        showLines && (
                          <motion.div
                            initial={{
                              scaleX: 0,
                            }}
                            animate={{
                              scaleX: 1,
                            }}
                            transition={{
                              duration: 0.6,
                            }}
                            className="h-1 bg-gradient-to-r from-gold to-maroon"
                          />
                        )}
                    </motion.div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-berkshire text-xl text-text-dark flex items-center gap-2">
                  <FaUtensils className="text-gold" /> Catering
                  {isLoadingCatering && (
                    <motion.div
                      animate={{
                        rotate: 360,
                      }}
                      transition={{
                        duration: 1,
                        repeat: Infinity,
                        ease: "linear",
                      }}
                    >
                      <FaRobot className="w-4 h-4 text-gold" />
                    </motion.div>
                  )}
                </h3>
                <div className="space-y-3">
                  {isLoadingCatering && [0, 1, 2].map(index => (
                    <PlannerSuggestionSkeleton key={`catering-skeleton-${index}`} index={index} />
                  ))}
                  {!isLoadingCatering && filteredCatering.map((item, idx) => (
                    <motion.div
                      key={item.id}
                      initial={{
                        opacity: 0,
                        scale: 0.9,
                      }}
                      animate={{
                        opacity: 1,
                        scale: 1,
                      }}
                      transition={{
                        delay: 0.6 + idx * 0.1,
                        duration: 0.4,
                        type: "spring",
                        stiffness: 300,
                        damping: 20,
                      }}
                      whileHover={{
                        y: -3,
                      }}
                      className={`bg-white/85 backdrop-blur-sm rounded-xl overflow-hidden border-4 cursor-pointer transition-all duration-300 ${selectedServices.find((s) => s.id === item.id && s.category === "catering") ? "border-gold shadow-lg shadow-gold/30" : "border-maroon/15 hover:border-gold"}`}
                      onClick={() => handleSelectService("catering", item)}
                    >
                      <div className="flex gap-3 p-3">
                        <img
                          src={
                            item.image ||
                            "https://placehold.co/100x100/D4AF37/FFFFFF?text=Catering"
                          }
                          alt={item.name}
                          className="w-20 h-20 rounded-lg object-cover"
                        />
                        <div className="flex-1">
                          <h4 className="font-semibold text-text-dark text-sm">
                            {item.name}
                          </h4>
                          <p className="text-xs text-text-soft">
                            {item.cuisine}
                          </p>
                          <div className="flex justify-between items-center mt-1">
                            <span className="text-maroon font-bold text-sm">
                              ₹{item.price.toLocaleString()}/plate
                            </span>
                            <div className="flex items-center gap-0.5">
                              <FaStar className="w-3 h-3 text-gold" />
                              <span className="text-xs">{item.rating}</span>
                            </div>
                          </div>
                          <p className="text-xs text-text-soft">
                            × {displayGuests} guests
                          </p>
                          <button
                            className={`mt-1 text-xs px-3 py-1 rounded-full border-2 transition-all duration-300 ${selectedServices.find((s) => s.id === item.id && s.category === "catering") ? "bg-gold text-white border-gold" : "border-maroon text-maroon hover:bg-maroon hover:text-white"}`}
                          >
                            {selectedServices.find(
                              (s) =>
                                s.id === item.id && s.category === "catering",
                            )
                              ? "✓ Selected"
                              : "Select"}
                          </button>
                        </div>
                      </div>
                      {selectedServices.find(
                        (s) => s.id === item.id && s.category === "catering",
                      ) &&
                        showLines && (
                          <motion.div
                            initial={{
                              scaleX: 0,
                            }}
                            animate={{
                              scaleX: 1,
                            }}
                            transition={{
                              duration: 0.6,
                            }}
                            className="h-1 bg-gradient-to-r from-gold to-maroon"
                          />
                        )}
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

          {}
          <AnimatePresence>
            {(showSelectedServices || counterValue > 0) && (
              <motion.div
                initial={{
                  opacity: 0,
                  y: 30,
                }}
                animate={{
                  opacity: 1,
                  y: 0,
                }}
                exit={{
                  opacity: 0,
                  y: 30,
                }}
                transition={{
                  duration: 0.5,
                  type: "spring",
                  stiffness: 300,
                  damping: 20,
                }}
                className={`glass-card p-6 mb-8 border-4 transition-all duration-700 ${magicComplete ? "border-gold shadow-[0_0_60px_rgba(212,175,55,0.15)]" : "border-gold-light"}`}
              >
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-berkshire text-xl text-text-dark flex items-center gap-2">
                    <FaCheckCircle className="text-gold" /> Your Selection (
                    {displayServices.length})
                  </h3>
                  {magicComplete && (
                    <motion.div
                      initial={{
                        scale: 0,
                      }}
                      animate={{
                        scale: 1,
                      }}
                      transition={{
                        type: "spring",
                        stiffness: 300,
                        damping: 15,
                      }}
                      className="text-gold text-sm font-semibold"
                    >
                      ✨ Event Ready
                    </motion.div>
                  )}
                </div>

                <div className="space-y-2">
                  {displayServices.map((service, idx) => (
                    <motion.div
                      key={`${service.category}-${service.id}`}
                      initial={{
                        opacity: 0,
                        x: -20,
                      }}
                      animate={{
                        opacity: 1,
                        x: 0,
                      }}
                      transition={{
                        delay: idx * 0.06,
                        duration: 0.3,
                      }}
                      className="flex items-center justify-between p-3 bg-white/50 rounded-xl"
                    >
                      <div>
                        <p className="font-semibold text-text-dark">
                          {service.name}
                        </p>
                        <p className="text-xs text-text-soft capitalize">
                          {service.category === "home-decor"
                            ? "🏠 Home Decor"
                            : service.category === "home-decor-ai"
                              ? "🤖 AI Decor"
                              : service.category === "home-menu-ai"
                                ? "🤖 AI Menu"
                                : service.category === "home-decor-custom"
                                  ? "✏️ Custom Decor"
                                  : service.category === "home-menu-custom"
                                    ? "✏️ Custom Menu"
                                    : service.category === "discounted-pack"
                                      ? `🎁 ${service.badge || "Exclusive Deal"}`
                                      : service.category ===
                                          "celebration-package"
                                        ? `🎁 ${service.badge || "Exclusive Package"}`
                                        : service.category === "ai-image"
                                          ? "🎨 AI Generated Image"
                                          : service.category}
                          {service.guests && ` (${service.guests} guests)`}
                          {service.description && ` - ${service.description}`}
                        </p>
                        {service.includes && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {service.includes.slice(0, 3).map((item, i) => (
                              <span
                                key={i}
                                className="text-[10px] text-white/50 bg-white/5 px-2 py-0.5 rounded-full"
                              >
                                ✓ {item}
                              </span>
                            ))}
                            {service.includes.length > 3 && (
                              <span className="text-[10px] text-white/30">
                                +{service.includes.length - 3}
                              </span>
                            )}
                          </div>
                        )}
                        {service.image && (
                          <div className="mt-1 w-16 h-16 rounded-lg overflow-hidden border border-gold/30">
                            <img
                              src={service.image}
                              alt="AI Generated"
                              className="w-full h-full object-cover"
                            />
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-maroon font-bold">
                          ₹{service.selectedPrice.toLocaleString()}
                        </span>
                        <button
                          onClick={() =>
                            handleRemoveSelected(service.id, service.category)
                          }
                          className="text-red-500 hover:text-red-700 transition-colors"
                        >
                          <FaTrash />
                        </button>
                      </div>
                    </motion.div>
                  ))}

                  <div className="pt-3 border-t-2 border-gold-light flex justify-between font-bold">
                    <span className="text-lg">Total Budget</span>
                    <motion.span
                      key={counterValue || totalCost}
                      initial={{
                        scale: 0.8,
                        opacity: 0,
                      }}
                      animate={{
                        scale: 1,
                        opacity: 1,
                      }}
                      transition={{
                        type: "spring",
                        stiffness: 400,
                        damping: 15,
                      }}
                      className="text-maroon text-2xl"
                    >
                      ₹{(counterValue || totalCost).toLocaleString()}
                    </motion.span>
                  </div>
                </div>

                {planComplete && !showCreateButton && (
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                    <motion.button
                      onClick={handlePlannedMyEvent}
                      whileHover={{
                        scale: 1.05,
                      }}
                      whileTap={{
                        scale: 0.95,
                      }}
                      className="px-6 py-2 bg-gradient-to-r from-green-400/20 to-emerald-400/20 text-green-600 border-2 border-green-400/40 rounded-full font-semibold text-sm flex items-center gap-2 hover:shadow-lg hover:shadow-green-400/20 transition-all duration-300"
                    >
                      <FaThumbsUp className="w-4 h-4" />
                      🎉 I Planned My Event
                    </motion.button>
                  </div>
                )}

                {showCreateButton && (
                  <motion.div
                    initial={{
                      opacity: 0,
                      y: 20,
                    }}
                    animate={{
                      opacity: 1,
                      y: 0,
                    }}
                    transition={{
                      duration: 0.5,
                      type: "spring",
                      stiffness: 300,
                      damping: 15,
                    }}
                    className="mt-6 text-center"
                  >
                    <motion.button
                      onClick={handleCreateMyEvent}
                      whileHover={{
                        scale: 1.05,
                      }}
                      whileTap={{
                        scale: 0.95,
                      }}
                      transition={{
                        type: "spring",
                        stiffness: 400,
                        damping: 15,
                      }}
                      className="px-8 py-3 bg-gradient-to-r from-gold to-gold-soft text-[#2D1B3D] rounded-full font-bold text-lg flex items-center gap-3 mx-auto shadow-xl shadow-gold/30 border-2 border-gold"
                    >
                      <span>🪔</span> Create My Event <FaArrowRight />
                    </motion.button>
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {}
          {!showCreateButton && !isHomeEvent && (
            <div className="text-center">
              {planComplete && isUserMode && (
                <motion.button
                  onClick={handleNext}
                  className="px-8 py-3 rounded-full font-semibold text-lg flex items-center gap-2 mx-auto btn-primary border-2 border-gold"
                  whileHover={{
                    scale: 1.02,
                    y: -2,
                  }}
                  whileTap={{
                    scale: 0.98,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 400,
                    damping: 15,
                  }}
                >
                  🎂 Go to Cake Builder <FaArrowRight />
                </motion.button>
              )}

              {!planComplete && selectedServices.length > 0 && !isHomeEvent && (
                <p className="text-text-soft text-sm mt-3">
                  ✨ Select at least one service from each category to complete
                  your plan
                </p>
              )}

              {selectedServices.length > 0 && !isHomeEvent && (
                <motion.button
                  onClick={goToServices}
                  whileHover={{
                    scale: 1.02,
                    y: -2,
                  }}
                  whileTap={{
                    scale: 0.98,
                  }}
                  transition={{
                    type: "spring",
                    stiffness: 400,
                    damping: 15,
                  }}
                  className="mt-3 px-6 py-2 bg-gradient-to-r from-pink-400/20 to-purple-400/20 text-purple-600 border-2 border-purple-300/50 rounded-full font-medium text-sm flex items-center gap-2 mx-auto hover:shadow-lg hover:shadow-purple-300/20 transition-all duration-300"
                >
                  <FaGift className="w-4 h-4 text-pink-500" />✨ Explore More
                  Services
                  <span className="text-xs opacity-60">→</span>
                </motion.button>
              )}

              {selectedServices.length === 0 && !isHomeEvent && (
                <p className="text-text-soft text-sm mt-3">
                  ✨ Select services to continue
                </p>
              )}
            </div>
          )}

          {!showCreateButton && isHomeEvent && planComplete && (
            <div className="text-center">
              <p className="text-text-soft text-sm mt-3">
                ✨ Your home event plan is complete! Click "I Planned My Event"
                above to save.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
export default PlanEvent;
