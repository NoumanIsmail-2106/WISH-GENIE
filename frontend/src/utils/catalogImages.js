const normalizeKey = value => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");

const toAssetPath = value => {
  if (!value) return "";
  if (/^(https?:)?\/\//i.test(value) || value.startsWith("data:") || value.startsWith("/images/") || value.startsWith("/public/")) return value;
  if (value.startsWith("public/")) return `/${value.replace(/^public\//, "")}`;
  if (value.startsWith("images/")) return `/${value}`;
  return `/images/${value}`;
};

const eventImageMap = {
  "royal garden wedding": "/images/gall-Royal-Garden-Wedding.png",
  "beach wedding sunset": "/images/gall-Beach-Wedding-Sunset.png",
  "traditional mehndi ceremony": "/images/gall-Traditional-Mehndi-Ceremony.png",
  "wedding stage decor": "/images/gall-Wedding-Stage-Decor.png",
  "wedding reception hall": "/images/gall-Wedding-Reception-Hall.jfif",
  "wedding mandap setup": "/images/gall-Wedding-Mandap-Setup.avif",
  "first birthday party": "/images/gall-First-Birthday-Party.png",
  "golden birthday bash": "/images/gall-Golden-Birthday-Bash.png",
  "kids birthday carnival": "/images/gall-Kids-Birthday-Carnival.jfif",
  "birthday balloon arch": "/images/gall-Birthday-Balloon-Arch.jpg",
  "corporate annual gala": "/images/gall-Corporate-Annual-Gala.png",
  "tech conference 2025": "/images/gall-Tech-Conference-2025.png",
  "product launch event": "/images/gall-Product-Launch-Event.png",
  "corporate awards night": "/images/gall-Corporate-Awards-Night.jfif",
  "elegant white wedding cake": "/images/gall-Elegant-White-Wedding-Cake.png",
  "chocolate drip cake": "/images/gall-Chocolate-Drip-Cake.png",
  "gold leaf birthday cake": "/images/gall-Gold-Leaf-Birthday-Cake.png",
  "rainbow layer cake": "/images/gall-Rainbow-Layer-Cake.png",
  "rose gold engagement cake": "/images/gall-Rose-Gold-Engagement-Cake.png",
  "naked cake with berries": "/images/gall-Naked-Cake-with-Berries.jfif",
  "cake smash session": "/images/gall-Cake-Smash-Session.png",
  "wedding cake table": "/images/gall-Wedding-Cake-Table.png",
  "floral fantasy decor": "/images/gall-Floral-Fantasy-Decor.png",
  "royal gold theme": "/images/gall-Royal-Gold-Theme.png",
  "bohemian style setup": "/images/gall-Bohemian-Style-Setup.png",
  "minimalist modern decor": "/images/gall-Minimalist-Modern-Decor.png",
  "fairytale lighting": "/images/gall-Fairytale-Lighting.webp",
  "stage backdrop decor": "/images/gall-Stage-Backdrop-Decor.jfif",
  "ceiling floral decor": "/images/gall-Ceiling-Floral-Decor.png",
  "kids party themed setup": "/images/gall-Kids-Party-Themed-Setup.png",
  "royal floral stage": "/images/Royal-Floral-Stage.webp",
  "modern baarat": "/images/Modern-Baarat.webp",
  "luxury birthday bash": "/images/Luxury-Birthday-Bash.webp",
  "garden wedding reception": "/images/Garden-Wedding-Reception.webp",
  "classic nikkah": "/images/Classic-Nikkah.jfif",
  "royal walima": "/images/Royal-Walima.webp",
  "garden bridal brunch": "/images/Garden-Bridal-Brunch.webp",
  "modern bridal soiree": "/images/Modern-Bridal-Soiree.jfif",
  "elegant tea party": "/images/Elegant-Tea-Party.webp",
  "luxury bridal affair": "/images/Luxury-Bridal-Affair.jfif",
  "corporate annual dinner": "/images/Corporate-Annual-Dinner.jfif",
  "award ceremony": "/images/Award-Ceremony.jfif",
  "business meetup": "/images/Business-Meetup.jfif",
  "employee appreciation event": "/images/Employee-Appreciation-Event.jfif",
  "technology conference": "/images/Technology-Conference.jfif",
  "medical conference": "/images/Medical-Conference.jfif",
  "education conference": "/images/Education-Conference.jfif",
  "business summit": "/images/Business-Summit.jfif",
  "startup conference": "/images/Startup-Conference.jfif",
  "engineering conference": "/images/Engineering-Conference.jfif",
  "women in tech conference": "/images/Womenin-Tech-Conference.jfif",
  "research conference": "/images/Research-Conference.jfif",
  "healthcare summit": "/images/Healthcare-Summit.jfif"
};

const serviceImageMap = {
  "premium photography": "/images/Premium-Photography.jfif",
  "wedding photographer": "/images/Wedding-Photographer.webp",
  "event videography": "/images/Event Videography.jfif",
  "bridal makeup": "/images/Luxury-Bridal-Ensemble.webp",
  "henna artist ayesha": "/images/Traditional-Mehendi-Stage.webp",
  "henna artist fatima": "/images/Traditional-Mehendi-Stage.webp",
  "henna artist zara": "/images/Traditional-Mehendi-Stage.webp",
  "royal walk": "/images/Modern-Baarat.webp",
  "flower shower": "/images/Floral-Celebration.webp",
  "fireworks entry": "/images/Modern-Wedding-Reception.jfif",
  "dramatic entry": "/images/Royal-Wedding-Reception.webp",
  "traditional dhol": "/images/Traditional-Mehendi-Stage.webp",
  "choreographed dance": "/images/Modern-Baarat.webp",
  "glow facial": "/images/Luxury-Bridal-Affair.jfif",
  "brightening facial": "/images/Luxury-Bridal-Affair.jfif",
  "diamond bridal set": "/images/Royal-Kundan-Bridal-Set.jfif",
  "royal kundan bridal set": "/images/Royal-Kundan-Bridal-Set.jfif",
  "pearl polki wedding set": "/images/PearlPolki-Wedding-Set.jfif",
  "emerald traditional set": "/images/Emerald-Traditional-Set.jfif",
  "ruby gold bridal set": "/images/Ruby-Gold-Bridal-Set.jfif",
  "ivory pearl church wedding set": "/images/Ivory-Pearl-Church-Wedding-Set.webp",
  "custom dress match jewellery set": "/images/Custom-Dress-Match-Jewellery-Set.webp",
  "classic leather loafers": "/images/Classic-Leather-Loafers.webp",
  "oxford formal shoes": "/images/Oxford-Formal-Shoes.jfif",
  "derby wedding shoes": "/images/Derby-Wedding-Shoes.jfif",
  "embroidered khussa": "/images/Bridal-Khussa.jfif",
  "traditional mojari": "/images/Traditional-Mojari.jfif",
  "velvet wedding loafers": "/images/Velvet-Wedding-Loafers.jfif",
  "formal peshawari chappal": "/images/Formal-Peshawari-Chappal.jfif",
  "classic bridal heels": "/images/Classic-Bridal-Heels.jfif",
  "block heels": "/images/Block-Heels.jfif",
  "kitten heels": "/images/Kitten-Heels.webp",
  "embellished sandals": "/images/Embellished-Sandals.jfif",
  "bridal khussa": "/images/Bridal-Khussa.jfif",
  "platform heels": "/images/Platform-Heels.webp",
  "comfortable reception flats": "/images/Comfortable-Reception-Flats.webp",
  "elegant vanilla blossom": "/images/Elegant-Vanilla-Blossom.jfif",
  "royal chocolate luxe": "/images/Royal-Chocolate-Luxe.jfif",
  "red velvet romance": "/images/Red-Velvet-Romance.jfif",
  "floral nikkah cake": "/images/Floral-Nikkah-Cake.webp",
  "golden walima cake": "/images/Golden-Walima-Cake.jfif",
  "pearl white wedding cake": "/images/Pearl-White-Wedding-Cake.webp",
  "kids rainbow cake": "/images/Kids-Rainbow-Cake.webp",
  "corporate elegance cake": "/images/Corporate-Elegance-Cake.jfif",
  "black forest celebration": "/images/Black-Forest-Celebration.jfif",
  "luxury pistachio delight": "/images/Luxury-Pistachio-Delight.jfif"
};

const categoryFallbacks = {
  dressup: "/images/Contemporary-Indo-Western.jfif",
  jewellery: "/images/Royal-Kundan-Bridal-Set.jfif",
  footwear: "/images/Classic-Bridal-Heels.jfif",
  makeup: "/images/Luxury-Bridal-Ensemble.webp",
  henna: "/images/Traditional-Mehendi-Stage.webp",
  entry: "/images/Royal-Wedding-Reception.webp",
  facial: "/images/Luxury-Bridal-Affair.jfif",
  cakes: "/images/Floral-Nikkah-Cake.webp",
  dj: "/images/Modern-LED-Stage.webp",
  sound: "/images/Conference-Stage-Design.jfif",
  photographer: "/images/Premium-Photography.jfif",
  default: "/images/hero.png"
};

export const resolveCatalogImage = ({ title, name, category, fallback = "" }) => {
  const source = title || name || "";
  const normalized = normalizeKey(source);
  const directMatch = eventImageMap[normalized] || serviceImageMap[normalized];
  if (directMatch) return toAssetPath(directMatch);

  const categoryKey = normalizeKey(category || "");
  const categoryFallback = categoryFallbacks[categoryKey] || categoryFallbacks.default;

  const maybeFallback = fallback || categoryFallback;
  return toAssetPath(maybeFallback);
};

export const resolveGalleryImage = item => {
  const title = item?.title || item?.name || "";
  const category = item?.category || item?.eventType || item?.type || "";
  const fallback = item?.image || item?.images?.[0] || item?.url || "";
  return resolveCatalogImage({ title, category, fallback });
};
