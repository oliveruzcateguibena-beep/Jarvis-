import { AssistanceToneId, FaceProfile } from '../types/jarvis';
import { ASSISTANCE_TONES, formatUserAddress } from './userProfile';

export const FACE_PROFILE_STORAGE_KEY = 'jarvis_face_profile_v1';

export function getSavedFaceProfile(): FaceProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(FACE_PROFILE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object' && parsed.referenceImageBase64 && parsed.ownerName) {
      return {
        id: String(parsed.id || `FACE-${Date.now()}`),
        ownerName: String(parsed.ownerName),
        firstName: String(parsed.firstName || parsed.ownerName.split(' ')[0] || 'Usuario'),
        enrolledAt: String(parsed.enrolledAt || new Date().toISOString()),
        referenceImageBase64: String(parsed.referenceImageBase64),
        descriptorSummary: parsed.descriptorSummary ? String(parsed.descriptorSummary) : undefined,
        lumaSignature: Array.isArray(parsed.lumaSignature) ? parsed.lumaSignature.map(Number) : [],
        autoScanOnLaunch: parsed.autoScanOnLaunch !== false,
      };
    }
  } catch (err) {
    console.warn('No se pudo leer el perfil facial:', err);
  }
  return null;
}

export function saveFaceProfile(profile: FaceProfile): FaceProfile {
  try {
    localStorage.setItem(FACE_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch (err) {
    console.error('Error guardando perfil facial en localStorage:', err);
  }
  return profile;
}

export function clearFaceProfile(): void {
  try {
    localStorage.removeItem(FACE_PROFILE_STORAGE_KEY);
  } catch {}
}

export function setFaceAutoScanOnLaunch(enabled: boolean): FaceProfile | null {
  const current = getSavedFaceProfile();
  if (!current) return null;
  const updated: FaceProfile = {
    ...current,
    autoScanOnLaunch: enabled,
  };
  return saveFaceProfile(updated);
}

/**
 * Extracts an 8x8 centered normalized luminance signature (64 floats)
 * from a video/image canvas for fast offline local similarity comparison.
 */
export function extractLumaSignatureFromCanvas(sourceCanvas: HTMLCanvasElement): number[] {
  const grid = 8;
  const mini = document.createElement('canvas');
  mini.width = grid;
  mini.height = grid;
  const ctx = mini.getContext('2d');
  if (!ctx) return new Array(grid * grid).fill(0);

  // Focus on central 62% region where the user's face normally sits
  const sx = Math.round(sourceCanvas.width * 0.19);
  const sy = Math.round(sourceCanvas.height * 0.12);
  const sw = Math.max(8, Math.round(sourceCanvas.width * 0.62));
  const sh = Math.max(8, Math.round(sourceCanvas.height * 0.72));

  ctx.drawImage(sourceCanvas, sx, sy, sw, sh, 0, 0, grid, grid);
  const imgData = ctx.getImageData(0, 0, grid, grid).data;

  const raw: number[] = [];
  let sum = 0;
  for (let i = 0; i < imgData.length; i += 4) {
    const luma = 0.299 * imgData[i] + 0.587 * imgData[i + 1] + 0.114 * imgData[i + 2];
    raw.push(luma);
    sum += luma;
  }

  const mean = sum / raw.length;
  const centered = raw.map((v) => v - mean);
  const norm = Math.sqrt(centered.reduce((acc, v) => acc + v * v, 0)) || 1;
  return centered.map((v) => Number((v / norm).toFixed(4)));
}

/**
 * Computes cosine similarity converted to a 0-100 score.
 */
export function computeFaceLumaSimilarity(a: number[], b: number[]): number {
  if (!a.length || !b.length || a.length !== b.length) return 0;
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  const denom = Math.sqrt(magA) * Math.sqrt(magB);
  if (denom <= 1e-6) return 0;
  const cosine = Math.max(-1, Math.min(1, dot / denom));
  return Math.round(((cosine + 1) / 2) * 100);
}

/**
 * Captures a compressed JPEG (<= 360px width) and its luminance signature from a live video element.
 */
export function captureVideoFrameForFace(
  video: HTMLVideoElement,
  maxWidth = 360
): { base64DataUrl: string; lumaSignature: number[]; brightness: number } | null {
  if (!video.videoWidth || !video.videoHeight) return null;

  const scale = Math.min(1, maxWidth / video.videoWidth);
  const w = Math.max(160, Math.round(video.videoWidth * scale));
  const h = Math.max(120, Math.round(video.videoHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Mirror horizontally to match natural selfie preview
  ctx.translate(w, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, 0, 0, w, h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);

  // Measure average brightness so completely dark/covered frames aren't falsely accepted
  const sampleData = ctx.getImageData(0, 0, w, h).data;
  let lumaTotal = 0;
  let count = 0;
  for (let i = 0; i < sampleData.length; i += 16) {
    lumaTotal +=
      0.299 * sampleData[i] + 0.587 * sampleData[i + 1] + 0.114 * sampleData[i + 2];
    count++;
  }
  const brightness = count > 0 ? Math.round(lumaTotal / count) : 0;

  const lumaSignature = extractLumaSignatureFromCanvas(canvas);
  const base64DataUrl = canvas.toDataURL('image/jpeg', 0.82);

  return { base64DataUrl, lumaSignature, brightness };
}

export interface DetectedFaceBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Uses the native Chromium Shape Detection API (FaceDetector) when available.
 * Returns null gracefully on unsupported browsers.
 */
export async function detectBrowserFaceBounds(
  video: HTMLVideoElement
): Promise<DetectedFaceBox | null> {
  try {
    const FaceDetectorCtor = (window as any).FaceDetector;
    if (!FaceDetectorCtor || !video.videoWidth || !video.videoHeight) return null;
    const detector = new FaceDetectorCtor({ fastMode: true, maxDetectedFaces: 1 });
    const faces = await detector.detect(video);
    if (Array.isArray(faces) && faces.length > 0 && faces[0].boundingBox) {
      const box = faces[0].boundingBox;
      return {
        x: box.x,
        y: box.y,
        width: box.width,
        height: box.height,
      };
    }
  } catch {
    // Not supported or temporarily unavailable
  }
  return null;
}

export function buildPersonalizedWelcomeGreeting(
  name: string,
  title?: string,
  assistanceTone: AssistanceToneId = 'british_butler'
): string {
  const cleanName = (name || '').trim() || 'Usuario';
  const address = formatUserAddress({ name: cleanName, title });
  const hour = new Date().getHours();
  const timeGreeting =
    hour >= 5 && hour < 12
      ? 'Buenos días'
      : hour >= 12 && hour < 20
      ? 'Buenas tardes'
      : 'Buenas noches';

  switch (assistanceTone) {
    case 'executive_tactical':
      return `${timeGreeting}, ${address}. Reconocimiento facial confirmado. Todos los módulos operativos en línea.`;
    case 'warm_companion':
      return `¡${timeGreeting}, ${cleanName}! Qué alegría verte de nuevo. Bienvenido a J.A.R.V.I.S., ¿en qué te ayudo hoy?`;
    case 'witty_stark':
      return `${timeGreeting}, ${address}. Escaneo facial impecable, como siempre. Bienvenido a bordo de J.A.R.V.I.S.`;
    case 'british_butler':
    default: {
      const toneLine = ASSISTANCE_TONES.british_butler.buildGreeting(address);
      return `${timeGreeting}, ${address}. Identidad facial verificada. Bienvenido; ${toneLine.charAt(0).toLowerCase()}${toneLine.slice(1)}`;
    }
  }
}
