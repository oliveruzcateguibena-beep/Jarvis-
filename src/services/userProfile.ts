import { AssistanceToneId, UserIdentityProfile } from '../types/jarvis';
import { getSavedVoiceprint, saveVoiceprint } from './voiceBiometrics';

export const USER_PROFILE_STORAGE_KEY = 'jarvis_user_profile_v1';

export interface AssistanceToneOption {
  id: AssistanceToneId;
  label: string;
  shortLabel: string;
  description: string;
  rateDelta: number;
  pitchDelta: number;
  buildGreeting: (address: string) => string;
}

export const ASSISTANCE_TONES: Record<AssistanceToneId, AssistanceToneOption> = {
  british_butler: {
    id: 'british_butler',
    label: 'Mayordomo Británico',
    shortLabel: 'Mayordomo',
    description: 'Refinado, calmado, educado e impasible en toda circunstancia.',
    rateDelta: 0,
    pitchDelta: 0,
    buildGreeting: (addr) =>
      `A su entera disposición, ${addr}. Todos los sistemas del teléfono operan con serenidad y precisión.`,
  },
  executive_tactical: {
    id: 'executive_tactical',
    label: 'Táctico Ejecutivo',
    shortLabel: 'Táctico',
    description: 'Directo, preciso, técnico y orientado a resultados inmediatos.',
    rateDelta: 0.08,
    pitchDelta: 0.02,
    buildGreeting: (addr) =>
      `Sistemas en línea, ${addr}. Enlace Multi-IA y controles nativos listos para su próxima orden.`,
  },
  warm_companion: {
    id: 'warm_companion',
    label: 'Cercano y Cálido',
    shortLabel: 'Cercano',
    description: 'Amable, conversacional, atento y humano en el trato diario.',
    rateDelta: 0.02,
    pitchDelta: 0.04,
    buildGreeting: (addr) =>
      `Qué gusto saludarle, ${addr}. Estoy aquí para ayudarle con todo lo que necesite hoy.`,
  },
  witty_stark: {
    id: 'witty_stark',
    label: 'Ingenio Stark',
    shortLabel: 'Ingenio',
    description: 'Brillante, sutilmente irónico y carismático sin perder eficiencia.',
    rateDelta: 0.05,
    pitchDelta: 0.05,
    buildGreeting: (addr) =>
      `Bienvenido de nuevo, ${addr}. Prometo no hacer demasiados comentarios ingeniosos mientras gestiono su teléfono.`,
  },
};

export const TITLE_PRESETS = [
  'Señor',
  'Señora',
  'Jefe',
  'Comandante',
  'Doctor',
  'Ingeniero',
  'Solo nombre',
];

export function formatUserAddress(profile: Partial<UserIdentityProfile> | null | undefined): string {
  const name = (profile?.name || '').trim();
  const title = (profile?.title || '').trim();
  const effectiveTitle = title && title.toLowerCase() !== 'solo nombre' ? title : '';

  if (effectiveTitle && name) {
    return `${effectiveTitle} ${name}`;
  }
  if (name) {
    return name;
  }
  if (effectiveTitle) {
    return effectiveTitle;
  }
  return 'Señor';
}

export function getSavedUserProfile(): UserIdentityProfile | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(USER_PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.name) {
        return {
          name: String(parsed.name),
          title: typeof parsed.title === 'string' ? parsed.title : 'Señor',
          assistanceTone: ASSISTANCE_TONES[parsed.assistanceTone as AssistanceToneId]
            ? (parsed.assistanceTone as AssistanceToneId)
            : 'british_butler',
          voiceActor: parsed.voiceActor === 'milton_wolch' ? 'milton_wolch' : 'victor_agramunt',
          configuredAt: parsed.configuredAt,
        };
      }
    }
  } catch {}
  return null;
}

export function saveUserProfile(profile: UserIdentityProfile): UserIdentityProfile {
  const normalized: UserIdentityProfile = {
    name: profile.name.trim() || 'Usuario',
    title: profile.title.trim(),
    assistanceTone: ASSISTANCE_TONES[profile.assistanceTone]
      ? profile.assistanceTone
      : 'british_butler',
    voiceActor: profile.voiceActor === 'milton_wolch' ? 'milton_wolch' : 'victor_agramunt',
    configuredAt: profile.configuredAt || new Date().toISOString(),
  };

  try {
    localStorage.setItem(USER_PROFILE_STORAGE_KEY, JSON.stringify(normalized));
  } catch (err) {
    console.error('Failed to save user profile:', err);
  }

  // Keep biometric voiceprint ownerName synchronized with the personalized address
  const existingVp = getSavedVoiceprint();
  if (existingVp) {
    saveVoiceprint({
      ...existingVp,
      ownerName: formatUserAddress(normalized),
    });
  }

  return normalized;
}
