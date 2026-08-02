import "dotenv/config";
import { connectDatabase } from "../config/database.js";
import User from "../models/User.js";
import Event from "../models/Event.js";
import Gallery from "../models/Gallery.js";
import Service from "../models/Service.js";
import Cake from "../models/Cake.js";
import Review from "../models/Review.js";
import PlannerSuggestion from "../models/PlannerSuggestion.js";
import SiteContent from "../models/SiteContent.js";
import { serviceCatalogue } from "./servicesCatalogue.js";
import { plannerSuggestions } from "./plannerSuggestions.js";
import { galleryCatalogue } from "./galleryCatalogue.js";
import { siteContent } from "./siteContent.js";
const reviewerProfiles = [["Areeba Siddiqui", "areeba.siddiqui@example.com"], ["Hassan Raza", "hassan.raza@example.com"], ["Maham Qureshi", "maham.qureshi@example.com"], ["Usman Farooq", "usman.farooq@example.com"], ["Sana Ahmed", "sana.ahmed@example.com"], ["Bilal Khan", "bilal.khan@example.com"], ["Hira Malik", "hira.malik@example.com"], ["Danish Iqbal", "danish.iqbal@example.com"]];
await connectDatabase();
const reset = process.argv.includes("--reset");
const sync = process.argv.includes("--sync");
const adminOnly = process.argv.includes("--admin-only");
if (reset) await Promise.all([User.deleteMany(), Event.deleteMany(), Gallery.deleteMany(), Service.deleteMany(), Cake.deleteMany(), Review.deleteMany(), PlannerSuggestion.deleteMany(), SiteContent.deleteMany()]);
let admin = await User.findOne({
  email: "eshal@gmail.com"
}).select("+passwordHash");
if (!admin) {
  admin = new User({
    name: "Eshal",
    email: "eshal@gmail.com",
    role: "admin"
  });
}
await admin.setPassword("eshal123");
await admin.save();
let demoUser = await User.findOne({
  email: "zoha@gmail.com"
}).select("+passwordHash");
if (!demoUser) {
  demoUser = new User({
    name: "Zoha",
    email: "zoha@gmail.com",
    role: "user"
  });
}
await demoUser.setPassword("zoha123");
await demoUser.save();
if (!adminOnly) {
  const user = (await User.findOne({
    email: "user@wishgenie.local"
  })) || (await (async () => {
    const entry = new User({
      name: "Demo User",
      email: "user@wishgenie.local"
    });
    await entry.setPassword("User123!");
    return entry.save();
  })());
  const reviewerUsers = await Promise.all(reviewerProfiles.map(async ([name, email]) => {
    let reviewer = await User.findOne({
      email
    });
    if (!reviewer) {
      reviewer = new User({
        name,
        email
      });
      await reviewer.setPassword("Review123!");
      await reviewer.save();
    }
    return reviewer;
  }));
  const wedding = {
    muslim: ["Mayo", "Mehendi", "Dholki", "Qawwali Night", "Engagement", "Nikkah", "Baarat", "Walima"],
    christian: ["Engagement", "Church Wedding Ceremony", "Wedding Reception"]
  };
  const common = {
    bridal: ["Pastel Bridal Shower", "Garden Bridal Brunch", "Rose Gold Bridal Gathering", "Elegant Tea Party", "Floral Celebration", "Modern Bridal Soiree", "Ivory Bridal Lunch", "Rooftop Bridal Shower", "Classic Bridal Gathering", "Luxury Bridal Affair"],
    birthday: ["First Birthday Celebration", "Kids Cartoon Birthday", "Princess Birthday Theme", "Superhero Birthday Party", "Teen Neon Birthday", "18th Birthday Celebration", "Garden Birthday Party", "Elegant Adult Birthday Dinner", "Luxury Birthday Bash", "Golden Jubilee Birthday"],
    corporate: ["Corporate Annual Dinner", "Award Ceremony", "Product Launch", "Executive Dinner", "Networking Event", "Office Celebration", "Team Building Event", "Corporate Gala", "Business Meetup", "Employee Appreciation Event"],
    conference: ["Technology Conference", "AI Summit", "Medical Conference", "Education Conference", "Business Summit", "Startup Conference", "Engineering Conference", "Women in Tech Conference", "Research Conference", "Healthcare Summit"],
    stage: ["Royal Floral Stage", "Minimal White Stage", "Traditional Mehendi Stage", "Luxury Crystal Stage", "Modern LED Stage", "Rustic Garden Stage", "Golden Reception Stage", "Corporate Stage Setup", "Conference Stage Design", "Birthday Stage Setup"]
  };
  const variants = ["Royal", "Garden", "Modern", "Classic", "Elegant"];
  const cities = ["Karachi", "Lahore", "Islamabad"];
  const records = [];
  Object.entries(wedding).forEach(([tradition, occasions]) => occasions.forEach(occasion => variants.forEach((prefix, index) => {
    const slug = `${tradition}-${occasion.toLowerCase().replaceAll(" ", "-")}-${index + 1}`;
    records.push({
      title: `${prefix} ${occasion}`,
      source: "catalog",
      slug,
      description: `A refined ${occasion.toLowerCase()} plan with flexible details ready to make your own.`,
      category: "wedding",
      tradition,
      occasion,
      mode: index % 2 === 0 ? "home" : "venue",
      city: cities[index % 3],
      country: "Pakistan",
      guestCapacity: 80 + (index + 1) * 45,
      defaultGuests: 80 + (index + 1) * 45,
      price: 220000 + index * 85000,
      rating: 4.5 + index / 10,
      images: [{
        url: `/images/events/${tradition}/${occasion.toLowerCase().replaceAll(" ", "-")}/${slug}/main.jpg`
      }],
      features: ["Decor", "Stage", "Seating", "Lighting"],
      tags: ["Modern", "Traditional", "Luxury"],
      status: "published"
    });
  })));
  Object.entries(common).forEach(([category, titles]) => titles.forEach((title, index) => {
    const slug = `${category}-${index + 1}`;
    records.push({
      title,
      source: "catalog",
      slug,
      description: `A thoughtfully styled ${title.toLowerCase()} with flexible details ready to make your own.`,
      category,
      tradition: "general",
      occasion: title,
      mode: index % 3 !== 0 ? "home" : "venue",
      city: cities[index % 3],
      country: "Pakistan",
      guestCapacity: 100 + index % 4 * 60,
      defaultGuests: 100 + index % 4 * 60,
      price: 280000 + index % 4 * 95000,
      rating: 4.5 + index % 5 / 10,
      images: [{
        url: `/images/events/${category}/${slug}/main.jpg`
      }],
      features: ["Decor", "Stage", "Seating", "Lighting"],
      tags: ["Modern", "Traditional", "Luxury"],
      status: "published"
    });
  }));
  for (const record of records) await Event.updateOne({
    slug: record.slug
  }, {
    $set: record
  }, {
    upsert: true
  });
  for (const service of serviceCatalogue) await Service.updateOne({
    slug: service.slug
  }, {
    $set: {
      ...service,
      source: "catalog"
    }
  }, {
    upsert: true
  });
  for (const suggestion of plannerSuggestions) await PlannerSuggestion.updateOne({
    slug: suggestion.slug
  }, {
    $set: {
      ...suggestion,
      source: "catalog"
    }
  }, {
    upsert: true
  });
  for (const item of galleryCatalogue) {
    await Gallery.updateOne({
      title: item.title
    }, {
      $set: {
        ...item,
        source: "catalog",
        createdBy: admin.id
      }
    }, {
      upsert: true
    });
  }
  for (const block of siteContent) await SiteContent.updateOne({
    key: block.key
  }, {
    $set: block
  }, {
    upsert: true
  });
  if (sync) {
    await Promise.all([
      Event.deleteMany({
        source: "catalog",
        slug: {
          $nin: records.map(item => item.slug)
        }
      }),
      Service.deleteMany({
        source: "catalog",
        slug: {
          $nin: serviceCatalogue.map(item => item.slug)
        }
      }),
      PlannerSuggestion.deleteMany({
        source: "catalog",
        slug: {
          $nin: plannerSuggestions.map(item => item.slug)
        }
      }),
      Gallery.deleteMany({
        source: "catalog",
        title: {
          $nin: galleryCatalogue.map(item => item.title)
        }
      }),
      SiteContent.deleteMany({
        key: {
          $nin: siteContent.map(item => item.key)
        }
      }),
      Cake.deleteMany({
        source: {
          $nin: ["ai", "ai-generated", "user-generated", "admin"]
        }
      })
    ]);
  }
  for (let index = 1; index <= 40; index += 1) {
    await Review.updateOne({
      comment: `WishGenie seeded customer review ${index}.`
    }, {
      $set: {
        user: reviewerUsers[(index - 1) % reviewerUsers.length].id,
        rating: index % 5 === 0 ? 4 : 5,
        comment: `WishGenie seeded customer review ${index}.`,
        eventType: ["wedding", "birthday", "corporate", "engagement"][index % 4],
        status: "approved",
        targetType: "general"
      }
    }, {
      upsert: true
    });
  }
}
console.log("Seed complete. Admin: eshal@gmail.com / eshal123 | User: zoha@gmail.com / zoha123");
process.exit(0);
