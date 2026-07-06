// Voice transcription via fal.ai (OpenAI Whisper-compatible endpoint)
// Replaces Manus Forge v1/audio/transcriptions
import { ENV } from "./env";

export type TranscribeOptions = {
  audioUrl: string;
  language?: string;
  prompt?: string;
};

export type WhisperSegment = {
  id: number;
  seek: number;
  start: number;
  end: number;
  text: string;
  tokens: number[];
  temperature: number;
  avg_logprob: number;
  compression_ratio: number;
  no_speech_prob: number;
};

export type WhisperResponse = {
  task: "transcribe";
  language: string;
  duration: number;
  text: string;
  segments: WhisperSegment[];
};

export type TranscriptionResponse = WhisperResponse;

export type TranscriptionError = {
  error: string;
  code: "FILE_TOO_LARGE" | "INVALID_FORMAT" | "TRANSCRIPTION_FAILED" | "UPLOAD_FAILED" | "SERVICE_ERROR";
  details?: string;
};

const FAL_AUDIO_URL = "https://fal.run/openrouter/router/openai/v1/audio/transcriptions";

function getFileExtension(mimeType: string): string {
  const map: Record<string, string> = {
    "audio/webm": "webm",
    "audio/mp3": "mp3",
    "audio/mpeg": "mp3",
    "audio/wav": "wav",
    "audio/wave": "wav",
    "audio/ogg": "ogg",
    "audio/m4a": "m4a",
    "audio/mp4": "m4a",
  };
  return map[mimeType] || "audio";
}

function getLanguageName(langCode: string): string {
  const map: Record<string, string> = {
    en: "English", es: "Spanish", fr: "French", de: "German",
    it: "Italian", pt: "Portuguese", ru: "Russian", ja: "Japanese",
    ko: "Korean", zh: "Chinese", ar: "Arabic", hi: "Hindi",
    nl: "Dutch", pl: "Polish", tr: "Turkish", sv: "Swedish",
    da: "Danish", no: "Norwegian", fi: "Finnish",
  };
  return map[langCode] || langCode;
}

export async function transcribeAudio(
  options: TranscribeOptions
): Promise<TranscriptionResponse | TranscriptionError> {
  if (!ENV.falKey) {
    return { error: "Voice transcription service is not configured", code: "SERVICE_ERROR", details: "FAL_KEY is not set" };
  }

  let audioBuffer: Buffer;
  let mimeType: string;
  try {
    const response = await fetch(options.audioUrl);
    if (!response.ok) {
      return { error: "Failed to download audio file", code: "INVALID_FORMAT", details: `HTTP ${response.status}` };
    }
    audioBuffer = Buffer.from(await response.arrayBuffer());
    mimeType = response.headers.get("content-type") || "audio/mpeg";
    const sizeMB = audioBuffer.length / (1024 * 1024);
    if (sizeMB > 16) {
      return { error: "Audio file exceeds maximum size limit", code: "FILE_TOO_LARGE", details: `${sizeMB.toFixed(2)}MB > 16MB` };
    }
  } catch (err) {
    return { error: "Failed to fetch audio file", code: "SERVICE_ERROR", details: String(err) };
  }

  const formData = new FormData();
  const filename = `audio.${getFileExtension(mimeType)}`;
  formData.append("file", new Blob([new Uint8Array(audioBuffer)], { type: mimeType }), filename);
  formData.append("model", "whisper-1");
  formData.append("response_format", "verbose_json");

  const promptText = options.prompt || (
    options.language
      ? `Transcribe the user's voice to text, the user's working language is ${getLanguageName(options.language)}`
      : "Transcribe the user's voice to text"
  );
  formData.append("prompt", promptText);

  try {
    const response = await fetch(FAL_AUDIO_URL, {
      method: "POST",
      headers: {
        Authorization: `Key ${ENV.falKey}`,
        "Accept-Encoding": "identity",
      },
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      return {
        error: "Transcription service request failed",
        code: "TRANSCRIPTION_FAILED",
        details: `${response.status} ${response.statusText}${errorText ? `: ${errorText}` : ""}`,
      };
    }

    const whisperResponse = (await response.json()) as WhisperResponse;
    if (!whisperResponse.text || typeof whisperResponse.text !== "string") {
      return { error: "Invalid transcription response", code: "SERVICE_ERROR", details: "No text in response" };
    }
    return whisperResponse;
  } catch (err) {
    return { error: "Voice transcription failed", code: "SERVICE_ERROR", details: String(err) };
  }
}
