import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import { connectDatabase } from "../src/config/database.js";
import Service from "../src/models/Service.js";
import Cake from "../src/models/Cake.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..", "..");
const imagesRoot = path.join(repoRoot, "frontend", "public", "images");
const reportPath = path.join(__dirname, "reports", "cake-image-dry-run.md");
const applyChanges = process.argv.includes("--apply");
const supportedImage = /\.(?:jpe?g|png|webp|avif|jfif|gif)$/i;
const cakeImageName = /cake|vanilla|chocolate|velvet|pistachio|black[-_ ]?forest/i;

const normalizeTitle = value => String(value || "")
  .normalize("NFKD")
  .replace(/[\u0300-\u036f]/g, "")
  .replace(/\.[^.]+$/, "")
  .toLowerCase()
  .replace(/[\s\-_()[\]{}'"`.,:;!?/\\|@#$%^&*+=~<>]/g, "")
  .trim();

const collectImages = () => {
  const files = fs.readdirSync(imagesRoot, { withFileTypes: true })
    .filter(entry => entry.isFile() && supportedImage.test(entry.name))
    .map(entry => ({
      filename: entry.name,
      publicPath: `/images/${entry.name}`,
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

const classify = (collection, record, byKey) => {
  const title = record.name || record.title || "";
  const candidates = byKey.get(normalizeTitle(title)) || [];
  const currentImage = collection === "Services"
    ? record.images?.[0] || ""
    : record.image || record.imageUrl || record.imagePath || "";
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

const tableRow = item => `| ${item.collection} | ${item.id} | ${item.title.replace(/\|/g, "\\|")} | ${item.currentImage || "(empty)"} | ${item.match?.publicPath || "(none)"} |`;

const buildReport = ({ services, cakes, files, duplicateFiles, unusedFiles }) => {
  const all = [...services, ...cakes];
  const matched = all.filter(item => item.match);
  const unmatched = all.filter(item => !item.match && !item.ambiguous);
  const ambiguous = all.filter(item => item.ambiguous);
  const matchedPaths = new Set(matched.map(item => item.match.publicPath));
  return [
    "# Cake Image Migration Dry Run",
    "",
    `- Generated: ${new Date().toISOString()}`,
    `- Mode: ${applyChanges ? "apply" : "dry-run only"}`,
    "- Scope: Services records with `category: cakes` and the separate Cakes collection.",
    "- No UI, API, Gallery, Event, or non-cake Service data is included.",
    "",
    "## Summary",
    "",
    `- Image files inspected: ${files.length}`,
    `- Cake Services inspected: ${services.length}`,
    `- Separate Cakes inspected: ${cakes.length}`,
    `- Matched Cake Services: ${services.filter(item => item.match).length}`,
    `- Matched separate Cakes: ${cakes.filter(item => item.match).length}`,
    `- Unmatched Cake records: ${unmatched.length}`,
    `- Ambiguous records: ${ambiguous.length}`,
    `- Duplicate filenames: ${duplicateFiles.length}`,
    `- Unused cake image files: ${unusedFiles.length}`,
    "",
    "## Matched Records",
    "",
    "| Collection | Record ID | Cake title | Current image path | Proposed image path |",
    "| --- | --- | --- | --- | --- |",
    ...matched.map(tableRow),
    "",
    "## Unmatched Cake Records",
    "",
    ...(unmatched.length ? unmatched.map(item => `- ${item.collection}: ${item.title} (${item.id}) | current: ${item.currentImage || "(empty)"}`) : ["None"]),
    "",
    "## Duplicate Matches",
    "",
    ...(ambiguous.length ? ambiguous.map(item => `- ${item.collection}: ${item.title} -> ${item.candidates.map(candidate => candidate.publicPath).join(", ")}`) : ["None"]),
    "",
    "## Unused Cake Images",
    "",
    ...(unusedFiles.length ? unusedFiles.map(file => `- ${file.publicPath}`) : ["None"]),
    "",
    "## Migration Safety",
    "",
    "- Matching uses only the cake title and local filename stem.",
    "- Matching ignores case, spaces, hyphens, underscores, brackets, parentheses, apostrophes, punctuation, and extensions.",
    "- Services updates are limited to `images.0`.",
    "- Separate Cake updates are limited to `image`.",
    "- Unmatched, ambiguous, AI-generated, and already-correct records are skipped.",
    "- No update runs unless the script is passed `--apply`.",
    ""
  ].join("\n");
};

const run = async () => {
  if (!fs.existsSync(imagesRoot)) throw new Error(`Images directory not found: ${imagesRoot}`);
  await connectDatabase();
  const { files, byKey } = collectImages();
  const [serviceRecords, cakeRecords] = await Promise.all([
    Service.find({ category: "cakes" }).lean(),
    Cake.find({}).lean()
  ]);
  const services = serviceRecords.map(record => classify("Services", record, byKey));
  const cakes = cakeRecords.map(record => classify("Cakes", record, byKey));
  const all = [...services, ...cakes];
  const duplicateFiles = [...byKey.values()].filter(bucket => bucket.length > 1).flat();
  const matchedPaths = new Set(all.filter(item => item.match).map(item => item.match.publicPath));
  const unusedFiles = files.filter(file => cakeImageName.test(file.filename) && !matchedPaths.has(file.publicPath));

  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, buildReport({ services, cakes, files, duplicateFiles, unusedFiles }));
  console.log(`Report written to ${reportPath}`);
  console.log(`Matched Cake Services: ${services.filter(item => item.match).length}`);
  console.log(`Matched separate Cakes: ${cakes.filter(item => item.match).length}`);
  console.log(`Unmatched Cake records: ${all.filter(item => !item.match && !item.ambiguous).length}`);
  console.log(`Ambiguous records: ${all.filter(item => item.ambiguous).length}`);

  if (applyChanges) {
    let updatedServices = 0;
    let updatedCakes = 0;
    for (const item of services.filter(entry => entry.match && entry.currentImage !== entry.match.publicPath)) {
      const result = await Service.collection.updateOne(
        { _id: new mongoose.Types.ObjectId(item.id), category: "cakes" },
        { $set: { "images.0": item.match.publicPath } }
      );
      updatedServices += result.modifiedCount;
    }
    for (const item of cakes.filter(entry => entry.match && entry.currentImage !== entry.match.publicPath)) {
      const result = await Cake.collection.updateOne(
        { _id: new mongoose.Types.ObjectId(item.id) },
        { $set: { image: item.match.publicPath } }
      );
      updatedCakes += result.modifiedCount;
    }
    console.log(`Updated Cake Services: ${updatedServices}`);
    console.log(`Updated separate Cakes: ${updatedCakes}`);
  } else {
    console.log("Dry run only. No database changes were made. Use --apply after reviewing the report.");
  }
  await mongoose.disconnect();
};

run().catch(async error => {
  console.error(error);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
