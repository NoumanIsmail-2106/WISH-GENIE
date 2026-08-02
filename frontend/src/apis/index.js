import client from '../api/client';
let lastSpeechText = '';
let lastSpeechAt = 0;
let activePlannerAudio;
let activePlannerAudioContext;
let activePlannerAudioUrl;
let activePlannerAudioToken = 0;
const stopPlannerSpeech = () => {
  activePlannerAudio?.pause();
  activePlannerAudio = undefined;
  activePlannerAudioContext?.close().catch(() => {});
  activePlannerAudioContext = undefined;
  if (activePlannerAudioUrl) URL.revokeObjectURL(activePlannerAudioUrl);
  activePlannerAudioUrl = undefined;
  activePlannerAudioToken += 1;
};
const imageFromPayload = payload => payload?.data?.data?.image || payload?.data?.data?.url || payload?.data?.data?.imageUrl || payload?.data?.image || payload?.data?.url || payload?.data?.imageUrl || payload?.image || payload?.url || payload?.imageUrl || "";
export const callDeepSeekAI = async prompt => {
  try {
    const response = await client.post('/ai/text', {
      prompt
    });
    return {
      result: response.data.text,
      source: 'openai'
    };
  } catch (error) {
    throw new Error(error.message || 'AI text generation is temporarily unavailable.');
  }
};
export const callHuggingFaceSTT = async audioBlob => {
  try {
    if (!(audioBlob instanceof Blob) || audioBlob.size < 1024) throw new Error('The recording was empty. Check your microphone and speak for a few seconds before trying again.');
    const form = new FormData();
    const mimeType = audioBlob.type || 'audio/webm';
    const extension = mimeType.includes('ogg') ? 'ogg' : mimeType.includes('mp4') || mimeType.includes('m4a') ? 'm4a' : mimeType.includes('wav') ? 'wav' : 'webm';
    form.append('audio', audioBlob, `recording.${extension}`);
    const token = localStorage.getItem('wishgenie_access_token');
    const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'}/ai/audio/transcribe`, {
      method: 'POST',
      headers: token ? {
        Authorization: `Bearer ${token}`
      } : undefined,
      body: form
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(payload.message || `Transcription request failed (${response.status}).`);
    return {
      text: payload.data?.text || ''
    };
  } catch (error) {
    throw new Error(error.message || 'Speech recognition is temporarily unavailable.');
  }
};
export const callFluxImageGeneration = async prompt => {
  try {
    const response = await client.post('/ai/image/generate', {
      prompt
    });
    return {
      image: imageFromPayload(response)
    };
  } catch (error) {
    throw new Error(error.message || 'AI image generation is temporarily unavailable.');
  }
};
export const callImageAnalysis = async imageFile => {
  throw new Error('Image analysis requires a backend vision endpoint.');
};
const extractThemeFromCaption = caption => {
  const lower = caption.toLowerCase();
  if (lower.includes('wedding')) return 'Romantic Wedding';
  if (lower.includes('birthday')) return 'Birthday Celebration';
  if (lower.includes('party')) return 'Party Theme';
  if (lower.includes('engagement')) return 'Engagement Theme';
  if (lower.includes('garden')) return 'Garden Theme';
  if (lower.includes('royal') || lower.includes('gold')) return 'Royal Theme';
  if (lower.includes('floral') || lower.includes('flower')) return 'Floral Theme';
  return 'Elegant Celebration';
};
const extractColorsFromCaption = caption => {
  const colors = ['Pink', 'White', 'Gold'];
  const lower = caption.toLowerCase();
  if (lower.includes('red')) colors.push('Red');
  if (lower.includes('blue')) colors.push('Blue');
  if (lower.includes('green')) colors.push('Green');
  if (lower.includes('purple')) colors.push('Purple');
  if (lower.includes('rose')) colors.push('Rose');
  if (lower.includes('gold')) colors.push('Gold');
  return colors.slice(0, 4);
};
const extractElementsFromCaption = caption => {
  const elements = [];
  const lower = caption.toLowerCase();
  if (lower.includes('flower') || lower.includes('floral')) elements.push('Flowers');
  if (lower.includes('light')) elements.push('Lighting');
  if (lower.includes('stage')) elements.push('Stage Decor');
  if (lower.includes('balloon')) elements.push('Balloons');
  if (lower.includes('candle')) elements.push('Candles');
  if (lower.includes('drap') || lower.includes('fabric')) elements.push('Drapes');
  if (lower.includes('chair') || lower.includes('seat')) elements.push('Seating');
  if (elements.length === 0) elements.push('Decor Items');
  return elements.slice(0, 5);
};
const extractVibeFromCaption = caption => {
  const lower = caption.toLowerCase();
  if (lower.includes('romantic')) return 'Romantic & Elegant';
  if (lower.includes('luxury') || lower.includes('premium')) return 'Luxury & Premium';
  if (lower.includes('fun') || lower.includes('colorful')) return 'Fun & Colorful';
  if (lower.includes('traditional')) return 'Traditional & Cultural';
  if (lower.includes('modern')) return 'Modern & Minimal';
  if (lower.includes('rustic') || lower.includes('garden')) return 'Rustic & Natural';
  return 'Elegant & Beautiful';
};
export const callImageToImage = async (imageFile, prompt) => {
  try {
    const form = new FormData();
    form.append('image', imageFile);
    form.append('prompt', prompt);
    const response = await client.post('/ai/image/edit', form, {
      headers: {
        'Content-Type': 'multipart/form-data'
      }
    });
    return imageFromPayload(response);
  } catch (error) {
    return null;
  }
};
export const speakPlannerText = async (text, options = {}) => {
  const message = String(text || '').trim();
  if (!message || (message === lastSpeechText && Date.now() - lastSpeechAt < 3000)) return;
  lastSpeechText = message;
  lastSpeechAt = Date.now();
  stopPlannerSpeech();
  const runToken = activePlannerAudioToken;
  try {
    const audioBlob = await client.post('/ai/audio/speech', {
      text: message
    }, {
      responseType: 'blob'
    });
    if (runToken !== activePlannerAudioToken) return;
    if (!(audioBlob instanceof Blob) || !audioBlob.size) throw new Error('Speech service returned no audio.');
    const url = URL.createObjectURL(audioBlob);
    activePlannerAudioUrl = url;
    const audio = new Audio(url);
    activePlannerAudio = audio;
    audio.volume = 1;
    const cleanUp = () => {
      if (activePlannerAudio === audio) activePlannerAudio = undefined;
      if (activePlannerAudioUrl === url) {
        URL.revokeObjectURL(url);
        activePlannerAudioUrl = undefined;
      }
    };
    audio.addEventListener('canplay', () => options.onReady?.(), { once: true });
    audio.addEventListener('play', () => options.onStart?.(), { once: true });
    audio.addEventListener('ended', () => {
      options.onEnd?.();
      cleanUp();
    }, { once: true });
    audio.addEventListener('error', () => {
      options.onError?.();
      cleanUp();
    }, { once: true });
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext) {
      const context = new AudioContext();
      const source = context.createMediaElementSource(audio);
      const gain = context.createGain();
      gain.gain.value = 2.2;
      source.connect(gain).connect(context.destination);
      activePlannerAudioContext = context;
      const cleanUpContext = () => {
        context.close();
        if (activePlannerAudioContext === context) activePlannerAudioContext = undefined;
      };
      audio.addEventListener('ended', cleanUpContext, { once: true });
      audio.addEventListener('error', cleanUpContext, { once: true });
      await context.resume();
    }
    await new Promise((resolve, reject) => {
      audio.addEventListener('ended', resolve, { once: true });
      audio.addEventListener('error', reject, { once: true });
      audio.play().catch(reject);
    });
  } catch (error) {
    options.onError?.();
    console.warn('Planner speech could not be played.', error.message || error);
  }
};
export const cancelPlannerSpeech = stopPlannerSpeech;
