const prompts = {
  "Royal Garden Wedding":
    "Create a realistic luxury outdoor garden wedding in Lahore at golden hour, with an ivory rose and blush peony floral arch, a polished aisle runner, symmetrical guest seating, candlelit tables, soft fairy lights in mature trees, and refined royal Pakistani wedding styling.",
  "Beach Wedding Sunset":
    "Generate a romantic beach wedding ceremony at sunset in Karachi, with a natural wooden aisle, ivory fabric draping, seashell and pampas accents, warm lantern lighting, low floral arrangements, and an elegant oceanfront reception mood.",
  "Traditional Mehndi Ceremony":
    "Design a vibrant premium Mehndi celebration with marigold garlands, yellow and green drapes, brass lanterns, dholki seating, patterned floor cushions, floral swings, warm festive lighting, and a joyful South Asian wedding atmosphere.",
  "Wedding Stage Decor":
    "Create a regal wedding stage with a layered floral backdrop, crystal chandeliers, carved royal seating, ivory and champagne drapery, gold accent tables, balanced uplighting, and a polished indoor reception finish.",
  "First Birthday Party":
    "Generate a soft pastel first birthday setup with a balloon arch, teddy bear details, child-safe dessert table, custom one-year cake, floral mini backdrop, gentle lighting, and a premium family celebration feel.",
  "Golden Birthday Bash":
    "Create a luxury gold birthday celebration with metallic balloon clusters, champagne and ivory table styling, glittering cake station, warm spotlighting, elegant lounge seating, and a refined party atmosphere.",
  "Kids Birthday Carnival":
    "Design a colorful kids carnival birthday with striped booths, playful balloon columns, cotton candy station, game corners, bright signage, safe activity zones, and cheerful daylight photography.",
  "Corporate Annual Gala":
    "Create a premium corporate annual gala dinner with a modern stage, warm amber lighting, branded backdrop, elegant round tables, floral centerpieces, award podium, and a polished black-tie business event mood.",
  "Tech Conference 2025":
    "Generate a modern technology conference setup with a clean LED stage, keynote seating, sponsor panels, networking lounge, cool white and blue lighting, registration desk, and professional business ambience.",
  "Product Launch Event":
    "Design an upscale product launch event with a dramatic reveal stage, interactive product displays, media wall, cocktail-height networking tables, focused spotlighting, and a sleek brand-forward environment.",
  "Elegant White Wedding Cake":
    "Create a realistic three-tier white wedding cake with delicate sugar flowers, subtle lace piping, pearl details, edible gold leaf, a premium cake stand, and soft studio lighting against an elegant reception backdrop.",
  "Chocolate Drip Cake":
    "Generate a decadent chocolate drip cake with glossy ganache, fresh berries, chocolate shards, layered buttercream texture, premium bakery styling, and a realistic close-up dessert photography look.",
  "Gold Leaf Birthday Cake":
    "Create a luxury birthday cake with smooth ivory buttercream, edible gold leaf, dark chocolate accents, refined piping, a simple premium topper, and dramatic warm studio lighting.",
  "Rainbow Layer Cake":
    "Generate a colorful rainbow layer birthday cake with clean buttercream edges, bright interior layers, tasteful sprinkles, playful candles, and a polished bakery display setting.",
  "Rose Gold Engagement Cake":
    "Create an elegant rose gold engagement cake with blush florals, pearl accents, lace-inspired piping, metallic rose-gold detailing, and a refined romantic dessert-table presentation.",
  "Floral Fantasy Decor":
    "Design an immersive floral fantasy event decor concept with hanging greenery, cascading white and blush flowers, candlelit tables, soft ceiling lights, and a dreamy luxury celebration ambience.",
  "Royal Gold Theme":
    "Generate a royal gold event decor setup with velvet seating, gold drapery, chandelier lighting, ornate stage furniture, ivory florals, and a polished palace-inspired reception look.",
  "Bohemian Style Setup":
    "Create a premium bohemian event setup with pampas grass, macrame accents, rattan seating, earthy neutral linens, low floral arrangements, warm string lights, and an intimate outdoor celebration feel.",
  "Minimalist Modern Decor":
    "Design a minimalist modern event decor setup with clean geometric frames, white florals, matte neutral tables, slim black accents, warm pin lighting, and a sleek upscale finish.",
  "Fairytale Lighting":
    "Generate a magical fairytale lighting design with layered fairy lights, lantern clusters, candles, soft floral touches, reflective tableware, and a dreamy evening celebration atmosphere.",
  "Wedding Mandap Setup":
    "Create a traditional luxury wedding mandap with floral pillars, an elegant canopy, sacred ceremony seating, ivory and gold textiles, fresh garlands, and balanced warm lighting.",
  "Birthday Balloon Arch":
    "Design a premium birthday entrance with a giant pastel balloon arch, floral accents, personalized signage, photo-ready backdrop, coordinated dessert table, and soft celebration lighting.",
  "Corporate Awards Night":
    "Generate a polished corporate awards night with a red carpet entrance, trophy display, elegant stage lighting, branded photo wall, dinner seating, and a formal premium event atmosphere.",
  "Naked Cake with Berries":
    "Create a rustic naked cake with visible cream layers, fresh berries, edible flowers, powdered sugar, natural wooden cake stand, and soft daylight bakery photography.",
  "Stage Backdrop Decor":
    "Design a premium stage backdrop with a floral wall, layered drapery, tasteful neon name sign, gold plinths, balanced uplighting, and a clean event photography composition.",
  "Wedding Reception Hall":
    "Generate a grand wedding reception hall with crystal chandeliers, round tables, ivory linens, gold chairs, tall floral centerpieces, ambient uplighting, and a luxury hotel ballroom feel.",
  "Kids Party Themed Setup":
    "Create a playful kids party setup with character-inspired decor, bright balloons, candy bar, activity station, themed tableware, and a polished family-friendly event environment.",
  "Cake Smash Session":
    "Generate a cheerful cake smash scene with a colorful small cake, soft backdrop, balloon garland, child-safe props, pastel floor styling, and bright natural photography.",
  "Ceiling Floral Decor":
    "Design a breathtaking ceiling floral installation with suspended greenery, blush and ivory flowers, fairy lights, elegant table styling below, and a luxurious indoor reception atmosphere.",
  "Wedding Cake Table":
    "Create a beautifully styled wedding cake table with a floral backdrop, premium cake stand, candle accents, coordinated linens, soft spotlighting, and an elegant reception display.",
};

const item = (
  title,
  category,
  image,
  size,
  location,
  date,
  rating,
  views,
  description,
) => ({
  title,
  category,
  eventType: category,
  type: category === "cake" ? "Cake" : category[0].toUpperCase() + category.slice(1),
  image,
  size,
  location,
  date,
  rating,
  views,
  description,
  prompt: prompts[title],
  tags: [`location:${location}`, category, "inspiration"],
  status: "published",
});

export const galleryCatalogue = [
  item("Royal Garden Wedding", "wedding", "https://images.unsplash.com/photo-1519741497674-611481863552?w=600", "large", "Lahore, Pakistan", "June 2025", 4.9, 1245, "A magnificent garden wedding setup with floral arches, elegant seating, and dreamy lighting creating a royal atmosphere."),
  item("Beach Wedding Sunset", "wedding", "https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=400", "medium", "Karachi, Pakistan", "March 2025", 4.8, 892, "Beautiful beach wedding ceremony with sunset backdrop, seashell decor, and romantic lighting."),
  item("Traditional Mehndi Ceremony", "wedding", "https://images.unsplash.com/photo-1537633552985-df8429e5808b?w=600", "large", "Islamabad, Pakistan", "January 2025", 4.9, 1567, "Vibrant mehndi ceremony with yellow theme, flower decorations, and traditional dholki."),
  item("Wedding Stage Decor", "wedding", "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=400", "medium", "Lahore, Pakistan", "February 2025", 4.7, 734, "Elegant wedding stage with floral backdrop, chandeliers, and royal seating arrangement."),
  item("First Birthday Party", "birthday", "https://images.unsplash.com/photo-1530103862676-de8c9debad1d?w=400", "medium", "Karachi, Pakistan", "May 2025", 4.8, 623, "Cute first birthday celebration with pastel theme, balloon arch, and custom cake."),
  item("Golden Birthday Bash", "birthday", "https://images.unsplash.com/photo-1472653431158-6364773b2a56?w=600", "large", "Lahore, Pakistan", "April 2025", 4.9, 987, "Luxurious golden themed birthday party with gold balloons, glitter decor, and elegant setup."),
  item("Kids Birthday Carnival", "birthday", "https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=400", "small", "Islamabad, Pakistan", "March 2025", 4.7, 456, "Fun-filled carnival themed birthday party with games, cotton candy, and colorful decorations."),
  item("Corporate Annual Gala", "corporate", "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=600", "large", "Karachi, Pakistan", "December 2024", 4.8, 1123, "Grand corporate annual gala dinner with elegant table settings, stage lighting, and entertainment."),
  item("Tech Conference 2025", "corporate", "https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=400", "medium", "Lahore, Pakistan", "November 2024", 4.6, 789, "Professional tech conference setup with modern stage, LED screens, and networking areas."),
  item("Product Launch Event", "corporate", "https://images.unsplash.com/photo-1556761175-4b46a572b786?w=400", "small", "Islamabad, Pakistan", "October 2024", 4.7, 567, "Exciting product launch event with interactive displays, press coverage, and celebrity host."),
  item("Elegant White Wedding Cake", "cake", "https://images.unsplash.com/photo-1535141192574-5d4897c12636?w=600", "large", "Lahore, Pakistan", "June 2025", 4.9, 2134, "Stunning 3-tier white wedding cake with delicate floral details and gold leaf accents."),
  item("Chocolate Drip Cake", "cake", "https://images.unsplash.com/photo-1578985545062-69928b1b9588?w=400", "medium", "Karachi, Pakistan", "May 2025", 4.8, 1456, "Decadent chocolate drip cake with fresh berries, chocolate shards, and ganache topping."),
  item("Gold Leaf Birthday Cake", "cake", "https://images.unsplash.com/photo-1464349095431-e9a21285b5f3?w=400", "small", "Islamabad, Pakistan", "April 2025", 4.9, 1890, "Luxurious gold leaf birthday cake with edible gold, premium chocolate, and elegant design."),
  item("Rainbow Layer Cake", "cake", "https://images.unsplash.com/photo-1586985289688-ca3cf47d3e6e?w=600", "large", "Lahore, Pakistan", "March 2025", 4.7, 987, "Colorful rainbow layered cake with buttercream frosting and sprinkles, perfect for birthdays."),
  item("Rose Gold Engagement Cake", "cake", "https://images.unsplash.com/photo-1519925610903-381054cc2a1c?w=400", "medium", "Karachi, Pakistan", "February 2025", 4.9, 1654, "Elegant rose gold engagement cake with pearls, lace design, and personalized topper."),
  item("Floral Fantasy Decor", "decor", "https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=600", "large", "Lahore, Pakistan", "June 2025", 4.8, 876, "Stunning floral fantasy decor with hanging flowers, greenery, and romantic lighting."),
  item("Royal Gold Theme", "decor", "https://images.unsplash.com/photo-1478144592103-25e218a04891?w=400", "medium", "Islamabad, Pakistan", "May 2025", 4.9, 1234, "Luxurious royal gold theme decor with gold drapes, chandeliers, and velvet seating."),
  item("Bohemian Style Setup", "decor", "https://images.unsplash.com/photo-1532710093739-94719a3a8b9d?w=600", "large", "Karachi, Pakistan", "April 2025", 4.7, 654, "Bohemian style decor with macrame, dream catchers, pampas grass, and earthy tones."),
  item("Minimalist Modern Decor", "decor", "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=400", "small", "Lahore, Pakistan", "March 2025", 4.6, 432, "Clean minimalist modern decor with geometric shapes, neutral colors, and sleek lines."),
  item("Fairytale Lighting", "decor", "https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=400", "medium", "Islamabad, Pakistan", "February 2025", 4.8, 765, "Magical fairytale lighting with fairy lights, lanterns, candles, and dreamy atmosphere."),
  item("Wedding Mandap Setup", "wedding", "https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?w=600", "large", "Lahore, Pakistan", "January 2025", 4.9, 1456, "Traditional wedding mandap with floral pillars, canopy, and elegant seating arrangement."),
  item("Birthday Balloon Arch", "birthday", "https://images.unsplash.com/photo-1559622214-f8a9850965bb?w=400", "medium", "Karachi, Pakistan", "December 2024", 4.7, 543, "Giant balloon arch in pastel colors, perfect for birthday photos and entrance decor."),
  item("Corporate Awards Night", "corporate", "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=400", "small", "Islamabad, Pakistan", "November 2024", 4.8, 678, "Elegant corporate awards night with stage setup, trophy display, and red carpet."),
  item("Naked Cake with Berries", "cake", "https://images.unsplash.com/photo-1486427944299-d1955d23e34d?w=600", "large", "Lahore, Pakistan", "October 2024", 4.6, 876, "Rustic naked cake with fresh berries, cream layers, and edible flowers on top."),
  item("Stage Backdrop Decor", "decor", "https://images.unsplash.com/photo-1464366400600-7168b4b6d560?w=400", "medium", "Karachi, Pakistan", "September 2024", 4.7, 543, "Stunning stage backdrop with floral wall, neon sign, and drapery."),
  item("Wedding Reception Hall", "wedding", "https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600", "large", "Islamabad, Pakistan", "August 2024", 4.8, 987, "Grand wedding reception hall with chandeliers, round tables, and elegant centerpieces."),
  item("Kids Party Themed Setup", "birthday", "https://images.unsplash.com/photo-1535254973040-607b474cb50d?w=400", "small", "Lahore, Pakistan", "July 2024", 4.7, 432, "Fun kids party theme with character decorations, candy bar, and activity area."),
  item("Cake Smash Session", "cake", "https://images.unsplash.com/photo-1558965520-18b121d6e0ef?w=400", "medium", "Karachi, Pakistan", "June 2024", 4.8, 654, "Adorable cake smash session with colorful cake, baby, and cute backdrop."),
  item("Ceiling Floral Decor", "decor", "https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=600", "large", "Lahore, Pakistan", "May 2024", 4.9, 789, "Breathtaking ceiling floral decor with hanging flowers, greenery, and fairy lights."),
  item("Wedding Cake Table", "cake", "https://images.unsplash.com/photo-1535141192574-5d4897c12636?w=400", "medium", "Islamabad, Pakistan", "April 2024", 4.8, 543, "Beautifully styled wedding cake table with floral backdrop and cake stand."),
];
