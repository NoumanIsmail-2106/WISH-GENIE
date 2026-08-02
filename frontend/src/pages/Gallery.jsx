import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { listGallery } from '../api/catalogApi';
import { FaSearch, FaTimes, FaStar, FaCalendarAlt, FaMapMarkerAlt, FaHeart, FaShare, FaDownload, FaEye, FaMagic, FaPaintBrush, FaCamera, FaBirthdayCake, FaBriefcase, FaRing } from 'react-icons/fa';
import toast from 'react-hot-toast';
import { resolveGalleryImage } from '../utils/catalogImages';
const categories = [{
  id: "all",
  name: "All",
  icon: FaPaintBrush
}, {
  id: "wedding",
  name: "Wedding",
  icon: FaRing
}, {
  id: "birthday",
  name: "Birthday",
  icon: FaBirthdayCake
}, {
  id: "corporate",
  name: "Corporate",
  icon: FaBriefcase
}, {
  id: "cake",
  name: "Cake Designs",
  icon: FaBirthdayCake
}, {
  id: "decor",
  name: "Decor",
  icon: FaPaintBrush
}];
const categoryLabels = {
  all: "All",
  wedding: "Wedding",
  birthday: "Birthday",
  corporate: "Corporate",
  cake: "Cake",
  decor: "Decor"
};
const normalizeCategory = item => {
  const raw = `${item?.category || ""} ${item?.eventType || ""} ${item?.type || ""} ${item?.title || ""}`.toLowerCase();
  if (raw.includes("cake")) return "cake";
  if (raw.includes("decor") || raw.includes("stage") || raw.includes("mandap") || raw.includes("floral") || raw.includes("lighting")) return "decor";
  if (raw.includes("corporate") || raw.includes("conference") || raw.includes("launch") || raw.includes("awards") || raw.includes("gala")) return "corporate";
  if (raw.includes("birthday") || raw.includes("kids") || raw.includes("carnival") || raw.includes("smash")) return "birthday";
  return "wedding";
};
const userStorageKey = prefix => {
  try {
    const account = JSON.parse(localStorage.getItem("wishgenie_user") || "null");
    const userKey = account?.id || account?._id || account?.email || "guest";
    return `${prefix}_${userKey}`;
  } catch {
    return `${prefix}_guest`;
  }
};
const safeDate = value => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Recently" : date.toLocaleDateString('en-PK', {
    month: 'long',
    year: 'numeric'
  });
};
const promptFor = item => item?.prompt || item?.aiPrompt || "";
const normalizeGalleryItem = (item, index) => {
  const category = normalizeCategory(item);
  const prompt = promptFor(item);
  const rawDescription = item.description && !/^Curated .* inspiration from WishGenie\.$/i.test(item.description) ? item.description : "";
  return {
    ...item,
    id: item._id || item.id || `${category}-${index}`,
    category,
    type: categoryLabels[category],
    image: resolveGalleryImage(item),
    size: item.size || "medium",
    location: item.location || item.tags?.find(tag => String(tag).startsWith('location:'))?.slice(9) || "Pakistan",
    date: item.date || safeDate(item.createdAt),
    rating: Number(item.rating || 0).toFixed(1),
    views: Number(item.views || 0),
    description: rawDescription && rawDescription !== prompt ? rawDescription : "",
    prompt
  };
};
const plannerPromptBundle = item => ({
  venuePrompt: `Find a realistic venue that matches this gallery inspiration: ${item.prompt}`,
  decorPrompt: `Create premium decor inspired by this gallery reference: ${item.prompt}`,
  cateringPrompt: `Suggest a refined catering menu and service style that complements this event concept: ${item.prompt}`
});
const masonryCardWidth = 240;
const masonryGap = 20;
const columnCountForWidth = width => Math.max(1, Math.floor((Math.max(0, width) + masonryGap) / (masonryCardWidth + masonryGap)));
const galleryAspectRatios = {
  small: "4 / 3",
  medium: "1 / 1",
  large: "4 / 5"
};
const galleryAspectRatioFor = item => {
  const width = Number(item?.width || item?.imageWidth || item?.metadata?.width);
  const height = Number(item?.height || item?.imageHeight || item?.metadata?.height);
  if (width > 0 && height > 0) return `${width} / ${height}`;
  return item?.aspectRatio || galleryAspectRatios[item?.size] || galleryAspectRatios.medium;
};
const aspectRatioScore = ratio => {
  if (typeof ratio === "number") return ratio > 0 ? ratio : 1;
  const [width, height] = String(ratio).split("/").map(value => Number(value.trim()));
  return width > 0 && height > 0 ? width / height : 1;
};
const estimateMasonryCardHeight = item => {
  const imageHeight = masonryCardWidth / aspectRatioScore(galleryAspectRatioFor(item));
  const titleRows = Math.min(2, Math.ceil(String(item?.title || "").length / 30) || 1);
  const descriptionRows = Math.min(2, Math.ceil(String(item?.description || "").length / 58) || 1);
  return imageHeight + 58 + titleRows * 18 + descriptionRows * 18;
};
const buildMasonryColumns = (items, columnCount) => {
  const columns = Array.from({
    length: Math.max(1, columnCount)
  }, () => ({
    height: 0,
    items: []
  }));
  items.forEach((item, index) => {
    const target = columns.reduce((shortest, column) => column.height < shortest.height ? column : shortest, columns[0]);
    target.items.push({
      item,
      index
    });
    target.height += estimateMasonryCardHeight(item) + 20;
  });
  return columns.map(column => column.items);
};
function Gallery() {
  const navigate = useNavigate();
  const prefersReducedMotion = useReducedMotion();
  const masonryRef = useRef(null);
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedImage, setSelectedImage] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [masonryColumnCount, setMasonryColumnCount] = useState(() => typeof window === "undefined" ? 1 : columnCountForWidth(window.innerWidth));
  const [galleryItems, setGalleryItems] = useState([]);
  useEffect(() => {
    const updateColumnCount = () => {
      const width = masonryRef.current?.clientWidth || window.innerWidth;
      setMasonryColumnCount(columnCountForWidth(width));
    };
    updateColumnCount();
    const observer = typeof ResizeObserver !== "undefined" && masonryRef.current ? new ResizeObserver(updateColumnCount) : null;
    if (observer && masonryRef.current) observer.observe(masonryRef.current);
    window.addEventListener("resize", updateColumnCount);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", updateColumnCount);
    };
  }, []);
  useEffect(() => {
    let active = true;
    listGallery({
      limit: 250
    }).then(response => {
      if (!active) return;
      setGalleryItems((response.data || []).map(normalizeGalleryItem).filter(item => item.image));
    }).catch(() => {
      if (active) setGalleryItems([]);
    });
    return () => {
      active = false;
    };
  }, []);
  const filteredImages = useMemo(() => galleryItems.filter(item => {
    const matchesCategory = activeCategory === "all" || item.category === activeCategory;
    const searchable = [item.title, item.type, item.category, item.location, item.description, item.prompt, ...(item.tags || [])].filter(Boolean).join(" ").toLowerCase();
    const matchesSearch = searchQuery.trim() === "" || searchable.includes(searchQuery.trim().toLowerCase());
    return matchesCategory && matchesSearch;
  }), [activeCategory, galleryItems, searchQuery]);
  const activeMasonryColumnCount = Math.max(1, Math.min(masonryColumnCount, filteredImages.length || 1));
  const masonryColumns = useMemo(() => buildMasonryColumns(filteredImages, activeMasonryColumnCount), [filteredImages, activeMasonryColumnCount]);
  const masonryMaxWidth = `${activeMasonryColumnCount * masonryCardWidth + (activeMasonryColumnCount - 1) * masonryGap}px`;
  const galleryFilterKey = `${activeCategory}-${searchQuery.trim().toLowerCase() || "all"}`;
  const openModal = image => {
    setSelectedImage(image);
    setIsModalOpen(true);
  };
  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedImage(null);
  };
  const planSimilarEvent = () => {
    if (!selectedImage) return;
    const item = normalizeGalleryItem(selectedImage, 0);
    const prompt = item.prompt || promptFor(item);
    if (!prompt) {
      toast.error("This inspiration does not have a saved AI prompt yet.");
      return;
    }
    if (item.category === "cake") {
      sessionStorage.setItem("wishgenie_cake_builder_prompt", JSON.stringify({
        prompt,
        sourceTitle: item.title,
        occasion: item.title?.toLowerCase().includes("birthday") ? "birthday" : item.title?.toLowerCase().includes("engagement") ? "engagement" : "wedding"
      }));
      toast.success(`Cake Builder prompt loaded from "${item.title}".`);
      navigate('/cake-builder');
      return;
    }
    const key = userStorageKey("wishgenie_active_planner");
    let existing = {};
    try {
      existing = JSON.parse(sessionStorage.getItem(key) || "{}") || {};
    } catch {
      existing = {};
    }
    const prompts = plannerPromptBundle({
      ...item,
      prompt
    });
    const nextPlan = item.category === "decor" ? {
      ...existing,
      step: "decor",
      decorPrompt: prompt,
      gallerySource: {
        id: item.id,
        title: item.title,
        category: item.category,
        prompt
      }
    } : {
      ...existing,
      step: "religion",
      religion: null,
      mode: null,
      event: null,
      areas: [],
      venueChoice: null,
      venueData: null,
      guidedSelectedVenue: null,
      decorData: null,
      cateringData: null,
      selectedServices: [],
      venueSuggestions: [],
      cateringSuggestions: [],
      ...prompts,
      gallerySource: {
        id: item.id,
        title: item.title,
        category: item.category,
        prompt
      }
    };
    sessionStorage.setItem(key, JSON.stringify(nextPlan));
    toast.success(`Planner prompt loaded from "${item.title}".`);
    navigate('/plan-event');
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
          <span className="section-badge">
            <FaCamera className="h-4 w-4" /> Inspiration Gallery
          </span>
          <h1 className="mt-3 font-berkshire text-3xl text-text-dark md:text-4xl">
            Event Inspiration Gallery
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-base font-semibold text-maroon">
            Premium ideas for weddings, birthdays, corporate events, decor and cakes.
          </p>
          <p className="mx-auto mt-2 max-w-3xl text-sm leading-6 text-text-soft">
            Curated visuals with refined prompts for realistic venues, immersive decor, thoughtful menus and custom cake designs.
          </p>
        </motion.section>

        {}
        <div className="max-w-md mx-auto mb-8">
          <div className="relative">
            <FaSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-text-soft" />
            <input type="text" placeholder="Search gallery... (e.g., garden wedding, pink cake)" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="w-full pl-12 pr-4 py-3 bg-white/50 border-2 border-maroon/20 rounded-full focus:border-gold focus:outline-none transition-colors text-text-dark placeholder-text-soft/50" />
            {searchQuery && <button onClick={() => setSearchQuery("")} className="absolute right-4 top-1/2 -translate-y-1/2 text-text-soft hover:text-maroon">
                <FaTimes />
              </button>}
          </div>
        </div>

        {}
        <div className="flex flex-wrap justify-center gap-3 mb-10">
          {categories.map(category => {
          const CategoryIcon = category.icon;
          return <button key={category.id} onClick={() => setActiveCategory(category.id)} className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-semibold leading-none transition-all duration-300 ${activeCategory === category.id ? "bg-gradient-to-r from-maroon to-maroon-light text-white shadow-lg shadow-maroon/15" : "border-2 border-maroon/15 bg-white/60 text-text-dark hover:-translate-y-0.5 hover:border-gold hover:bg-white/80"}`}>
                <CategoryIcon className="h-4 w-4 shrink-0" />
                <span>{category.name}</span>
                {activeCategory === category.id && <span className="bg-white/20 rounded-full px-1.5 py-0.5 text-xs">
                    {filteredImages.length}
                  </span>}
              </button>;
        })}
        </div>

        {}
        {filteredImages.length === 0 ? <div className="text-center py-12">
            <p className="text-text-soft">No images found. Try another search or category.</p>
          </div> : <div ref={masonryRef} className="w-full">
            <div className="mx-auto grid w-full items-start gap-5" style={{
              gridTemplateColumns: `repeat(${activeMasonryColumnCount}, minmax(0, 1fr))`,
              maxWidth: masonryMaxWidth
            }}>
              {masonryColumns.map((column, columnIndex) => <div key={`${galleryFilterKey}-column-${columnIndex}`} className="flex min-w-0 flex-col gap-5">
              {column.map(({ item: image, index: idx }) => <motion.div key={`${galleryFilterKey}-${image.id}`} initial={prefersReducedMotion ? false : {
              opacity: 0,
              y: 34,
              scale: 0.96,
              rotate: idx % 2 === 0 ? -0.8 : 0.8
            }} whileInView={prefersReducedMotion ? undefined : {
              opacity: 1,
              y: 0,
              scale: 1,
              rotate: 0
            }} viewport={prefersReducedMotion ? undefined : {
              once: false,
              amount: 0.18,
              margin: "0px 0px -8% 0px"
            }} transition={prefersReducedMotion ? {
              duration: 0
            } : {
              type: "spring",
              stiffness: 92,
              damping: 18,
              mass: 0.75,
              delay: Math.min(0.22, (idx % Math.max(1, activeMasonryColumnCount * 2)) * 0.035 + columnIndex * 0.015)
            }} whileHover={prefersReducedMotion ? undefined : {
              y: -6,
              scale: 1.012
            }} className="group relative w-full cursor-pointer overflow-hidden rounded-[1.65rem] border border-maroon/10 bg-white/75 p-2 shadow-[0_14px_35px_rgba(139,42,92,.09)] backdrop-blur-sm transition-shadow duration-300 will-change-transform hover:shadow-[0_24px_50px_rgba(139,42,92,.16)]" onClick={() => openModal(image)}>
                <div className="relative overflow-hidden rounded-[1.25rem] bg-maroon/5" style={{
                aspectRatio: galleryAspectRatioFor(image)
              }}>
                  <img src={image.image} alt={image.title} className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105" loading="lazy" />
                  {}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                    <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
                      <h3 className="text-sm font-semibold leading-snug">{image.title}</h3>
                      <div className="flex items-center gap-3 mt-1 text-xs text-gold-soft">
                        <span className="flex items-center gap-1">
                          <FaStar className="w-2 h-2" /> {image.rating}
                        </span>
                        <span className="flex items-center gap-1">
                          <FaEye className="w-2 h-2" /> {image.views}
                        </span>
                      </div>
                    </div>
                  </div>
                  {}
                  <div className="absolute left-2 top-2 inline-flex items-center rounded-full bg-maroon/90 px-2.5 py-1 text-xs font-semibold leading-none text-white shadow-sm backdrop-blur-sm">
                    {image.type}
                  </div>
                </div>
                <div className="px-2 pb-2 pt-3">
                  <h3 className="line-clamp-1 text-sm font-semibold text-text-dark">{image.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-5 text-text-soft">{image.description}</p>
                </div>
              </motion.div>)}
              </div>)}
            </div>
          </div>}

        {}
        <AnimatePresence>
          {isModalOpen && selectedImage && <motion.div initial={{
          opacity: 0
        }} animate={{
          opacity: 1
        }} exit={{
          opacity: 0
        }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md" onClick={closeModal}>
              <motion.div initial={{
            scale: 0.9,
            opacity: 0,
            y: 50
          }} animate={{
            scale: 1,
            opacity: 1,
            y: 0
          }} exit={{
            scale: 0.9,
            opacity: 0,
            y: 50
          }} className="relative w-full max-w-5xl mx-4 max-h-[90vh] overflow-y-auto rounded-3xl bg-white/95 backdrop-blur-lg" onClick={e => e.stopPropagation()}>
                {}
                <button onClick={closeModal} className="absolute top-4 right-4 z-10 w-10 h-10 bg-black/50 rounded-full flex items-center justify-center text-white hover:bg-maroon transition-colors">
                  <FaTimes className="w-5 h-5" />
                </button>

                <div className="grid md:grid-cols-2 gap-0">
                  {}
                  <div className="relative min-h-[400px] md:min-h-[500px]">
                    <img src={selectedImage.image} alt={selectedImage.title} className="w-full h-full object-cover rounded-t-3xl md:rounded-l-3xl md:rounded-tr-none" />
                    <div className="absolute bottom-4 left-4 flex gap-2">
                      <button className="bg-white/20 backdrop-blur-sm rounded-full p-2 text-white hover:bg-maroon transition-colors">
                        <FaHeart />
                      </button>
                      <button className="bg-white/20 backdrop-blur-sm rounded-full p-2 text-white hover:bg-maroon transition-colors">
                        <FaShare />
                      </button>
                      <button className="bg-white/20 backdrop-blur-sm rounded-full p-2 text-white hover:bg-maroon transition-colors">
                        <FaDownload />
                      </button>
                    </div>
                  </div>

                  {}
                  <div className="p-6 md:p-8 overflow-y-auto max-h-[90vh]">
                    {}
                    <div className="flex items-start justify-between mb-4">
                      <h2 className="font-berkshire text-2xl md:text-3xl text-text-dark">
                        {selectedImage.title}
                      </h2>
                      <span className="bg-gradient-to-r from-maroon to-maroon-light text-white px-3 py-1 rounded-full text-sm">
                        {selectedImage.type}
                      </span>
                    </div>

                    {}
                    <div className="flex items-center gap-2 mb-4">
                      <div className="flex items-center gap-0.5">
                        {[...Array(5)].map((_, i) => <FaStar key={i} className={`w-4 h-4 ${i < Math.floor(selectedImage.rating) ? 'text-gold' : 'text-gray-300'}`} />)}
                      </div>
                      <span className="text-text-dark font-semibold">{selectedImage.rating}</span>
                      <span className="text-text-soft text-sm">({selectedImage.views} views)</span>
                    </div>

                    {}
                    <div className="flex flex-wrap gap-4 mb-6 p-4 bg-white/50 rounded-2xl">
                      <div className="flex items-center gap-2 text-text-dark">
                        <FaMapMarkerAlt className="text-gold" />
                        <span>{selectedImage.location}</span>
                      </div>
                      <div className="flex items-center gap-2 text-text-dark">
                        <FaCalendarAlt className="text-gold" />
                        <span>{selectedImage.date}</span>
                      </div>
                    </div>

                    {}
                    <div className="mb-6">
                      <h3 className="font-berkshire text-xl text-text-dark mb-2">About This Inspiration</h3>
                      <p className="text-text-soft leading-relaxed">
                        {selectedImage.description || "A refined WishGenie inspiration with thoughtful styling, realistic details, and a premium celebration mood."}
                      </p>
                      <div className="mt-4 rounded-2xl border border-gold/35 bg-[#fff8eb]/70 p-4">
                        <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-maroon">AI Inspiration Prompt</h4>
                        <p className="mt-2 text-sm leading-6 text-text-dark">
                          {selectedImage.prompt}
                        </p>
                      </div>
                    </div>

                    {}
                    <div className="mb-6">
                      <h3 className="font-berkshire text-xl text-text-dark mb-3">Event Highlights</h3>
                      <div className="flex flex-wrap gap-2">
                        <span className="px-3 py-1 bg-maroon/10 text-maroon rounded-full text-sm inline-flex items-center gap-1"><FaMagic className="w-3 h-3" /> Premium Decor</span>
                        <span className="px-3 py-1 bg-maroon/10 text-maroon rounded-full text-sm inline-flex items-center gap-1"><FaPaintBrush className="w-3 h-3" /> Custom Design</span>
                        <span className="px-3 py-1 bg-maroon/10 text-maroon rounded-full text-sm inline-flex items-center gap-1"><FaCamera className="w-3 h-3" /> Professional Photography</span>
                        <span className="px-3 py-1 bg-maroon/10 text-maroon rounded-full text-sm inline-flex items-center gap-1"><FaHeart className="w-3 h-3" /> Personalized Service</span>
                      </div>
                    </div>

                    {}
                    <button onClick={planSimilarEvent} className="w-full bg-gradient-to-r from-maroon to-maroon-light text-white py-3 rounded-full font-semibold flex items-center justify-center gap-2 hover:shadow-xl transition-all duration-300">
                      Plan Similar Event <FaMagic />
                    </button>

                    {}
                    <p className="text-center text-text-soft text-xs mt-4">
                      Want to share your event photos? Contact us to feature your celebration!
                    </p>
                  </div>
                </div>
              </motion.div>
            </motion.div>}
        </AnimatePresence>

        {}
        <div className="text-center mt-8 text-text-soft text-sm">
          Found {filteredImages.length} {filteredImages.length === 1 ? 'image' : 'images'}
        </div>
      </div>
    </div>;
}
export default Gallery;
