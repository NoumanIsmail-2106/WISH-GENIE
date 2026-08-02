import fs from "node:fs/promises";
import path from "node:path";
import Cake from "../models/Cake.js";
import SavedPlan from "../models/SavedPlan.js";
import { ApiError } from "../utils/ApiError.js";

const apiUrl = "https://api.openai.com/v1";
const timeoutMs = Number(process.env.OPENAI_REQUEST_TIMEOUT_MS || 90000);
const imageModel = () => process.env.OPENAI_IMAGE_MODEL || "gpt-image-2";
const imageSize = () => process.env.OPENAI_CAKE_IMAGE_SIZE || "1024x1024";
const imageQuality = () => process.env.OPENAI_CAKE_IMAGE_QUALITY || "medium";

const requireKey = () => {
  if (!process.env.OPENAI_API_KEY) throw new ApiError(503, "AI cake generation is not configured. Add OPENAI_API_KEY to the backend environment.");
};

const readError = async response => {
  const body = await response.json().catch(() => ({}));
  return body?.error?.message || body?.message || "The AI image service could not complete this cake design.";
};

const requestOpenAI = async (body) => {
  requireKey();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${apiUrl}/images/generations`, {
      method: "POST",
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(body)
    });
    if (!response.ok) throw new ApiError(response.status, await readError(response));
    return response.json();
  } catch (error) {
    if (error.name === "AbortError") throw new ApiError(504, "The AI cake image request timed out. Please try again.");
    throw error;
  } finally {
    clearTimeout(timer);
  }
};

const promptFrom = value => {
  const prompt = String(value || "").trim();
  if (!prompt) throw new ApiError(422, "A cake prompt is required.");
  if (prompt.length > 1200) throw new ApiError(422, "The cake prompt must be 1,200 characters or fewer.");
  return prompt;
};

const titleCase = value => String(value || "").replace(/\w\S*/g, word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());

const firstKeyword = (text, pairs) => pairs.find(([keywords]) => keywords.some(keyword => text.includes(keyword)))?.[1] || "";

const detectTheme = (prompt, occasion) => {
  const text = `${prompt} ${occasion || ""}`.toLowerCase();
  return firstKeyword(text, [
    [["nikkah", "nikah"], "Nikkah"],
    [["walima"], "Walima"],
    [["baraat", "barat"], "Baraat"],
    [["mehendi", "mehandi"], "Mehendi"],
    [["wedding", "bridal"], "Wedding"],
    [["engagement"], "Engagement"],
    [["birthday", "barbie", "unicorn", "superhero", "princess"], "Birthday"],
    [["baby shower", "baby elephant"], "Baby Shower"],
    [["corporate", "conference", "office"], "Corporate"],
    [["anniversary"], "Anniversary"],
    [["graduation"], "Graduation"],
    [["eid"], "Eid"],
    [["christmas"], "Christmas"],
    [["valentine"], "Valentine"],
    [["halloween"], "Halloween"],
    [["new year"], "New Year"]
  ]);
};

const detectCakeType = prompt => {
  const text = prompt.toLowerCase();
  return firstKeyword(text, [
    [["tier", "3 tier", "three tier", "2 tier", "two tier"], "Tiered Cake"],
    [["heart"], "Heart Cake"],
    [["drip"], "Drip Cake"],
    [["fondant"], "Fondant Cake"],
    [["ganache"], "Ganache Cake"],
    [["cupcake"], "Cupcake Tower"],
    [["photo"], "Photo Cake"],
    [["cheesecake"], "Cheesecake"],
    [["floral", "flower"], "Floral Cake"],
    [["minimal"], "Minimal Cake"]
  ]);
};

const detectFlavour = prompt => {
  const text = prompt.toLowerCase();
  return firstKeyword(text, [
    [["chocolate", "ganache"], "Chocolate"],
    [["vanilla"], "Vanilla"],
    [["red velvet"], "Red Velvet"],
    [["pineapple"], "Pineapple"],
    [["strawberry"], "Strawberry"],
    [["black forest"], "Black Forest"],
    [["butterscotch"], "Butterscotch"],
    [["mango"], "Mango"]
  ]);
};

const detectWeight = prompt => {
  const match = prompt.match(/\b(\d+(?:\.\d+)?)\s*(kg|kilogram|kilograms)\b/i);
  return match ? `${match[1]} KG` : "1 KG";
};

const estimatePrice = (prompt, theme, weight) => {
  const text = prompt.toLowerCase();
  const kg = Number(String(weight).match(/\d+(?:\.\d+)?/)?.[0] || 1);
  let price = 6500 + Math.max(0, kg - 1) * 2200;
  if (text.includes("tier")) price += 3500;
  if (text.includes("3 tier") || text.includes("three tier")) price += 3500;
  if (text.includes("4 tier") || text.includes("four tier")) price += 7000;
  if (["Wedding", "Walima", "Baraat", "Nikkah"].includes(theme)) price += 4500;
  if (text.includes("gold") || text.includes("luxury") || text.includes("royal")) price += 3500;
  if (text.includes("fondant")) price += 2500;
  return Math.max(5000, Math.round(price / 500) * 500);
};

const buildDescription = (prompt, theme, cakeType, flavour) => {
  const detected = [theme, cakeType, flavour && `${flavour} flavour`].filter(Boolean).join(", ");
  return `AI-generated cake design inspired by "${prompt}"${detected ? ` with ${detected}` : ""}.`;
};

const buildImagePrompt = (prompt, occasion) => [
  "Create a realistic professional bakery product photo of a custom celebration cake.",
  `Cake request: ${prompt}.`,
  occasion ? `Occasion: ${occasion}.` : "",
  "Show the complete cake clearly on a clean premium cake stand, with detailed frosting, edible decorations, and appetizing texture.",
  "No people, no watermark, no text overlays, no logos."
].filter(Boolean).join(" ");

const publicUploadUrl = (req, uploadPath) => `${req.protocol}://${req.get("host")}${uploadPath}`;

const saveGeneratedImage = async (req, result) => {
  const item = result?.data?.[0];
  if (!item?.b64_json && !item?.url) throw new ApiError(502, "The AI image service returned no cake image.");
  if (item.url) return {
    imageUrl: item.url,
    imagePath: ""
  };
  const uploadRoot = path.resolve(process.env.UPLOAD_DIR || "uploads");
  const cakeDir = path.join(uploadRoot, "cakes");
  await fs.mkdir(cakeDir, {
    recursive: true
  });
  const filename = `ai-cake-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.png`;
  const filePath = path.join(cakeDir, filename);
  await fs.writeFile(filePath, Buffer.from(item.b64_json, "base64"));
  const relative = `/uploads/cakes/${filename}`;
  return {
    imageUrl: publicUploadUrl(req, relative),
    imagePath: relative
  };
};

const serializeCake = cakeInput => {
  const cake = typeof cakeInput.toObject === "function" ? cakeInput.toObject() : cakeInput;
  const id = String(cake._id || cake.id);
  const flavour = cake.flavour || cake.flavor || "";
  const image = cake.imageUrl || cake.image || "";
  const price = cake.estimatedPrice || cake.price || 0;
  return {
    ...cake,
    id,
    _id: id,
    name: cake.name || "AI Cake Design",
    prompt: cake.originalPrompt || cake.prompt || cake.name || "",
    description: cake.aiDescription || cake.description || "",
    theme: cake.theme || "",
    cakeType: cake.cakeType || "",
    flavor: flavour,
    flavour,
    weight: cake.weight || "1 KG",
    tier: cake.cakeType || "Custom",
    price,
    estimatedPrice: price,
    image,
    url: image
  };
};

const selectionPayload = body => ({
  weight: String(body.weight || body.cakeWeight || "").trim(),
  theme: String(body.theme || "").trim(),
  cakeType: String(body.cakeType || "").trim(),
  flavour: String(body.flavour || body.flavor || "").trim(),
  customNotes: String(body.customNotes || body.allergyNote || "").trim(),
  userSelection: String(body.userSelection || body.selectionMode || "ai").trim(),
  price: Number(body.price || body.estimatedPrice || 0)
});

export const listGeneratedCakeDesigns = async (req, res) => {
  const limit = Math.min(Number(req.query.limit || 50), 100);
  const cakes = await Cake.find({
    source: "ai",
    status: "published"
  }).sort("-createdAt").limit(limit).lean();
  res.json({
    success: true,
    data: cakes.map(serializeCake)
  });
};

export const generateCakeDesign = async (req, res) => {
  const prompt = promptFrom(req.body.prompt);
  const occasion = String(req.body.occasion || "").trim();
  const theme = detectTheme(prompt, occasion);
  const cakeType = detectCakeType(prompt);
  const flavour = detectFlavour(prompt);
  const weight = detectWeight(prompt);
  const price = estimatePrice(prompt, theme, weight);
  const description = buildDescription(prompt, theme, cakeType, flavour);
  const requestBody = {
    model: imageModel(),
    prompt: buildImagePrompt(prompt, occasion),
    size: imageSize(),
    n: 1
  };
  if (imageQuality()) requestBody.quality = imageQuality();
  const imageResult = await requestOpenAI(requestBody);
  const {
    imageUrl,
    imagePath
  } = await saveGeneratedImage(req, imageResult);
  const cake = await Cake.create({
    name: `${theme || "Custom"} AI Cake`,
    description,
    aiDescription: description,
    source: "ai",
    createdBy: req.user.id,
    originalPrompt: prompt,
    prompt,
    occasion,
    theme,
    cakeType,
    flavor: flavour,
    flavour,
    weight,
    price,
    estimatedPrice: price,
    image: imageUrl,
    imageUrl,
    imagePath,
    tags: ["ai-generated", "cake-builder", occasion, theme, cakeType, flavour].filter(Boolean).map(tag => String(tag).toLowerCase()),
    status: "published"
  });
  res.status(201).json({
    success: true,
    data: serializeCake(cake)
  });
};

export const selectCakeDesign = async (req, res) => {
  const cake = await Cake.findOne({
    _id: req.params.id,
    source: "ai",
    status: "published"
  });
  if (!cake) throw new ApiError(404, "AI cake design not found.");
  const selected = selectionPayload(req.body);
  const selectedDetails = {
    ...selected,
    prompt: cake.originalPrompt || cake.prompt,
    aiDescription: cake.aiDescription || cake.description,
    image: cake.imageUrl || cake.image
  };
  cake.weight = selected.weight || cake.weight;
  cake.theme = selected.theme;
  cake.cakeType = selected.cakeType;
  cake.flavor = selected.flavour;
  cake.flavour = selected.flavour;
  cake.customNotes = selected.customNotes;
  cake.userSelection = selected.userSelection;
  cake.selectedBy = req.user.id;
  cake.selectedDetails = selectedDetails;
  cake.selections.push({
    user: req.user.id,
    ...selected
  });
  await cake.save();
  if (req.body.planId) {
    const planUpdate = {
      cakeSelectionMode: selected.userSelection,
      currentStage: "cake-builder-selected"
    };
    if (req.body.planCake) planUpdate.cake = req.body.planCake;
    if (Array.isArray(req.body.planServices)) planUpdate.services = req.body.planServices;
    if (req.body.totalAmount !== undefined) planUpdate.totalAmount = req.body.totalAmount;
    await SavedPlan.updateOne({
      _id: req.body.planId,
      user: req.user.id
    }, {
      $set: planUpdate
    });
  }
  res.json({
    success: true,
    data: serializeCake(cake)
  });
};
