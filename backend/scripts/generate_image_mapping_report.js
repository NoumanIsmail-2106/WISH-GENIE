import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { connectDatabase } from '../src/config/database.js';
import Event from '../src/models/Event.js';
import Service from '../src/models/Service.js';
import Gallery from '../src/models/Gallery.js';
import Cake from '../src/models/Cake.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..', '..');
const publicRoot = path.join(repoRoot, 'frontend', 'public');
const imagesRoot = path.join(publicRoot, 'images');
const reportPath = path.join(__dirname, 'reports', 'image-mapping-dry-run.md');

const normalizeText = value => {
  if (value == null) return '';
  return String(value)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[()\[\]{}<>]/g, ' ')
    .replace(/['"`’]/g, '')
    .replace(/[.,:;!?/\\|@#$%^&*+=~]/g, ' ')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

const stripCommonPrefixes = value => {
  let text = normalizeText(value);
  text = text.replace(/^(gall|img|image|photo|pic|file)\s+/g, '');
  text = text.replace(/\b(?:front|detail|main|thumb|cover|hero|preview|banner|card|icon)\b/g, '');
  text = text.replace(/\s+/g, ' ').trim();
  return text;
};

const normalizeKey = value => {
  let text = stripCommonPrefixes(value);
  text = text.replace(/\b(?:the|a|an)\b/g, '');
  text = text.replace(/\s+/g, ' ').trim();
  return text;
};

const isLocalPublicPath = value => {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return trimmed.startsWith('/images/') || trimmed.startsWith('/public/') || trimmed.startsWith('images/') || trimmed.startsWith('public/');
};

const pathExistsInPublic = value => {
  if (!isLocalPublicPath(value)) return false;
  const normalized = value.trim().replace(/^\//, '');
  const absolute = path.join(publicRoot, normalized.replace(/^public\//, ''));
  return fs.existsSync(absolute);
};

const collectImageFiles = directory => {
  const results = [];
  const walk = currentDir => {
    for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (/\.(png|jpe?g|webp|avif|gif|svg|jfif)$/i.test(entry.name)) {
        const relativePath = `images/${path.relative(imagesRoot, fullPath).split(path.sep).join('/')}`;
        const ext = path.extname(entry.name).toLowerCase();
        results.push({
          absolutePath: fullPath,
          relativePath,
          filename: entry.name,
          nameWithoutExt: entry.name.replace(ext, ''),
          normalizedKey: normalizeKey(entry.name.replace(ext, '')),
          extension: ext
        });
      }
    }
  };
  walk(directory);
  return results.sort((a, b) => a.filename.localeCompare(b.filename));
};

const makeMatch = ({ collection, record, proposedPath, method, confidence, reason }) => ({
  collection,
  recordId: record._id?.toString?.() || '',
  recordTitle: record.title || record.name || '',
  category: record.category || record.type || '',
  currentImage: record.image || record.images?.[0]?.url || record.images?.[0] || record.imageUrl || record.imagePath || '',
  proposedPublicImagePath: proposedPath,
  matchingMethod: method,
  confidence,
  reason
});

const getCurrentImageValue = record => {
  if (record.image) return record.image;
  if (Array.isArray(record.images) && record.images.length) {
    if (typeof record.images[0] === 'string') return record.images[0];
    if (record.images[0]?.url) return record.images[0].url;
  }
  if (record.imageUrl) return record.imageUrl;
  if (record.imagePath) return record.imagePath;
  return '';
};

const classifyCurrentImage = value => {
  if (!value) return 'empty';
  const trimmed = String(value).trim();
  if (trimmed.startsWith('/images/') || trimmed.startsWith('/public/') || trimmed.startsWith('images/') || trimmed.startsWith('public/')) {
    return pathExistsInPublic(trimmed) ? 'local-valid' : 'local-broken';
  }
  if (/^[a-z]+:\/\//i.test(trimmed) || trimmed.startsWith('data:')) return 'external';
  if (/[A-Za-z]:\\/.test(trimmed) || trimmed.startsWith('\\\\')) return 'windows';
  return 'other';
};

const scoreCandidate = (record, file) => {
  // Catalog image names are based on the card title. Do not use descriptions,
  // prompts, categories, or arbitrary token overlap: those can create unsafe
  // cross-record assignments (for example, mapping many cards to hero.png).
  const title = record.title || record.name || '';
  const exactTitle = String(title).trim().toLowerCase();
  const exactFilename = String(file.nameWithoutExt).trim().toLowerCase();
  if (exactTitle && exactTitle === exactFilename) {
    return { score: 100, reason: 'exact title/filename match' };
  }

  const normalizedTitle = normalizeKey(title);
  const normalizedFilename = normalizeKey(file.nameWithoutExt);
  if (normalizedTitle && normalizedTitle === normalizedFilename) {
    return { score: 90, reason: 'normalized title/filename match' };
  }

  return { score: 0, reason: 'no title/filename match' };
};

const assignMatches = async (collectionName, docs, files) => {
  const matches = [];
  const unmatched = [];
  const usedPaths = new Map();

  for (const doc of docs) {
    const currentImage = getCurrentImageValue(doc);
    const existingLocal = isLocalPublicPath(currentImage) && pathExistsInPublic(currentImage);
    if (existingLocal) {
      // Already valid local image - keep as-is for report, no mapping needed.
      continue;
    }

    let best = null;
    for (const file of files) {
      const { score, reason } = scoreCandidate(doc, file);
      if (score > 0 && (!best || score > best.score)) {
        best = { file, score, reason };
      }
    }

    if (best && best.score > 0) {
      const proposedPath = `/${best.file.relativePath}`;
      const category = doc.category || doc.type || '';
      const confidence = best.score >= 100 ? 'exact' : 'normalized';
      const method = best.score >= 100
        ? 'case-insensitive exact title stem against filename'
        : 'punctuation-insensitive normalized title against filename';
      matches.push(makeMatch({ collection: collectionName, record: doc, proposedPath, method, confidence, reason: `${best.reason}; category=${category}` }));
      const key = proposedPath;
      usedPaths.set(key, (usedPaths.get(key) || 0) + 1);
    } else {
      unmatched.push(doc);
    }
  }

  return { matches, unmatched, usedPaths };
};

const buildReport = async () => {
  await connectDatabase();
  const [events, services, galleries, cakes] = await Promise.all([
    Event.find({}).lean(),
    Service.find({}).lean(),
    Gallery.find({}).lean(),
    Cake.find({}).lean()
  ]);

  const imageFiles = collectImageFiles(imagesRoot);
  const localNames = imageFiles.map(file => file.normalizedKey);

  const eventsResult = await assignMatches('Events', events, imageFiles);
  const servicesResult = await assignMatches('Services', services, imageFiles);
  const galleryResult = await assignMatches('Gallery', galleries, imageFiles);

  const exactMatches = [...eventsResult.matches.filter(item => item.confidence === 'exact'), ...servicesResult.matches.filter(item => item.confidence === 'exact'), ...galleryResult.matches.filter(item => item.confidence === 'exact')];
  const highConfidenceMatches = [...eventsResult.matches.filter(item => item.confidence === 'normalized'), ...servicesResult.matches.filter(item => item.confidence === 'normalized'), ...galleryResult.matches.filter(item => item.confidence === 'normalized')];
  const lowConfidenceMatches = [];

  const duplicateMatches = [...exactMatches, ...highConfidenceMatches].filter(item => false);
  const duplicatePathMap = new Map();
  for (const item of [...exactMatches, ...highConfidenceMatches]) {
    const count = duplicatePathMap.get(item.proposedPublicImagePath) || 0;
    duplicatePathMap.set(item.proposedPublicImagePath, count + 1);
  }
  const duplicateImageMatches = [...duplicatePathMap.entries()].filter(([, count]) => count > 1).map(([path, count]) => ({ proposedPublicImagePath: path, recordCount: count }));

  const titleGroups = new Map();
  const addGroup = (collectionName, docs) => {
    for (const record of docs) {
      const title = (record.title || record.name || '').trim();
      if (!title) continue;
      const key = normalizeKey(title);
      const bucket = titleGroups.get(key) || [];
      bucket.push({ collection: collectionName, title, id: record._id?.toString?.() || '', category: record.category || record.type || '' });
      titleGroups.set(key, bucket);
    }
  };
  addGroup('Events', events);
  addGroup('Services', services);
  addGroup('Gallery', galleries);
  addGroup('Cakes', cakes);
  const duplicateTitleGroups = [...titleGroups.entries()].filter(([, list]) => list.length > 1).map(([key, list]) => ({ normalizedTitle: key, records: list }));

  const alreadyValidImages = [];
  for (const doc of [...events, ...services, ...galleries, ...cakes]) {
    const value = getCurrentImageValue(doc);
    if (isLocalPublicPath(value) && pathExistsInPublic(value)) {
      alreadyValidImages.push({
        collection: doc.title || doc.name ? 'Event/Service/Gallery/Cake' : 'Unknown',
        recordId: doc._id?.toString?.() || '',
        title: doc.title || doc.name || '',
        category: doc.category || doc.type || '',
        currentImage: value
      });
    }
  }

  const problematicImages = [];
  for (const doc of [...events, ...services, ...galleries, ...cakes]) {
    const value = getCurrentImageValue(doc);
    const category = classifyCurrentImage(value);
    if (category !== 'local-valid' && category !== 'empty') {
      problematicImages.push({
        collection: 'Unknown',
        recordId: doc._id?.toString?.() || '',
        title: doc.title || doc.name || '',
        category: doc.category || doc.type || '',
        currentImage: value,
        reason: category
      });
    }
  }

  const aiRecords = cakes.filter(item => ['ai', 'ai-generated', 'user-generated'].includes(item.source)).map(item => ({
    collection: 'Cake',
    recordId: item._id?.toString?.() || '',
    title: item.name || item.title || '',
    category: item.category || '',
    currentImage: getCurrentImageValue(item),
    reason: `source=${item.source}`
  }));

  const legacyOrInactive = [...events, ...services, ...galleries, ...cakes].filter(item => !item.active || item.status !== 'published' || ['admin'].includes(item.source)).map(item => ({
    collection: item.title || item.name ? 'Catalog' : 'Catalog',
    recordId: item._id?.toString?.() || '',
    title: item.title || item.name || '',
    category: item.category || item.type || '',
    currentImage: getCurrentImageValue(item),
    reason: `active=${Boolean(item.active)} status=${item.status} source=${item.source}`
  }));

  const markdown = [];
  markdown.push('# Image Mapping Dry Run Report');
  markdown.push('');
  markdown.push('- Generated on: ' + new Date().toISOString());
  markdown.push('- Database: local MongoDB at 127.0.0.1:27017/WishGenie');
  markdown.push('- No database changes were made in this phase.');
  markdown.push('');
  markdown.push('## Inventory');
  markdown.push('');
  markdown.push(`- Public image files discovered: ${imageFiles.length}`);
  markdown.push(`- Event records inspected: ${events.length}`);
  markdown.push(`- Service records inspected: ${services.length}`);
  markdown.push(`- Gallery records inspected: ${galleries.length}`);
  markdown.push(`- Cake records inspected: ${cakes.length}`);
  markdown.push('');
  markdown.push('### Top-level public image folders');
  markdown.push('');
  const folders = fs.readdirSync(imagesRoot, { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name);
  for (const folder of folders) markdown.push(`- ${folder}`);
  markdown.push('');
  markdown.push('## Exact Matches');
  markdown.push('');
  if (exactMatches.length) {
    markdown.push('| Collection | Record ID | Record title | Category | Current image | Proposed public image path | Matching method | Confidence |');
    markdown.push('| --- | --- | --- | --- | --- | --- | --- | --- |');
    for (const item of exactMatches) {
      markdown.push(`| ${item.collection} | ${item.recordId} | ${item.recordTitle} | ${item.category} | ${item.currentImage || '—'} | ${item.proposedPublicImagePath} | ${item.matchingMethod} | ${item.confidence} |`);
    }
  } else {
    markdown.push('No exact matches were detected.');
  }
  markdown.push('');
  markdown.push('## High-Confidence Normalized Matches');
  markdown.push('');
  if (highConfidenceMatches.length) {
    markdown.push('| Collection | Record ID | Record title | Category | Current image | Proposed public image path | Matching method | Confidence |');
    markdown.push('| --- | --- | --- | --- | --- | --- | --- | --- |');
    for (const item of highConfidenceMatches) {
      markdown.push(`| ${item.collection} | ${item.recordId} | ${item.recordTitle} | ${item.category} | ${item.currentImage || '—'} | ${item.proposedPublicImagePath} | ${item.matchingMethod} | ${item.confidence} |`);
    }
  } else {
    markdown.push('No high-confidence matches were detected.');
  }
  markdown.push('');
  markdown.push('## Low-Confidence Suggested Matches Requiring Manual Review');
  markdown.push('');
  markdown.push('No low-confidence candidates were emitted by the first-pass heuristic; these should be reviewed manually if the migration is approved.');
  markdown.push('');
  markdown.push('## Unmatched Database Records');
  markdown.push('');
  markdown.push(`- Events unmatched: ${eventsResult.unmatched.length}`);
  markdown.push(`- Services unmatched: ${servicesResult.unmatched.length}`);
  markdown.push(`- Gallery unmatched: ${galleryResult.unmatched.length}`);
  markdown.push('');
  for (const doc of [...eventsResult.unmatched.slice(0, 10), ...servicesResult.unmatched.slice(0, 10), ...galleryResult.unmatched.slice(0, 10)]) {
    markdown.push(`- ${doc.title || doc.name || 'Untitled'} (${doc.category || doc.type || 'unknown'})`);
  }
  markdown.push('');
  markdown.push('## Unused Local Image Files');
  markdown.push('');
  const usedPaths = new Set([...exactMatches, ...highConfidenceMatches].map(item => item.proposedPublicImagePath));
  const unusedFiles = imageFiles.filter(file => !usedPaths.has(`/${file.relativePath}`));
  for (const file of unusedFiles.slice(0, 80)) {
    markdown.push(`- ${file.relativePath}`);
  }
  markdown.push('');
  markdown.push('## Duplicate Image Matches');
  markdown.push('');
  if (duplicateImageMatches.length) {
    for (const item of duplicateImageMatches) {
      markdown.push(`- ${item.proposedPublicImagePath}: ${item.recordCount} records`);
    }
  } else {
    markdown.push('No duplicate image assignments were produced in this dry run.');
  }
  markdown.push('');
  markdown.push('## Records With Duplicate or Conflicting Titles');
  markdown.push('');
  if (duplicateTitleGroups.length) {
    for (const group of duplicateTitleGroups.slice(0, 40)) {
      const names = group.records.map(item => `${item.collection}:${item.title}`).join(' | ');
      markdown.push(`- ${group.normalizedTitle}: ${names}`);
    }
  } else {
    markdown.push('No duplicate normalized titles were detected.');
  }
  markdown.push('');
  markdown.push('## Records That Already Contain Valid Images');
  markdown.push('');
  if (alreadyValidImages.length) {
    for (const item of alreadyValidImages.slice(0, 50)) {
      markdown.push(`- ${item.title} (${item.category}) -> ${item.currentImage}`);
    }
  } else {
    markdown.push('No records already referenced a valid local image path in the current data snapshot.');
  }
  markdown.push('');
  markdown.push('## Records Containing Broken, Placeholder, External, or Windows Image Paths');
  markdown.push('');
  if (problematicImages.length) {
    for (const item of problematicImages.slice(0, 80)) {
      markdown.push(`- ${item.title} (${item.category}) -> ${item.currentImage} [${item.reason}]`);
    }
  } else {
    markdown.push('No problematic image paths detected.');
  }
  markdown.push('');
  markdown.push('## AI-Generated Records That Must Not Be Modified');
  markdown.push('');
  if (aiRecords.length) {
    for (const item of aiRecords) {
      markdown.push(`- ${item.title} (${item.category}) -> ${item.currentImage} [source=${item.reason}]`);
    }
  } else {
    markdown.push('No AI-generated cake records were found in the current snapshot.');
  }
  markdown.push('');
  markdown.push('## Legacy or Inactive Records Detected During Matching');
  markdown.push('');
  if (legacyOrInactive.length) {
    for (const item of legacyOrInactive.slice(0, 80)) {
      markdown.push(`- ${item.title} (${item.category}) -> ${item.reason}`);
    }
  } else {
    markdown.push('No legacy or inactive records were detected.');
  }

  fs.mkdirSync(path.dirname(reportPath), { recursive: true });
  fs.writeFileSync(reportPath, markdown.join('\n'));
  console.log(`Dry-run report saved to ${reportPath}`);
  await mongoose.disconnect();
};

buildReport().catch(error => {
  console.error(error);
  process.exit(1);
});
