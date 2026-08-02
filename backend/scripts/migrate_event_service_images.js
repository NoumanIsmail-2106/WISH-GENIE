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
const imagesRoot = path.join(repoRoot, "frontend", "public", "images");
const reportPath = path.join(__dirname, "reports", "event-service-image-dry-run.md");
const applyChanges = process.argv.includes("--apply");
const supportedImage = /\.(?:jpe?g|png|webp|avif|jfif|gif)$/i;

const normalizeTitle = value => String(value || "")
  .normalize("NFKD")
  .replace(/[\u0300-\u036f]/g, "")
  .replace(/\.[^.]+$/, "")
  .toLowerCase()
  .replace(/[\s\-_()[\]{}'"`.,:;!?/\\|@#$%^&*+=~<>]/g, "")
  .trim();

const publicPathFor = file => `/images/${path.relative(imagesRoot, file).split(path.sep).join("/")}`;

const collectImages = () => {
  const files = fs.readdirSync(imagesRoot, { withFileTypes: true })
    .filter(entry => entry.isFile() && supportedImage.test(entry.name))
    .map(entry => ({
      filename: entry.name,
      publicPath: publicPathFor(path.join(imagesRoot, entry.name)),
      key: normalizeTitle(entry.name)
    }));
  const byKey = new Map();
  for (const file of files) {
    const bucket = byKey.get(file.key) || [];
    bucket.push(file);
    byKey.set(file.key, bucket);
  }
  return { files, byKey };
};

const currentEventImage = record => record.images?.[0]?.url || "";
const currentServiceImage = record => typeof record.images?.[0] === "string" ? record.images[0] : "";

const classify = (collection, record, byKey) => {
  const title = record.title || record.name || "";
  const candidates = byKey.get(normalizeTitle(title)) || [];
  const currentImage = collection === "Events" ? currentEventImage(record) : currentServiceImage(record);
  return {
    collection,
    id: String(record._id),
    title,
    currentImage,
    candidates,
    match: candidates.length === 1 ? candidates[0] : null,
    ambiguous: candidates.length > 1
  };
};

const row = item => `| ${item.collection} | ${item.id} | ${item.title.replace(/\|/g, "\\|")} | ${item.currentImage || "(empty)"} | ${item.match?.publicPath || "(none)"} |`;

const buildReport = ({ events, services, imageFiles, duplicateFiles, unusedFiles }) => {
  const all = [...events, ...services];
  const matched = all.filter(item => item.match);
  const unmatchedEvents = events.filter(item => !item.match && !item.ambiguous);
  const unmatchedServices = services.filter(item => !item.match && !item.ambiguous);
  const ambiguous = all.filter(item => item.ambiguous);
  const matchedPaths = new Set(matched.map(item => item.match.publicPath));
  const markdown = [
    "# Event and Service Image Migration Dry Run",
    "",
    `- Generated: ${new Date().toISOString()}`,
    `- Mode: ${applyChanges ? "apply" : "dry-run only"}`,
    "- Database changes are limited to the Event `images.0.url` field and Service `images.0` field.",
    "- Gallery, users, bookings, reviews, plans, prices, descriptions, and all other fields are excluded.",
    "",
    "## Summary",
    "",
    `- Image files inspected: ${imageFiles.length}`,
    `- Event records inspected: ${events.length}`,
    `- Service records inspected: ${services.length}`,
    `- Matched Events: ${events.filter(item => item.match).length}`,
    `- Matched Services: ${services.filter(item => item.match).length}`,
    `- Unmatched Events: ${unmatchedEvents.length}`,
    `- Unmatched Services: ${unmatchedServices.length}`,
    `- Ambiguous records: ${ambiguous.length}`,
    `- Duplicate/ambiguous filenames: ${duplicateFiles.length}`,
    `- Unused image files: ${unusedFiles.length}`,
    "",
    "## Matched Event Records",
    "",
    "| Collection | Record ID | Title | Current image | Proposed image |",
    "| --- | --- | --- | --- | --- |",
    ...events.filter(item => item.match).map(row),
    "",
    "## Matched Service Records",
    "",
    "| Collection | Record ID | Title | Current image | Proposed image |",
    "| --- | --- | --- | --- | --- |",
    ...services.filter(item => item.match).map(row),
    "",
    "## Unmatched Event Records",
    "",
    ...(unmatchedEvents.length ? unmatchedEvents.map(item => `- ${item.title} (${item.id}) | current: ${item.currentImage || "(empty)"}`) : ["None"]),
    "",
    "## Unmatched Service Records",
    "",
    ...(unmatchedServices.length ? unmatchedServices.map(item => `- ${item.title} (${item.id}) | current: ${item.currentImage || "(empty)"}`) : ["None"]),
    "",
    "## Duplicate or Ambiguous Matches",
    "",
    ...(ambiguous.length ? ambiguous.map(item => `- ${item.collection}: ${item.title} (${item.id}) -> ${item.candidates.map(candidate => candidate.publicPath).join(", ")}`) : ["None"]),
    "",
    "## Unused Image Files",
    "",
    ...(unusedFiles.length ? unusedFiles.map(file => `- ${file.publicPath}`) : ["None"]),
    "",
    "## Migration Safety",
    "",
    "- Matching uses the record title and image filename stem only.",
    "- Matching ignores case, spaces, hyphens, underscores, brackets, parentheses, apostrophes, punctuation, and extensions.",
    "- No fuzzy description, prompt, category, or fallback matching is used.",
    "- The migration is idempotent and skips unmatched or ambiguous records.",
    "- No database update is executed unless this script is run with `--apply`.",
    ""
  ];
  return markdown.join("\n");
};

const migrate = async () => {
  if (!fs.existsSync(imagesRoot)) throw new Error(`Images directory not found: ${imagesRoot}`);
  await connectDatabase();
  const { files, byKey } = collectImages();
  const [eventRecords, serviceRecords] = await Promise.all([Event.find({}).lean(), Service.find({}).lean()]);
  const events = eventRecords.map(record => classify("Events", record, byKey));
  const services = serviceRecords.map(record => classify("Services", record, byKey));
  const all = [...events, ...services];
  const duplicateFiles = [...byKey.values()].filter(bucket => bucket.length > 1).flat();
  const matchedPaths = new Set(all.filter(item => item.match).map(item => item.match.publicPath));
  const unusedFiles = files.filter(file => !matchedPaths.has(file.publicPath));

  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, buildReport({ events, services, imageFiles: files, duplicateFiles, unusedFiles }));
  console.log(`Report written to ${reportPath}`);
  console.log(`Matched Events: ${events.filter(item => item.match).length}`);
  console.log(`Matched Services: ${services.filter(item => item.match).length}`);
  console.log(`Unmatched Events: ${events.filter(item => !item.match && !item.ambiguous).length}`);
  console.log(`Unmatched Services: ${services.filter(item => !item.match && !item.ambiguous).length}`);
  console.log(`Ambiguous records: ${all.filter(item => item.ambiguous).length}`);

  if (applyChanges) {
    let updatedEvents = 0;
    let updatedServices = 0;
    for (const item of events.filter(entry => entry.match)) {
      const update = item.currentImage === item.match.publicPath ? null : item.match.publicPath;
      if (!update) continue;
      const result = await Event.collection.updateOne({ _id: new mongoose.Types.ObjectId(item.id) }, { $set: { "images.0.url": update } });
      updatedEvents += result.modifiedCount;
    }
    for (const item of services.filter(entry => entry.match)) {
      const update = item.currentImage === item.match.publicPath ? null : item.match.publicPath;
      if (!update) continue;
      const result = await Service.collection.updateOne({ _id: new mongoose.Types.ObjectId(item.id) }, { $set: { "images.0": update } });
      updatedServices += result.modifiedCount;
    }
    console.log(`Updated Events: ${updatedEvents}`);
    console.log(`Updated Services: ${updatedServices}`);
  } else {
    console.log("Dry run only. No database changes were made. Use --apply after reviewing the report.");
  }
  await mongoose.disconnect();
};

migrate().catch(async error => {
  console.error(error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
