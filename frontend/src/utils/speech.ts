import { isSoundMuted } from "./soundFx";

const ARABIC_REGEX = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;

let currentAudio: HTMLAudioElement | null = null;

export function containsArabic(text?: string | null): boolean {
  if (!text) return false;
  return ARABIC_REGEX.test(text);
}

export function stopSpeech(): void {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Gracefully ignore browser speechSynthesis errors
    }
  }
}

function pickVoice(lang: string): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null;
  }
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return null;

  const lower = lang.toLowerCase();
  const candidates = lower.startsWith("ar")
    ? [lower, "ar-sa", "ar-eg", "ar"]
    : [lower, lower.split("-")[0]];

  for (const target of candidates) {
    const exact = voices.find((v) => v.lang.toLowerCase() === target);
    if (exact) return exact;
    const prefix = voices.find((v) => v.lang.toLowerCase().startsWith(target));
    if (prefix) return prefix;
  }
  return null;
}

function speakWithSynthesis(text: string, lang: string): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.85;
    utterance.pitch = 1.02;

    const voice = pickVoice(lang);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    }
    window.speechSynthesis.speak(utterance);
  } catch {
    // Gracefully degrade when a tablet browser lacks speech synthesis support
  }
}

export interface SpeakOptions {
  text?: string | null;
  lang?: string | null;
  audioFile?: string | null;
}

export function speakPrompt({ text, lang, audioFile }: SpeakOptions): void {
  if (isSoundMuted()) return;
  stopSpeech();

  const resolvedLang = lang || (containsArabic(text) ? "ar-SA" : "de-DE");

  if (audioFile) {
    const cleanFile = audioFile.replace(/^\/+/, "");
    const audio = new Audio(`/audio/${cleanFile}`);
    currentAudio = audio;
    audio.onerror = () => {
      if (currentAudio === audio) currentAudio = null;
      if (text) speakWithSynthesis(text, resolvedLang);
    };
    audio.play().catch(() => {
      if (currentAudio === audio) currentAudio = null;
      if (text) speakWithSynthesis(text, resolvedLang);
    });
    return;
  }

  if (text) {
    speakWithSynthesis(text, resolvedLang);
  }
}
