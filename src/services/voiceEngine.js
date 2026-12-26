let currentAudio = null;
let currentAudioUrl = null;
let activeController = null;
let playbackId = 0;
let fallbackTimer = null;

function cleanTextForSpeech(text) {
  return text
    .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F900}-\u{1F9FF}\u{1FA70}-\u{1FAFF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stopSpeaking() {
  playbackId += 1;
  activeController?.abort();
  activeController = null;
  window.clearTimeout(fallbackTimer);
  fallbackTimer = null;

  if (currentAudio) {
    currentAudio.pause();
    currentAudio.onplay = null;
    currentAudio.onended = null;
    currentAudio.onerror = null;
    try {
      currentAudio.removeAttribute('src');
      currentAudio.load();
    } catch {
      // Audio cleanup is best-effort across browsers.
    }
    currentAudio = null;
  }
  if (currentAudioUrl) {
    URL.revokeObjectURL(currentAudioUrl);
    currentAudioUrl = null;
  }
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

// Fallback gamit ang browser voice kung walang ElevenLabs key o mag-error
function fallbackBrowserSpeak(text, { onStart, onEnd } = {}, requestId) {
  const isCurrent = () => requestId === playbackId;
  if (!('speechSynthesis' in window)) {
    if (isCurrent()) onStart?.();
    fallbackTimer = window.setTimeout(() => {
      if (isCurrent()) onEnd?.();
    }, 2000);
    return;
  }
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-PH';
  utterance.pitch = 1.22;
  utterance.rate = 0.96;
  utterance.onstart = () => { if (isCurrent()) onStart?.(); };
  utterance.onend = () => { if (isCurrent()) onEnd?.(); };
  utterance.onerror = () => { if (isCurrent()) onEnd?.(); };
  window.speechSynthesis.speak(utterance);
}

export async function speakText(text, { onStart, onEnd } = {}) {
  stopSpeaking();
  const requestId = playbackId;
  const isCurrent = () => requestId === playbackId;
  const cleaned = cleanTextForSpeech(text);
  if (!cleaned) {
    onEnd?.();
    return;
  }

  const controller = new AbortController();
  activeController = controller;
  const timeoutId = window.setTimeout(() => controller.abort(), 20000);
  let audioUrl = null;
  let audio = null;
  try {
    const response = await fetch('/api/tts', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'audio/mpeg'
      },
      signal: controller.signal,
      body: JSON.stringify({ text: cleaned })
    });

    if (!response.ok) {
      throw new Error(`Text-to-speech request failed: ${response.status}`);
    }

    const audioBlob = await response.blob();
    if (!isCurrent()) return;
    audioUrl = URL.createObjectURL(audioBlob);
    currentAudioUrl = audioUrl;
    audio = new Audio(audioUrl);
    currentAudio = audio;

    const releaseAudio = () => {
      audio.onplay = null;
      audio.onended = null;
      audio.onerror = null;
      if (currentAudio === audio) currentAudio = null;
      if (currentAudioUrl === audioUrl) {
        URL.revokeObjectURL(audioUrl);
        currentAudioUrl = null;
      }
    };

    audio.onplay = () => { if (isCurrent()) onStart?.(); };
    audio.onended = () => {
      if (!isCurrent()) return;
      releaseAudio();
      onEnd?.();
    };
    audio.onerror = () => {
      if (!isCurrent()) return;
      releaseAudio();
      onEnd?.();
    };

    await audio.play();
  } catch (err) {
    if (!isCurrent()) return;
    if (audio) {
      audio.onplay = null;
      audio.onended = null;
      audio.onerror = null;
      audio.pause();
      if (currentAudio === audio) currentAudio = null;
    }
    if (audioUrl && currentAudioUrl === audioUrl) {
      URL.revokeObjectURL(audioUrl);
      currentAudioUrl = null;
    }
    console.warn('Text-to-speech failed, falling back to browser voice:', err);
    fallbackBrowserSpeak(cleaned, { onStart, onEnd }, requestId);
  } finally {
    window.clearTimeout(timeoutId);
    if (activeController === controller) activeController = null;
  }
}