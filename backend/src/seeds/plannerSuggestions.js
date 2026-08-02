const venueNames = ["Pearl Grand Ballroom", "Gardenia Farmhouse", "Royal Marquee", "Skyline Rooftop", "Crystal Banquet", "Lakeside Pavilion", "Heritage Hall", "Orchid Ballroom", "The Grand Lawn", "Crown Convention Centre", "Ivory Hotel Hall", "Rosewood Estate", "Mehfil Banquet", "Sapphire Resort", "Majestic Event Hall"];
const cateringNames = ["Premium Buffet", "BBQ Feast", "Desi Thaal", "Continental Delight", "Chinese Wok Package", "Italian Pasta Bar", "Dessert Atelier", "Royal Pakistani Feast", "Mehendi Street Bazaar", "Mediterranean Table", "Pan Asian Celebration", "Pizza and Pasta Party", "Executive Lunch", "Live Shawarma Counter", "Vegetarian Garden Menu"];
const cities = ["Karachi", "Lahore", "Islamabad", "Dubai", "Riyadh"];
const venueImage = "https://images.unsplash.com/photo-1464366400600-7168b4b6d560?w=600";
const foodImage = "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=600";
const slug = value => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const decorSuggestions = [
  {
    name: "Royal Gold Theme",
    price: 100000,
    category: "luxury",
    colors: ["Gold", "Maroon"],
    image: "https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=600",
    rating: 4.9,
    description: "Luxury gold themed decor with maroon accents.",
  },
  {
    name: "Floral Paradise",
    price: 150000,
    category: "floral",
    colors: ["Pink", "White", "Green"],
    image: "https://images.unsplash.com/photo-1478144592103-25e218a04891?w=600",
    rating: 4.8,
    description: "Fresh floral arrangements with pastel colors.",
  },
  {
    name: "Vintage Charm",
    price: 80000,
    category: "vintage",
    colors: ["Cream", "Rose", "Gold"],
    image: "https://images.unsplash.com/photo-1532710093739-94719a3a8b9d?w=600",
    rating: 4.7,
    description: "Elegant vintage themed decor.",
  },
  {
    name: "Minimal Elegance",
    price: 60000,
    category: "minimal",
    colors: ["White", "Silver", "Gold"],
    image: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=600",
    rating: 4.6,
    description: "Clean, minimal decor with elegant touches.",
  },
  {
    name: "Royal Red and Gold",
    price: 120000,
    category: "luxury",
    colors: ["Red", "Gold"],
    image: "https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=600",
    rating: 4.9,
    description: "Traditional red and gold royal decor.",
  },
  {
    name: "Mughal Theme",
    price: 130000,
    category: "traditional",
    colors: ["Red", "Gold", "Green"],
    image: "https://images.unsplash.com/photo-1478144592103-25e218a04891?w=600",
    rating: 4.8,
    description: "Mughal era inspired decor with rich colors.",
  },
];

const packageSuggestions = {
  wedding: [
    ["Royal Muslim Wedding Package", 100000, "Best Value", ["Venue", "Decor", "Catering", "Stage Setup"], 200, "6 Hours"],
    ["Premium Wedding Package", 150000, "Premium", ["Venue", "Decor", "Catering", "Stage Setup", "Photography"], 300, "8 Hours"],
    ["Budget Wedding Package", 50000, "Budget Saver", ["Venue", "Decor", "Catering"], 100, "4 Hours"],
  ],
  birthday: [
    ["Classic Birthday Package", 30000, "Most Popular", ["Decor", "Cake", "Catering"], 50, "4 Hours"],
    ["Premium Birthday Package", 50000, "Premium", ["Decor", "Cake", "Catering", "Entertainment"], 80, "6 Hours"],
  ],
  engagement: [
    ["Romantic Engagement Package", 45000, "Most Loved", ["Venue", "Decor", "Catering"], 100, "5 Hours"],
  ],
  corporate: [
    ["Corporate Conference Package", 80000, "Best Value", ["Venue", "AV Setup", "Catering", "Refreshments"], 200, "8 Hours"],
  ],
  general: [
    ["Flexible Celebration Package", 45000, "Flexible", ["Decor", "Catering", "Coordination"], 100, "5 Hours"],
  ],
};

const homeDecorSuggestions = [
  [
    "garden-area",
    "Garden Area",
    15000,
    "FaTree",
    [
      ["hg1", "Intimate Garden Setup", 15000, "50 or fewer", "Fairy lights, small canopy, decorative plants", 4.6],
      ["hg2", "Medium Garden Setup", 25000, "51-100", "Fairy lights, canopy, carpeting and lighting", 4.7],
      ["hg3", "Standard Garden Setup", 35000, "101-200", "Full setup with stage, lighting and seating", 4.8],
    ],
  ],
  [
    "indoor-hall",
    "Indoor Hall",
    12000,
    "FaHome",
    [
      ["hi1", "Intimate Indoor Setup", 10000, "50 or fewer", "Wall drapes, centerpieces and soft lighting", 4.5],
      ["hi2", "Medium Indoor Setup", 18000, "51-100", "Wall drapes, ceiling decor and backdrop", 4.7],
    ],
  ],
  [
    "roof-chhat",
    "Roof/Chhat",
    18000,
    "FaSun",
    [
      ["hr1", "Intimate Roof Setup", 20000, "50 or fewer", "Small tent, string lights and floor seating", 4.6],
      ["hr2", "Medium Roof Setup", 35000, "51-100", "Tent, lighting, carpets and seating", 4.7],
    ],
  ],
  [
    "entrance-gate",
    "Entrance/Gate",
    5000,
    "FaDoorOpen",
    [
      ["he1", "Intimate Entrance Setup", 6000, "50 or fewer", "Small floral arrangement and welcome board", 4.5],
      ["he2", "Medium Entrance Setup", 10000, "51-100", "Floral arch, welcome board and lighting", 4.7],
    ],
  ],
  [
    "dining-area",
    "Dining Area",
    8000,
    "FaUtensilSpoon",
    [
      ["hd1", "Intimate Dining Setup", 5000, "50 or fewer", "Small table setup and centerpiece", 4.4],
      ["hd2", "Medium Dining Setup", 8000, "51-100", "Table setup, chair decor and food display", 4.6],
    ],
  ],
];

export const plannerSuggestions = [...venueNames.map((name, index) => ({
  slug: `venue-${slug(name)}`,
  kind: "venue",
  name,
  description: `A polished ${index % 2 ? "outdoor" : "indoor"} venue ready for weddings, celebrations, and corporate gatherings.`,
  city: cities[index % cities.length],
  country: "Pakistan",
  price: 95000 + index * 30000,
  capacity: 180 + index * 85,
  rating: 4.3 + index % 7 / 10,
  image: venueImage,
  features: ["Parking", "Stage", index % 2 ? "Outdoor" : "Air conditioned", "Lighting"],
  status: "published"
})), ...cateringNames.map((name, index) => ({
  slug: `catering-${slug(name)}`,
  kind: "catering",
  name,
  description: `A complete ${["Pakistani", "BBQ", "Continental", "Chinese", "Italian"][index % 5]} menu package for your guests.`,
  city: cities[index % cities.length],
  country: "Pakistan",
  price: 850 + index * 145,
  rating: 4.3 + index % 7 / 10,
  image: foodImage,
  cuisine: ["Pakistani", "BBQ", "Continental", "Chinese", "Italian"][index % 5],
  menu: ["Signature main", "Live station", "Fresh salad", "Dessert and drinks"],
  features: ["Menu planning", "Service staff", "Dietary options"],
  status: "published"
})), ...decorSuggestions.map(item => ({
  slug: `decor-${slug(item.name)}`,
  kind: "decor",
  ...item,
  features: ["Stage", "Lighting", "Florals"],
  status: "published",
})), ...Object.entries(packageSuggestions).flatMap(([packageGroup, packages]) => packages.map(([name, price, badge, includes, maxGuests, duration], index) => ({
  slug: `package-${packageGroup}-${index + 1}`,
  kind: "package",
  packageGroup,
  name,
  price,
  badge,
  features: includes,
  maxGuests,
  duration,
  status: "published",
}))), ...homeDecorSuggestions.map(([key, name, price, icon, packages]) => ({
  slug: `home-decor-${key}`,
  kind: "homeDecor",
  name,
  price,
  metadata: {
    key,
    icon,
  },
  packages: packages.map(([id, packageName, packagePrice, guests, description, rating]) => ({
    id,
    name: packageName,
    price: packagePrice,
    guests,
    description,
    rating,
  })),
  status: "published",
}))];
