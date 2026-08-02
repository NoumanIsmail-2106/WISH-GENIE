import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { connectDatabase } from "../src/config/database.js";
import Event from "../src/models/Event.js";
import Service from "../src/models/Service.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..", "..");
const publicRoot = path.join(repoRoot, "frontend", "public");
const reportPath = path.join(__dirname, "reports", "event-dress-image-repair.md");
const applyChanges = process.argv.includes("--apply");

const pathExists = value => typeof value === "string" && value.startsWith("/images/") && fs.existsSync(path.join(publicRoot, value.slice(1)));
const image = name => `/images/${name}`;

const eventSets = {
  mayo: ["mayo.jpg", "mayo 1.png", "mayo 2.jpg", "may1.png", "mayo.jpg"],
  mehendi: ["mehndi 1.png", "mehndi 2.jpg", "mehndi 3.jpg", "mehndi 4.png", "mehndi 5.png"],
  dholki: ["dholki 1.jpg", "dholki 2.jpg", "classic dholki 3.jpg", "dholki 4.png", "dholki 5.jpg"],
  "qawwali night": ["qawali 1.jpg", "qawali 2.png", "qawali 3.png", "qawali 4.png", "qawali 5.png"],
  engagement: ["enagage 1.jpg", "engage 2.jpg", "engage 3.png", "engage 4.png", "engage 5.png"],
  baarat: ["barat 1.png", "barat 2.png", "barat 3.png", "barat 1.png", "barat 2.png"]
};
const christianEngagement = ["chris-Royal-Engagement.jfif", "chris-Garden-Engagement.jfif", "chris-Modern-Engagement.jfif", "chris-Classic-Engagement.webp", "chris-Elegant-Engagement.jfif"];
const christianDressByName = new Map([
  ["Classic White Wedding Gown", "chris-Royal-Engagement.jfif"],
  ["Lace Church Gown", "chris-Garden-Engagement.jfif"],
  ["Satin A-Line Bridal Dress", "chris-Modern-Engagement.jfif"],
  ["Cathedral Train Gown", "chris-Classic-Engagement.webp"],
  ["Minimal White Gown", "chris-Elegant-Engagement.jfif"],
  ["Reception Evening Gown", "Elegant-Wedding-Reception.jfif"],
  ["Engagement Cocktail Dress", "chris-Modern-Engagement.jfif"],
  ["Mermaid Wedding Gown", "Elegant-Wedding-Reception.jfif"],
  ["Ball-Gown Bridal Dress", "Elegant-Wedding-Reception.jfif"],
  ["Modest Church Wedding Gown", "Classic-Churc- Wedding-Ceremony.webp"],
  ["Luxury Beaded Reception Gown", "Elegant-Wedding-Reception.jfif"]
]);
const localDressByName = new Map([
  ["Ivory Embroidered Sherwani", "Ivory-Embroidered-Sherwani.jfif"],
  ["Classic Prince Coat", "Classic-Prince-Coat.jfif"],
  ["Midnight Walima Suit", "Midnight-Walima-Suit.jfif"],
  ["Heritage Achkan", "Heritage-Achkan.jfif"],
  ["Pastel Nikkah Kurta Set", "Pastel-Nikkah-Kurta-Set.webp"],
  ["Velvet Baraat Sherwani", "Velvet-Baraat-Sherwani.webp"],
  ["Jodhpuri Formal Set", "Jodhpuri-Formal-Set.jfif"],
  ["Minimal Nikkah Ensemble", "Minimal-Nikkah-Ensemble.jfif"],
  ["Contemporary Indo-Western", "Contemporary-Indo-Western.jfif"],
  ["Ivory Waistcoat Set", "Ivory-Waistcoat-Set.jfif"],
  ["Embroidered Kurta Pajama", "Embroidered-Kurta-Pajama.jfif"],
  ["Classic Reception Tuxedo", "Classic-Reception-Tuxedo.jfif"],
  ["Ivory Nikkah Lehenga", "Ivory-Nikkah-Lehenga.jfif"],
  ["Mehendi Sharara", "Mehendi-Sharara.webp"],
  ["Mayo Silk Dress", "Mayo-Silk-Dress.jfif"],
  ["Walima Maxi", "Walima-Maxi.webp"],
  ["Red Bridal Lehenga", "Red-Bridal-Lehenga.webp"],
  ["Traditional Gharara", "Traditional-Gharara.jfif"],
  ["Pastel Engagement Gown", "Pastel-Engagement-Gown.webp"],
  ["Maroon Bridal Pishwas", "Maroon-Bridal-Pishwas.webp"],
  ["Gold Reception Lehenga", "Gold-Reception-Lehenga.webp"],
  ["Contemporary Saree", "Contemporary-Saree.webp"],
  ["Luxury Bridal Ensemble", "Luxury-Bridal-Ensemble.webp"],
  ["Classic Black Tuxedo", "Classic-Reception-Tuxedo.jfif"],
  ["Navy Three-Piece Suit", "Classic-Reception-Tuxedo.jfif"],
  ["White Dinner Jacket", "Classic-Reception-Tuxedo.jfif"],
  ["Church Ceremony Formal Suit", "Classic-Churc- Wedding-Ceremony.webp"],
  ["Modern Groom Tuxedo", "Classic-Reception-Tuxedo.jfif"],
  ["Charcoal Tailored Suit", "Classic-Reception-Tuxedo.jfif"],
  ["Reception Velvet Jacket", "Classic-Reception-Tuxedo.jfif"],
  ["Formal Waistcoat Ensemble", "Classic-Reception-Tuxedo.jfif"],
  ["Burgundy Reception Suit", "Classic-Reception-Tuxedo.jfif"],
  ["Beige Day-Ceremony Suit", "Classic-Reception-Tuxedo.jfif"],
  ["Luxury Midnight Tuxedo", "Classic-Reception-Tuxedo.jfif"],
  ["Black Tie Evening Suit", "Classic-Reception-Tuxedo.jfif"]
]);

const proposedEventImage = record => {
  const current = record.images?.[0]?.url || "";
  if (pathExists(current)) return null;
  const occasion = String(record.occasion || "").toLowerCase();
  const prefix = String(record.title || "").split(" ")[0];
  if (record.tradition === "christian" && occasion === "engagement") {
    const index = ["Royal", "Garden", "Modern", "Classic", "Elegant"].indexOf(prefix);
    return image(christianEngagement[index >= 0 ? index : 0]);
  }
  if (record.tradition === "christian" && record.title === "Classic Church Wedding Ceremony") return image("Classic-Churc- Wedding-Ceremony.webp");
  const set = eventSets[occasion];
  if (!set) return null;
  const index = ["Royal", "Garden", "Modern", "Classic", "Elegant"].indexOf(prefix);
  return image(set[index >= 0 ? index : 0]);
};

const proposedDressImage = record => {
  const current = record.images?.[0] || "";
  if (pathExists(current)) return null;
  if (localDressByName.has(record.name)) return image(localDressByName.get(record.name));
  if (record.name === "Floral Bridal Shower Dress" || record.occasion === "Bridal Shower") return image("Floral-ridal-Shower-Dress.webp");
  if (record.gender === "Male") return image("Classic-Reception-Tuxedo.jfif");
  if (record.tradition !== "Christian Wedding") return image("Elegant-Wedding-Reception.jfif");
  if (record.occasion === "Engagement") return image(christianDressByName.get(record.name) || "chris-Royal-Engagement.jfif");
  if (record.occasion === "Church Wedding Ceremony") return image("Classic-Churc- Wedding-Ceremony.webp");
  if (record.occasion === "Wedding Reception") return image(christianDressByName.get(record.name) || "Elegant-Wedding-Reception.jfif");
  return null;
};

const run = async () => {
  await connectDatabase();
  const [eventRecords, dressRecords] = await Promise.all([Event.find({}).lean(), Service.find({ category: "dressup" }).lean()]);
  const events = eventRecords.map(record => ({ record, proposed: proposedEventImage(record) })).filter(item => item.proposed);
  const dresses = dressRecords.map(record => ({ record, proposed: proposedDressImage(record) })).filter(item => item.proposed);
  const unmatchedEvents = eventRecords.filter(record => !pathExists(record.images?.[0]?.url) && !proposedEventImage(record));
  const unmatchedDresses = dressRecords.filter(record => !pathExists(record.images?.[0]) && !proposedDressImage(record));
  const report = [
    "# Event and Dress Image Repair",
    "",
    `- Mode: ${applyChanges ? "apply" : "dry-run only"}`,
    `- Events proposed: ${events.length}`,
    `- Dress Services proposed: ${dresses.length}`,
    `- Unmatched Events: ${unmatchedEvents.length}`,
    `- Unmatched Dress Services: ${unmatchedDresses.length}`,
    "",
    "| Collection | Title | Current image | Proposed image |",
    "| --- | --- | --- | --- |",
    ...events.map(({ record, proposed }) => `| Events | ${record.title} | ${record.images?.[0]?.url || "(empty)"} | ${proposed} |`),
    ...dresses.map(({ record, proposed }) => `| Services/dressup | ${record.name} | ${record.images?.[0] || "(empty)"} | ${proposed} |`),
    "",
    "## Unmatched Events",
    "",
    ...(unmatchedEvents.length ? unmatchedEvents.map(record => `- ${record.title}`) : ["None"]),
    "",
    "## Unmatched Dress Services",
    "",
    ...(unmatchedDresses.length ? unmatchedDresses.map(record => `- ${record.name}`) : ["None"]),
    "",
    "Only image URL fields are eligible for update. Gallery, Cakes, and non-dress Services are excluded."
  ].join("\n");
  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, report);
  console.log(`Report written to ${reportPath}`);
  if (applyChanges) {
    let updatedEvents = 0;
    let updatedDresses = 0;
    for (const { record, proposed } of events) {
      const result = await Event.collection.updateOne({ _id: record._id }, { $set: { "images.0.url": proposed } });
      updatedEvents += result.modifiedCount;
    }
    for (const { record, proposed } of dresses) {
      const result = await Service.collection.updateOne({ _id: record._id, category: "dressup" }, { $set: { "images.0": proposed } });
      updatedDresses += result.modifiedCount;
    }
    console.log(`Updated Events: ${updatedEvents}`);
    console.log(`Updated Dress Services: ${updatedDresses}`);
  } else {
    console.log("Dry run only. Use --apply after reviewing the report.");
  }
  await mongoose.disconnect();
};

run().catch(async error => {
  console.error(error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
