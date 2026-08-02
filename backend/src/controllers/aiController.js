import { ApiError } from "../utils/ApiError.js";

const apiUrl = "https://api.openai.com/v1";
const timeoutMs = Number(process.env.OPENAI_REQUEST_TIMEOUT_MS || 90000);

const requireKey = () => {
  if (!process.env.OPENAI_API_KEY) throw new ApiError(503, "AI services are not configured. Add OPENAI_API_KEY to the backend environment.");
};

const readError = async response => {
  const body = await response.json().catch(() => ({}));
  return body?.error?.message || body?.message || "The AI service could not complete this request.";
};

const requestOpenAI = async (path, options) => {
  requireKey();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(`${apiUrl}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        ...options.headers
      }
    });
    if (!response.ok) throw new ApiError(response.status, await readError(response));
    return response;
  } catch (error) {
    if (error.name === "AbortError") throw new ApiError(504, "The AI request timed out. Please try again.");
    throw error;
  } finally {
    clearTimeout(timer);
  }
};

const promptFrom = value => {
  const prompt = String(value || "").trim();
  if (!prompt) throw new ApiError(422, "A prompt is required.");
  if (prompt.length > 6000) throw new ApiError(422, "The prompt must be 6,000 characters or fewer.");
  return prompt;
};

const imageResult = data => {
  const encoded = data?.data?.[0]?.b64_json;
  if (!encoded) throw new ApiError(502, "The AI service returned no image.");
  return `data:image/png;base64,${encoded}`;
};

export const generateText = async (req, res) => {
  const prompt = promptFrom(req.body.prompt);
  const response = await requestOpenAI("/responses", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: process.env.OPENAI_TEXT_MODEL || "gpt-5.6-sol",
      instructions: "You are WishGenie, an expert event-planning assistant. Follow the user's requested output format exactly. When asked for JSON, return valid JSON only.",
      input: prompt,
      max_output_tokens: 1800
    })
  });
  const data = await response.json();
  const text = data.output_text || data.output?.flatMap(item => item.content || []).map(item => item.text).filter(Boolean).join("\n");
  if (!text) throw new ApiError(502, "The AI service returned no text.");
  res.json({
    success: true,
    data: {
      text
    }
  });
};

export const generateImage = async (req, res) => {
  const prompt = promptFrom(req.body.prompt);
  const response = await requestOpenAI("/images/generations", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-2",
      prompt,
      size: "1024x1024",
      n: 1
    })
  });
  res.json({
    success: true,
    data: {
      image: imageResult(await response.json())
    }
  });
};

export const editImage = async (req, res) => {
  const prompt = promptFrom(req.body.prompt);
  if (!req.file) throw new ApiError(422, "A reference image is required.");
  const form = new FormData();
  form.append("model", process.env.OPENAI_IMAGE_MODEL || "gpt-image-2");
  form.append("prompt", prompt);
  form.append("size", "1024x1024");
  form.append("image", new Blob([req.file.buffer], {
    type: req.file.mimetype
  }), req.file.originalname || "reference.png");
  const response = await requestOpenAI("/images/edits", {
    method: "POST",
    body: form
  });
  res.json({
    success: true,
    data: {
      image: imageResult(await response.json())
    }
  });
};

export const transcribeAudio = async (req, res) => {
  if (!req.file) {
    console.warn("[AI transcription] No audio file received", {
      contentType: req.get("content-type") || "missing"
    });
    throw new ApiError(422, "An audio recording is required.");
  }
  if (req.file.size < 1024) throw new ApiError(422, "The recording was empty. Check your microphone permission, speak for a few seconds, and try again.");
  console.info("[AI transcription] Processing recording", {
    mimetype: req.file.mimetype,
    size: req.file.size
  });
  const form = new FormData();
  form.append("model", process.env.OPENAI_TRANSCRIPTION_MODEL || "gpt-4o-mini-transcribe");
  form.append("file", new Blob([req.file.buffer], {
    type: req.file.mimetype
  }), req.file.originalname || "recording.webm");
  const response = await requestOpenAI("/audio/transcriptions", {
    method: "POST",
    body: form
  });
  const data = await response.json();
  if (!data?.text) throw new ApiError(502, "The transcription service returned no text.");
  res.json({
    success: true,
    data: {
      text: data.text
    }
  });
};

export const generateSpeech = async (req, res) => {
  const input = String(req.body.text || "").trim();
  if (!input) throw new ApiError(422, "Text is required to generate speech.");
  if (input.length > 4096) throw new ApiError(422, "Speech text must be 4,096 characters or fewer.");
  const response = await requestOpenAI("/audio/speech", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: process.env.OPENAI_TTS_MODEL || "gpt-4o-mini-tts",
      input,
      voice: process.env.OPENAI_TTS_VOICE || "onyx",
      response_format: "mp3",
      speed: 0.84,
      instructions: "Use a clear, confident male voice with strong, even volume. Speak warmly and distinctly, with every word easy to understand. Keep the same polished event-planning-assistant delivery for every message."
    })
  });
  const audio = Buffer.from(await response.arrayBuffer());
  res.set({
    "Content-Type": "audio/mpeg",
    "Cache-Control": "no-store"
  }).send(audio);
};
