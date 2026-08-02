import { InferenceClient } from "@huggingface/inference";
const imageEndpoint = import.meta.env.VITE_TEXT_TO_IMAGE_API_URL;
const imageModel = import.meta.env.VITE_TEXT_TO_IMAGE_MODEL || "krea/Krea-2-Turbo";
const speechEndpoint = import.meta.env.VITE_SPEECH_TO_TEXT_API_URL;
const apiKey = import.meta.env.VITE_AI_SERVICE_API_KEY || import.meta.env.VITE_HUGGINGFACE_TOKEN;
const readError = async response => {
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    const body = await response.json().catch(() => null);
    return body?.error || body?.message || JSON.stringify(body);
  }
  return (await response.text().catch(() => "")).slice(0, 300);
};
const request = async (url, options, timeout = 90000) => {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeout);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal
    });
  } catch (error) {
    if (error.name === "AbortError") throw new Error("The request timed out. Please try again.");
    throw error;
  } finally {
    window.clearTimeout(timer);
  }
};
const authHeaders = () => apiKey ? {
  Authorization: `Bearer ${apiKey}`
} : {};
export async function generateCakeImage(prompt) {
  if (!apiKey) throw new Error("Image generation needs a Hugging Face token. Add VITE_HUGGINGFACE_TOKEN to .env.");
  const usesCustomProxy = imageEndpoint && !imageEndpoint.includes("router.huggingface.co");
  if (usesCustomProxy) {
    const response = await request(imageEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders()
      },
      body: JSON.stringify({
        inputs: prompt,
        prompt
      })
    });
    if (!response.ok) throw new Error((await readError(response)) || `Image generation failed (${response.status}).`);
    const contentType = response.headers.get("content-type") || "";
    if (contentType.startsWith("image/")) {
      const blob = await response.blob();
      if (!blob.size) throw new Error("The image service returned an empty image.");
      return URL.createObjectURL(blob);
    }
    const body = await response.json().catch(() => null);
    const image = body?.image || body?.imageUrl || body?.url || body?.data?.[0]?.url;
    if (typeof image === "string") return image;
    throw new Error(body?.error || "The image service returned an unsupported response.");
  }
  const client = new InferenceClient(apiKey);
  const image = await client.textToImage({
    provider: "auto",
    model: imageModel,
    inputs: prompt
  });
  if (!(image instanceof Blob) || !image.size) throw new Error("The image service returned an empty image.");
  return URL.createObjectURL(image);
}
export async function transcribeCakePrompt(audioBlob) {
  if (!speechEndpoint) throw new Error("Speech-to-text is not configured yet.");
  const response = await request(speechEndpoint, {
    method: "POST",
    headers: {
      ...authHeaders(),
      "Content-Type": audioBlob.type || "audio/webm"
    },
    body: audioBlob
  }, 60000);
  if (!response.ok) throw new Error((await readError(response)) || `Transcription failed (${response.status}).`);
  const body = await response.json().catch(() => null);
  if (!body?.text) throw new Error("The speech service returned no transcription.");
  return body.text.trim();
}
