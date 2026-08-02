const dressNames = {
  "Muslim Wedding": {
    Male: ["Ivory Embroidered Sherwani", "Classic Prince Coat", "Midnight Walima Suit", "Heritage Achkan", "Pastel Nikkah Kurta Set", "Velvet Baraat Sherwani", "Jodhpuri Formal Set", "Minimal Nikkah Ensemble", "Contemporary Indo-Western", "Ivory Waistcoat Set", "Embroidered Kurta Pajama", "Classic Reception Tuxedo"],
    Female: ["Ivory Nikkah Lehenga", "Mehendi Sharara", "Mayo Silk Dress", "Walima Maxi", "Red Bridal Lehenga", "Traditional Gharara", "Pastel Engagement Gown", "Maroon Bridal Pishwas", "Gold Reception Lehenga", "Floral Bridal Shower Dress", "Contemporary Saree", "Luxury Bridal Ensemble"]
  },
  "Christian Wedding": {
    Male: ["Classic Black Tuxedo", "Navy Three-Piece Suit", "White Dinner Jacket", "Church Ceremony Formal Suit", "Modern Groom Tuxedo", "Charcoal Tailored Suit", "Reception Velvet Jacket", "Formal Waistcoat Ensemble", "Burgundy Reception Suit", "Beige Day-Ceremony Suit", "Luxury Midnight Tuxedo", "Black Tie Evening Suit"],
    Female: ["Classic White Wedding Gown", "Lace Church Gown", "Satin A-Line Bridal Dress", "Cathedral Train Gown", "Minimal White Gown", "Reception Evening Gown", "Engagement Cocktail Dress", "Floral Bridal Shower Dress", "Mermaid Wedding Gown", "Ball-Gown Bridal Dress", "Modest Church Wedding Gown", "Luxury Beaded Reception Gown"]
  }
};
const dressOccasions = {
  "Muslim Wedding": {
    Male: ["Engagement", "Nikkah", "Mehendi", "Baraat", "Walima"],
    Female: ["Bridal Shower", "Engagement", "Mayo", "Mehendi", "Nikkah", "Baraat", "Walima"]
  },
  "Christian Wedding": {
    Male: ["Engagement", "Church Wedding Ceremony", "Wedding Reception"],
    Female: ["Bridal Shower", "Engagement", "Church Wedding Ceremony", "Wedding Reception"]
  }
};
const jewellery = [["Royal Kundan Bridal Set", "Baraat", "Gold", "Kundan", "https://images.unsplash.com/photo-1617038220319-276d3cfab638?w=900"], ["Pearl & Polki Wedding Set", "Nikkah", "Rose Gold", "Pearl & Polki", "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=900"], ["Emerald Traditional Set", "Mehendi", "Antique Gold", "Emerald", "https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=900"], ["Ruby Gold Bridal Set", "Baraat", "Gold", "Ruby", "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=900"], ["Ivory Pearl Church Wedding Set", "Church Wedding Ceremony", "Silver", "Ivory Pearl", "https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=900"], ["Custom Dress-Match Jewellery Set", "Any celebration", "Gold", "Dress-matched stones", "https://images.unsplash.com/photo-1599458252573-56ae36120de1?w=900"]];
const footwearImages = ["https://images.unsplash.com/photo-1549298916-b41d501d3772?w=900", "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=900", "https://images.unsplash.com/photo-1515347619252-60a4bf4fff4f?w=900", "https://images.unsplash.com/photo-1560343090-f0409e92791a?w=900", "https://images.unsplash.com/photo-1603808033192-082d6919d3e1?w=900", "https://images.unsplash.com/photo-1552346154-21d32810aba3?w=900", "https://images.unsplash.com/photo-1603487742131-4160ec999306?w=900"];
const footwear = {
  Male: ["Classic Leather Loafers", "Oxford Formal Shoes", "Derby Wedding Shoes", "Embroidered Khussa", "Traditional Mojari", "Velvet Wedding Loafers", "Formal Peshawari Chappal"],
  Female: ["Classic Bridal Heels", "Block Heels", "Kitten Heels", "Embellished Sandals", "Bridal Khussa", "Platform Heels", "Comfortable Reception Flats"]
};
const cakeNames = ["Elegant Vanilla Blossom", "Royal Chocolate Luxe", "Red Velvet Romance", "Floral Nikkah Cake", "Golden Walima Cake", "Pearl White Wedding Cake", "Kids Rainbow Cake", "Corporate Elegance Cake", "Black Forest Celebration", "Luxury Pistachio Delight"];
const basics = [["Premium Photography", "photographer", 60000, "Professional photography and videography", "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=400"], ["Wedding Photographer", "photographer", 50000, "Specialized wedding photography", "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=400"], ["Event Videography", "photographer", 70000, "Cinematic event videography", "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=400"], ["Bridal Makeup", "makeup", 25000, "Professional bridal makeup artist", "https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?w=400"], ["Henna Artist - Ayesha", "henna", 15000, "Expert henna artist - Arabic designs", "https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=400"], ["Henna Artist - Fatima", "henna", 20000, "Premium henna artist - Heavy bridal", "https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=400"], ["Henna Artist - Zara", "henna", 12000, "Creative henna designs", "https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=400"], ["Royal Walk", "entry", 30000, "Grand royal entrance with lights", "https://images.unsplash.com/photo-1519741497674-611481863552?w=400"], ["Flower Shower", "entry", 25000, "Romantic flower petal shower", "https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=400"], ["Fireworks Entry", "entry", 50000, "Dramatic fireworks entrance", "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=400"], ["Dramatic Entry", "entry", 40000, "Theatrical dramatic entrance", "https://images.unsplash.com/photo-1519741497674-611481863552?w=400"], ["Traditional Dhol", "entry", 20000, "Traditional dhol and dance entry", "https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=400"], ["Choreographed Dance", "entry", 60000, "Professional choreographed dance entry", "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=400"], ["Glow Facial", "facial", 8000, "Instant glow facial for bridal", "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=400"], ["Bridal Facial Pack", "facial", 15000, "Complete bridal facial treatment", "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=400"], ["Gold Facial", "facial", 25000, "Luxury gold facial treatment", "https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=400"], ["Professional DJ", "dj", 40000, "Professional DJ with sound system", "https://images.unsplash.com/photo-1571266028243-3716f02d2d1d?w=400"], ["Premium Sound System", "sound", 30000, "Professional sound system", "https://images.unsplash.com/photo-1598653222000-6b7b7a552625?w=400"]];
const slug = value => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const record = (name, category, price, description, image, metadata = {}) => ({
  slug: `service-${category}-${slug(metadata.catalogueKey || name)}`,
  name,
  category,
  price,
  description,
  images: [image],
  status: "published",
  availability: "available",
  metadata: {
    rating: 4.8,
    reviews: 40,
    location: "Karachi",
    features: [],
    ...metadata
  }
});
export const serviceCatalogue = [...basics.map(([name, category, price, description, image]) => record(name, category, price, description, image)), ...jewellery.map(([name, occasion, metal, gemstone, image], index) => record(name, "jewellery", 22000 + index * 4500, "Female bridal jewellery set with coordinated necklace, earrings and finishing pieces.", image, {
  occasion,
  metal,
  gemstone,
  items: ["Necklace", "Earrings", "Ring", "Maang Tikka", "Nath"],
  features: ["Female bridal set", "Purchase only"],
  reviews: 30 + index
})), ...Object.entries(footwear).flatMap(([gender, names]) => names.map((name, index) => record(name, "footwear", 9000 + index * 1700, "Celebration footwear selected for comfort, finish and a complete wedding look.", footwearImages[index], {
  gender,
  occasion: gender === "Female" ? "Reception" : "Baraat",
  material: gender === "Female" ? "Satin & embellished textile" : "Leather & suede",
  sizes: ["39", "40", "41", "42", "43"],
  colors: ["Ivory", "Gold", "Black"],
  comfort: `${4 + index % 2}/5`,
  heel: gender === "Female" ? ["Flat", "1-2 inch", "2-3 inch", "3-4 inch"][index % 4] : "Regular Fit",
  reviews: 22 + index
}))), ...Object.entries(dressNames).flatMap(([tradition, groups]) => Object.entries(groups).flatMap(([gender, names]) => dressOccasions[tradition][gender].flatMap(occasion => names.map((name, index) => record(name, "dressup", 28000 + index * 4200, `${occasion} attire tailored for a refined ${tradition.toLowerCase()} celebration.`, `${gender === "Male" ? "https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=900" : "https://images.unsplash.com/photo-1594552072238-b8a33785b261?w=900"}&sig=${index}`, {
  catalogueKey: `${tradition}-${gender}-${occasion}-${index + 1}`,
  gender,
  tradition,
  occasion,
  fabric: ["Silk blend", "Velvet", "Raw silk", "Chiffon", "Premium suiting"][index % 5],
  sizes: ["S", "M", "L", "XL"],
  features: ["Purchase or rent", "Custom fitting", "Event-date delivery"],
  rentalPrice: Math.round((28000 + index * 4200) * 0.19),
  rentalPricing: {
    "2-days": Math.round((28000 + index * 4200) * 0.19),
    "3-days": Math.round((28000 + index * 4200) * 0.23),
    "5-days": Math.round((28000 + index * 4200) * 0.28)
  },
  refundableSecurityDeposit: Math.round((28000 + index * 4200) * 0.11),
  reviews: 30 + index
}))))), ...cakeNames.map((name, index) => record(name, "cakes", 8000 + index * 500, "Signature celebration cake.", `/images/services/cakes/signature-${index + 1}.jpg`, {
  flavor: ["Vanilla", "Chocolate", "Red Velvet", "Vanilla", "Pistachio", "Vanilla", "Chocolate", "Black Forest", "Black Forest", "Pistachio"][index],
  event: ["Wedding", "Reception", "Engagement", "Nikkah", "Walima", "Church Wedding", "Birthday", "Corporate", "Birthday", "Celebration"][index],
  servings: 12 + index * 2
}))];
