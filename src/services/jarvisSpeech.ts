// J.A.R.V.I.S. Speech Recognition & Neural Voice Synthesis Engine
// Streaming Gemini 3.8 Neural TTS + Web Audio Baritone Holographic Mastering + Smooth Sentence Queueing

import { JarvisVoiceActorId, AssistanceToneId } from '../types/jarvis';
import { sendRealPhoneNotification, backgroundSession } from './nativePhoneBridge';

export interface SpeechRecognitionHandlers {
  onStart?: () => void;
  onEnd?: () => void;
  onResult?: (transcript: string, isFinal: boolean) => void;
  onError?: (error: any) => void;
}

export type VoiceTonePreset = 'butler_calm' | 'tactical' | 'grok';

export interface VoiceActorProfile {
  id: JarvisVoiceActorId;
  name: string;
  shortName: string;
  subtitle: string;
  lang: string;
  defaultRate: number;
  pitch: number;
  samplePhrase: (salutation: string) => string;
}

export const VOICE_ACTOR_PROFILES: Record<JarvisVoiceActorId, VoiceActorProfile> = {
  victor_agramunt: {
    id: 'victor_agramunt',
    name: 'Jarvis',
    shortName: 'Jarvis',
    subtitle: 'Voz clásica J.A.R.V.I.S. • Calmado e impasible',
    lang: 'es-ES',
    defaultRate: 1.06,
    pitch: 0.88,
    samplePhrase: (s) =>
      `A su entera disposición, ${s}. Registro vocal de Jarvis calibrado; mayordomo británico en espera de sus instrucciones.`,
  },
  milton_wolch: {
    id: 'milton_wolch',
    name: 'Milton Wolch',
    shortName: 'M. Wolch',
    subtitle: 'Español latino • Sereno y distinguido',
    lang: 'es-MX',
    defaultRate: 1.04,
    pitch: 0.83,
    samplePhrase: (s) =>
      `Como usted ordene, ${s}. Registro vocal de Milton Wolch activado con serenidad y compostura para asistirle.`,
  },
};

const VOICE_ACTOR_STORAGE_KEY = 'jarvis_voice_actor_v1';
const SPEECH_RATE_STORAGE_KEY = 'jarvis_speech_rate_v1';

const FEMALE_VOICE_HINTS = [
  'google español',
  'google espanol',
  'google spanish',
  'es-es-x-ana',
  'es-es-x-eef',
  'es-es-x-eec',
  'es-us-x-sfb',
  'es-us-x-esd',
  'es-us-x-esc',
  'es-mx-x-',
  'smtf',
  'helena',
  'laura',
  'lucia',
  'lucía',
  'monica',
  'mónica',
  'conchita',
  'paulina',
  'sabina',
  'dalia',
  'paloma',
  'salome',
  'salomé',
  'elena',
  'sofia',
  'sofía',
  'camila',
  'catalina',
  'valentina',
  'marisol',
  'ximena',
  'esperanza',
  'angelica',
  'angélica',
  'francisca',
  'carmen',
  'maria',
  'maría',
  'ana ',
  'ines',
  'inés',
  'andrea',
  'valeria',
  'isabel',
  'patricia',
  'claudia',
  'natalia',
  'victoria',
  'rosa',
  'dolores',
  'juana',
  'penelope',
  'penélope',
  'lupe',
  'elisa',
  'carla',
  'sara',
  'samantha',
  'zira',
  'karen',
  'hazel',
  'susan',
  'aria',
  'jenny',
  'tessa',
  'female',
  'mujer',
  'femenin',
];

const MALE_VOICE_HINTS = [
  'alvaro',
  'álvaro',
  'pablo',
  'enrique',
  'raul',
  'raúl',
  'dario',
  'darío',
  'jorge',
  'rodrigo',
  'diego',
  'alonso',
  'tomas',
  'tomás',
  'juan',
  'andres',
  'andrés',
  'mateo',
  'sebastian',
  'sebastián',
  'gerardo',
  'emilio',
  'carlos',
  'sergio',
  'miguel',
  'david',
  'antonio',
  'manuel',
  'fernando',
  'alejandro',
  'luis',
  'javier',
  'daniel',
  'ernesto',
  'gustavo',
  'hector',
  'héctor',
  'ivan',
  'iván',
  'marcos',
  'nicolas',
  'nicolás',
  'oscar',
  'óscar',
  'pedro',
  'rafael',
  'ricardo',
  'roberto',
  'santiago',
  'victor',
  'víctor',
  'es-es-x-eed',
  'es-es-x-eee',
  'es-us-x-esf',
  'es-mx-x-sfd',
  'smtm',
  'eddy',
  'reed',
  'rocko',
  'grandpa',
  'male',
  'hombre',
  'masculin',
];

function voiceIdentityText(v: SpeechSynthesisVoice): string {
  return `${v.name || ''} ${v.voiceURI || ''}`.toLowerCase();
}

function isLikelyFemaleVoice(v: SpeechSynthesisVoice | string): boolean {
  const lower = typeof v === 'string' ? v.toLowerCase() : voiceIdentityText(v);
  return FEMALE_VOICE_HINTS.some((hint) => lower.includes(hint));
}

function isKnownMaleVoice(v: SpeechSynthesisVoice): boolean {
  const lower = voiceIdentityText(v);
  if (isLikelyFemaleVoice(lower)) return false;
  return MALE_VOICE_HINTS.some((hint) => lower.includes(hint));
}

function selectStrictMaleSpanishVoice(
  voices: SpeechSynthesisVoice[],
  actorId: JarvisVoiceActorId,
  lockedUri?: string
): SpeechSynthesisVoice | undefined {
  if (!voices.length) return undefined;

  // Always preserve the locked voice URI if still available so the voice never flips mid-session
  if (lockedUri) {
    const lockedMatch = voices.find((v) => v.voiceURI === lockedUri);
    if (lockedMatch && !isLikelyFemaleVoice(lockedMatch)) {
      return lockedMatch;
    }
  }

  const spanishVoices = voices.filter((v) => (v.lang || '').toLowerCase().startsWith('es'));
  if (spanishVoices.length === 0) return undefined;

  const esEsVoices = spanishVoices.filter((v) => (v.lang || '').toLowerCase().startsWith('es-es'));
  const latamVoices = spanishVoices.filter(
    (v) => (v.lang || '').toLowerCase().startsWith('es') && !(v.lang || '').toLowerCase().startsWith('es-es')
  );

  const primaryPool = actorId === 'victor_agramunt' ? esEsVoices : latamVoices;
  const secondaryPool = actorId === 'victor_agramunt' ? latamVoices : esEsVoices;

  // STRICT MALE SPANISH WHITELIST: NEVER pick female voices or jump to non-Spanish system voices
  return (
    primaryPool.find((v) => isKnownMaleVoice(v)) ||
    secondaryPool.find((v) => isKnownMaleVoice(v)) ||
    spanishVoices.find((v) => isKnownMaleVoice(v)) ||
    primaryPool.find((v) => !isLikelyFemaleVoice(v)) ||
    spanishVoices.find((v) => !isLikelyFemaleVoice(v))
  );
}

function sanitizeForSpeech(text: string): string {
  return text
    .replace(/https?:\/\/\S+/g, 'enlace web')
    .replace(/[*_`~#>\[\]]/g, ' ')
    .replace(/^\s*[-•]\s+/gm, '')
    .replace(/J\.A\.R\.V\.I\.S\./gi, 'Jarvis')
    .replace(/\bSr\./g, 'Señor')
    .replace(/\bSra\./g, 'Señora')
    .replace(/\n+/g, '. ')
    .replace(/\s+/g, ' ')
    .trim();
}

class JarvisSpeechService {
  private recognition: any = null;
  private isListening = false;
  private shouldKeepListening = false;
  private wakeWordOnly = false;
  private voiceActor: JarvisVoiceActorId = 'victor_agramunt';
  private assistanceTone: AssistanceToneId = 'british_butler';
  private speechRate = 1.06;
  private voicePreset: VoiceTonePreset = 'butler_calm';
  private handlers: SpeechRecognitionHandlers = {};
  private isSpeaking = false;
  private userSalutation = 'Señor';
  private silenceTimer: any = null;
  private latestInterimTranscript = '';
  private restartTimeout: any = null;
  private watchdogInterval: any = null;

  // Web Audio Mastering & Gapless Neural PCM Engine
  private audioCtx: AudioContext | null = null;
  private masterBus: AudioNode | null = null;
  private activeSources = new Set<AudioBufferSourceNode>();
  private nextPlayTime = 0;
  private speechSessionId = 0;
  private currentAbortController: AbortController | null = null;
  private sentenceQueue: { text: string; onEnd?: () => void }[] = [];
  private isDrainingQueue = false;
  private activeDrainSessionId = 0;
  private pcmCache = new Map<string, Float32Array>();
  private neuralTtsCooldownUntil = 0;
  private lastSpokeEndedAt = 0;
  private abortBrowserSpeech: (() => void) | null = null;
  private speakingListeners = new Set<(speaking: boolean) => void>();
  private lockedBrowserVoiceUris: Partial<Record<JarvisVoiceActorId, string>> = {};

  public subscribeSpeakingState(listener: (speaking: boolean) => void): () => void {
    this.speakingListeners.add(listener);
    listener(this.isSpeaking);
    return () => {
      this.speakingListeners.delete(listener);
    };
  }

  private setSpeakingState(speaking: boolean) {
    if (this.isSpeaking === speaking) return;
    this.isSpeaking = speaking;
    for (const listener of this.speakingListeners) {
      try {
        listener(speaking);
      } catch {}
    }
  }

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const savedActor = localStorage.getItem(VOICE_ACTOR_STORAGE_KEY) as JarvisVoiceActorId | null;
        if (savedActor && VOICE_ACTOR_PROFILES[savedActor]) {
          this.voiceActor = savedActor;
          this.speechRate = VOICE_ACTOR_PROFILES[savedActor].defaultRate;
        }
        const savedRate = localStorage.getItem(SPEECH_RATE_STORAGE_KEY);
        if (savedRate) {
          const parsed = parseFloat(savedRate);
          if (!Number.isNaN(parsed) && parsed >= 0.8 && parsed <= 1.35) {
            this.speechRate = parsed;
          }
        }
      } catch {}
    }

    this.initRecognition();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          this.unlockAudio();
          if (this.shouldKeepListening && !this.isListening && !this.isSpeaking) {
            setTimeout(() => this.safeStart(), 250);
          }
        }
      });
    }
    this.startWatchdog();
  }

  public unlockAudio() {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!this.audioCtx || this.audioCtx.state === 'closed') {
        this.masterBus = null;
        this.audioCtx = new AudioCtx();
      }
      if (this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      this.ensureMasterBus();
    } catch {}
  }

  private async ensureAudioRunning(): Promise<boolean> {
    this.unlockAudio();
    const ctx = this.audioCtx;
    if (!ctx || ctx.state === 'closed') return false;
    if (ctx.state === 'suspended') {
      try {
        await Promise.race([
          ctx.resume(),
          new Promise((resolve) => setTimeout(resolve, 250)),
        ]);
      } catch {}
    }
    return ctx.state === 'running';
  }

  // J.A.R.V.I.S. Studio Vocal Mastering Chain (Baritone warmth + Stark HUD clarity + subtle air sheen)
  private ensureMasterBus(): AudioNode | null {
    if (!this.audioCtx) return null;
    if (this.masterBus) return this.masterBus;

    const ctx = this.audioCtx;
    const input = ctx.createGain();
    input.gain.value = 1.05;

    // 1. Clean low-end cut
    const hpf = ctx.createBiquadFilter();
    hpf.type = 'highpass';
    hpf.frequency.value = 75;

    // 2. Refined British baritone chest warmth
    const warmth = ctx.createBiquadFilter();
    warmth.type = 'peaking';
    warmth.frequency.value = 175;
    warmth.Q.value = 1.0;
    warmth.gain.value = 2.6;

    // 3. Articulate HUD presence & diction clarity
    const presence = ctx.createBiquadFilter();
    presence.type = 'peaking';
    presence.frequency.value = 3200;
    presence.Q.value = 1.15;
    presence.gain.value = 3.0;

    // 4. Smooth dynamics compressor for calm, poised level
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -16;
    compressor.knee.value = 12;
    compressor.ratio.value = 3.2;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.14;

    // 5. Ultra-subtle holographic HUD resonance (11.5ms micro-reflection at 6% wet)
    const dryGain = ctx.createGain();
    dryGain.gain.value = 0.96;

    const sheenDelay = ctx.createDelay(0.1);
    sheenDelay.delayTime.value = 0.0115;

    const sheenFilter = ctx.createBiquadFilter();
    sheenFilter.type = 'highpass';
    sheenFilter.frequency.value = 1450;

    const wetGain = ctx.createGain();
    wetGain.gain.value = 0.065;

    input.connect(hpf);
    hpf.connect(warmth);
    warmth.connect(presence);

    presence.connect(dryGain);
    dryGain.connect(compressor);

    presence.connect(sheenDelay);
    sheenDelay.connect(sheenFilter);
    sheenFilter.connect(wetGain);
    wetGain.connect(compressor);

    compressor.connect(ctx.destination);

    this.masterBus = input;
    return input;
  }

  private playSuitCommChirp() {
    try {
      this.unlockAudio();
      if (!this.audioCtx) return;
      const now = this.audioCtx.currentTime;
      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(1180, now + 0.04);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.032, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

      osc.connect(gain);
      gain.connect(this.audioCtx.destination);

      osc.start(now);
      osc.stop(now + 0.055);
    } catch {}
  }

  public setUserSalutation(salutation: string) {
    this.userSalutation = salutation || 'señor';
  }

  public setWakeWordOnly(enabled: boolean) {
    this.wakeWordOnly = enabled;
  }

  public getWakeWordOnly() {
    return this.wakeWordOnly;
  }

  public setVoiceActor(actorId: JarvisVoiceActorId, applyDefaultRate = true) {
    if (!VOICE_ACTOR_PROFILES[actorId]) return;
    this.voiceActor = actorId;
    if (applyDefaultRate) {
      this.speechRate = VOICE_ACTOR_PROFILES[actorId].defaultRate;
    }
    try {
      localStorage.setItem(VOICE_ACTOR_STORAGE_KEY, actorId);
      if (applyDefaultRate) {
        localStorage.setItem(SPEECH_RATE_STORAGE_KEY, String(this.speechRate));
      }
    } catch {}
  }

  public getVoiceActor(): JarvisVoiceActorId {
    return this.voiceActor;
  }

  public getVoiceActorProfile(): VoiceActorProfile {
    return VOICE_ACTOR_PROFILES[this.voiceActor];
  }

  public setAssistanceTone(tone: AssistanceToneId) {
    this.assistanceTone = tone;
    const baseRate = VOICE_ACTOR_PROFILES[this.voiceActor].defaultRate;
    const delta =
      tone === 'executive_tactical'
        ? 0.06
        : tone === 'witty_stark'
        ? 0.04
        : tone === 'warm_companion'
        ? 0.01
        : 0;
    this.setSpeechRate(Number((baseRate + delta).toFixed(2)));
  }

  public getAssistanceTone(): AssistanceToneId {
    return this.assistanceTone;
  }

  public setSpeechRate(rate: number) {
    this.speechRate = Math.max(0.82, Math.min(1.35, rate));
    try {
      localStorage.setItem(SPEECH_RATE_STORAGE_KEY, String(this.speechRate));
    } catch {}
  }

  public getSpeechRate() {
    return this.speechRate;
  }

  public setVoicePreset(preset: VoiceTonePreset) {
    this.voicePreset = preset;
  }

  public getVoicePreset() {
    return this.voicePreset;
  }

  private startWatchdog() {
    if (typeof window === 'undefined') return;
    if (this.watchdogInterval) clearInterval(this.watchdogInterval);

    this.watchdogInterval = setInterval(() => {
      if (this.shouldKeepListening && !this.isListening && !this.isSpeaking) {
        this.safeStart();
      }
    }, 900);
  }

  private filterWakeWord(rawText: string): string | null {
    const trimmed = rawText.trim();
    if (!trimmed) return null;
    if (!this.wakeWordOnly) return trimmed;

    const match = trimmed.match(
      /^(?:oye\s+|hey\s+|hola\s+)?(?:jarvis|járvis|yarvis|harvis|jarbis|yarbis)[,:\s]*(.*)$/i
    );
    if (match) {
      return (match[1] || 'Jarvis').trim();
    }
    if (/jarvis|járvis|yarvis|harvis/i.test(trimmed)) {
      return trimmed.replace(/jarvis|járvis|yarvis|harvis/gi, '').trim() || 'Jarvis';
    }
    return null;
  }

  private initRecognition() {
    if (typeof window === 'undefined') return;

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      console.warn('SpeechRecognition API is not supported in this browser.');
      return;
    }

    this.recognition = new SpeechRecognition();
    this.recognition.continuous = true;
    this.recognition.interimResults = true;
    this.recognition.lang = 'es-ES';

    this.recognition.onstart = () => {
      this.isListening = true;
      this.handlers.onStart?.();
    };

    this.recognition.onend = () => {
      this.isListening = false;
      this.handlers.onEnd?.();

      if (this.shouldKeepListening && !this.isSpeaking) {
        if (this.restartTimeout) clearTimeout(this.restartTimeout);
        this.restartTimeout = setTimeout(() => {
          this.safeStart();
        }, 80);
      }
    };

    this.recognition.onresult = (event: any) => {
      let interim = '';
      let final = '';

      for (let i = event.resultIndex; i < event.results.length; ++i) {
        if (event.results[i].isFinal) {
          final += event.results[i][0].transcript;
        } else {
          interim += event.results[i][0].transcript;
        }
      }

      const text = (final || interim).trim();
      if (!text) return;

      // Ignore speaker echo while J.A.R.V.I.S. is speaking or within 350ms after finishing
      if (this.isSpeaking || Date.now() - this.lastSpokeEndedAt < 350) {
        return;
      }

      this.latestInterimTranscript = text;

      if (final) {
        if (this.silenceTimer) clearTimeout(this.silenceTimer);
        const filtered = this.filterWakeWord(text);
        this.latestInterimTranscript = '';
        if (filtered) {
          this.handlers.onResult?.(filtered, true);
        }
      } else {
        this.handlers.onResult?.(text, false);

        if (this.silenceTimer) clearTimeout(this.silenceTimer);
        this.silenceTimer = setTimeout(() => {
          if (this.latestInterimTranscript) {
            const committedText = this.latestInterimTranscript;
            this.latestInterimTranscript = '';
            const filtered = this.filterWakeWord(committedText);
            if (filtered) {
              this.handlers.onResult?.(filtered, true);
            }
          }
        }, 260);
      }
    };

    this.recognition.onerror = (err: any) => {
      if (err.error === 'no-speech' || err.error === 'aborted') {
        return;
      }
      if (
        err.error === 'not-allowed' ||
        err.error === 'service-not-allowed' ||
        err.error === 'audio-capture'
      ) {
        this.shouldKeepListening = false;
        this.isListening = false;
        this.handlers.onEnd?.();
      }
      this.handlers.onError?.(err);

      if (this.shouldKeepListening && !this.isSpeaking) {
        if (this.restartTimeout) clearTimeout(this.restartTimeout);
        this.restartTimeout = setTimeout(() => {
          this.safeStart();
        }, 200);
      }
    };
  }

  public setHandlers(handlers: SpeechRecognitionHandlers) {
    this.handlers = handlers;
  }

  public isRecognitionSupported(): boolean {
    return Boolean(this.recognition);
  }

  public safeStart(): boolean {
    if (!this.recognition || this.isListening || this.isSpeaking) return false;
    try {
      this.recognition.start();
      return true;
    } catch {
      return false;
    }
  }

  public startListening(continuous = true, interruptSpeech = false) {
    this.unlockAudio();
    if (interruptSpeech && this.isSpeaking) {
      this.stopSpeaking(false);
    }
    this.shouldKeepListening = continuous;
    return this.safeStart();
  }

  public stopListening() {
    this.shouldKeepListening = false;
    if (this.silenceTimer) clearTimeout(this.silenceTimer);
    if (!this.recognition) return;
    try {
      this.recognition.stop();
    } catch {}
  }

  public getIsListening() {
    return this.isListening;
  }

  private pauseListeningForSpeech() {
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch {}
    }
    this.setSpeakingState(true);
  }

  private finishSpeakingSession(onEnd?: () => void) {
    this.lastSpokeEndedAt = Date.now();
    this.setSpeakingState(false);
    onEnd?.();
    if (this.shouldKeepListening) {
      setTimeout(() => {
        if (!this.isSpeaking) {
          this.safeStart();
        }
      }, 140);
    }
  }

  // Schedule Float32 PCM samples seamlessly onto AudioContext timeline
  private async schedulePcmSamples(samples: Float32Array, sessionId: number): Promise<boolean> {
    if (sessionId !== this.speechSessionId || samples.length === 0) return false;
    const isRunning = await this.ensureAudioRunning();
    if (sessionId !== this.speechSessionId || !isRunning) return false;

    const ctx = this.audioCtx;
    const bus = this.ensureMasterBus();
    if (!ctx || !bus) return false;

    const buffer = ctx.createBuffer(1, samples.length, 24000);
    buffer.getChannelData(0).set(samples);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = this.speechRate;
    source.connect(bus);

    const now = ctx.currentTime;
    const startAt = Math.max(now + 0.015, this.nextPlayTime);
    const effectiveDuration = buffer.duration / this.speechRate;
    this.nextPlayTime = startAt + effectiveDuration;

    this.activeSources.add(source);
    source.onended = () => {
      this.activeSources.delete(source);
    };

    try {
      source.start(startAt);
      return true;
    } catch {
      this.activeSources.delete(source);
      return false;
    }
  }

  private waitForScheduledAudioToFinish(sessionId: number): Promise<void> {
    return new Promise((resolve) => {
      const deadline = Date.now() + 30000;
      const check = () => {
        if (
          sessionId !== this.speechSessionId ||
          this.activeSources.size === 0 ||
          this.audioCtx?.state !== 'running' ||
          Date.now() > deadline
        ) {
          resolve();
          return;
        }
        setTimeout(check, 45);
      };
      check();
    });
  }

  // Stream 24kHz 16-bit LE PCM from /api/tts/stream with sample-accurate byte alignment
  private async streamNeuralTTS(cleanText: string, sessionId: number): Promise<boolean> {
    const cacheKey = `${this.voiceActor}::${this.assistanceTone}::${cleanText}`;
    const cachedSamples = this.pcmCache.get(cacheKey);
    if (cachedSamples) {
      return await this.schedulePcmSamples(cachedSamples, sessionId);
    }

    if (Date.now() < this.neuralTtsCooldownUntil) {
      return false;
    }

    const controller = new AbortController();
    this.currentAbortController = controller;

    try {
      const response = await fetch('/api/tts/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: cleanText,
          voiceActorId: this.voiceActor,
          assistanceTone: this.assistanceTone,
        }),
        signal: controller.signal,
      });

      if (response.status === 429 || response.headers.get('X-TTS-Quota') === 'exhausted') {
        this.neuralTtsCooldownUntil = Date.now() + 3 * 60 * 1000;
        return false;
      }

      if (response.status === 204 || response.headers.get('X-TTS-Fallback') === 'browser') {
        this.neuralTtsCooldownUntil = Date.now() + 60 * 1000;
        return false;
      }

      if (!response.ok || !response.body) {
        return false;
      }

      const reader = response.body.getReader();
      let leftoverByte: number | null = null;
      const pendingFloatChunks: Float32Array[] = [];
      let totalSamples = 0;

      // Ultra-fast initial flush (20ms) so speech begins instantly, then smooth 50ms chunks
      let byteAccumulator: number[] = [];
      let isFirstFlush = true;

      let scheduledAny = false;
      const flushBytes = async (force = false) => {
        if (sessionId !== this.speechSessionId) return;
        const evenLen = byteAccumulator.length - (byteAccumulator.length % 2);
        if (evenLen === 0) return;
        const threshold = isFirstFlush ? 960 : 2400;
        if (!force && evenLen < threshold) return;
        isFirstFlush = false;

        const slice = byteAccumulator.slice(0, evenLen);
        byteAccumulator = byteAccumulator.slice(evenLen);

        const raw = new Uint8Array(slice);
        const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
        const sampleCount = evenLen / 2;
        const floatSamples = new Float32Array(sampleCount);

        for (let i = 0; i < sampleCount; i++) {
          floatSamples[i] = view.getInt16(i * 2, true) / 32768;
        }

        pendingFloatChunks.push(floatSamples);
        totalSamples += sampleCount;
        const ok = await this.schedulePcmSamples(floatSamples, sessionId);
        if (ok) scheduledAny = true;
      };

      while (true) {
        if (sessionId !== this.speechSessionId) {
          await reader.cancel().catch(() => {});
          return false;
        }

        const { done, value } = await reader.read();
        if (done) break;
        if (!value || value.length === 0) continue;

        if (leftoverByte !== null) {
          byteAccumulator.push(leftoverByte);
          leftoverByte = null;
        }

        for (let i = 0; i < value.length; i++) {
          byteAccumulator.push(value[i]);
        }

        if (byteAccumulator.length % 2 === 1) {
          leftoverByte = byteAccumulator.pop()!;
        }

        await flushBytes(false);
      }

      await flushBytes(true);

      if (totalSamples === 0 || !scheduledAny) {
        return false;
      }

      // Cache short/medium phrases (up to ~12 seconds) for instant repeat
      if (totalSamples < 24000 * 12) {
        const merged = new Float32Array(totalSamples);
        let offset = 0;
        for (const chunk of pendingFloatChunks) {
          merged.set(chunk, offset);
          offset += chunk.length;
        }
        if (this.pcmCache.size >= 14) {
          const oldestKey = this.pcmCache.keys().next().value;
          if (oldestKey) this.pcmCache.delete(oldestKey);
        }
        this.pcmCache.set(cacheKey, merged);
      }

      return true;
    } catch (err: any) {
      if (err?.name === 'AbortError') return true;
      return false;
    } finally {
      if (this.currentAbortController === controller) {
        this.currentAbortController = null;
      }
    }
  }

  private getBrowserVoicesReady(): Promise<SpeechSynthesisVoice[]> {
    return new Promise((resolve) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        resolve([]);
        return;
      }
      const existing = window.speechSynthesis.getVoices();
      if (existing.length > 0) {
        resolve(existing);
        return;
      }
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        resolve(window.speechSynthesis.getVoices());
      };
      const handler = () => {
        window.speechSynthesis.removeEventListener?.('voiceschanged', handler);
        done();
      };
      window.speechSynthesis.addEventListener?.('voiceschanged', handler);
      setTimeout(done, 220);
    });
  }

  private playHolographicSignalPulse() {
    this.unlockAudio();
    const ctx = this.audioCtx;
    const bus = this.ensureMasterBus();
    if (!ctx || !bus) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(164.81, now); // Deep E3 baritone harmonic chime
      osc.frequency.exponentialRampToValueAtTime(220.0, now + 0.14);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.11, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(now);
      osc.stop(now + 0.25);
    } catch {}
  }

  private async speakBrowserFallback(cleanText: string, sessionId: number): Promise<void> {
    if (sessionId !== this.speechSessionId || typeof window === 'undefined') {
      return;
    }

    // In background tabs/apps, mobile OS suspends speechSynthesis; use Web Audio pulse + OS notification
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
      this.playHolographicSignalPulse();
      sendRealPhoneNotification('J.A.R.V.I.S.', cleanText);
      if (backgroundSession.isActive()) {
        backgroundSession.updateMetadata(cleanText.slice(0, 80));
      }
      await new Promise((r) => setTimeout(r, 260));
      return;
    }

    if (!('speechSynthesis' in window)) {
      this.playHolographicSignalPulse();
      await new Promise((r) => setTimeout(r, 260));
      return;
    }

    const voices = await this.getBrowserVoicesReady();
    if (sessionId !== this.speechSessionId) return;

    const strictMaleVoice = selectStrictMaleSpanishVoice(
      voices,
      this.voiceActor,
      this.lockedBrowserVoiceUris[this.voiceActor]
    );

    // CRITICAL: Lock selected fallback voice URI for this actor so it never swaps voices mid-conversation
    if (strictMaleVoice) {
      this.lockedBrowserVoiceUris[this.voiceActor] = strictMaleVoice.voiceURI;
    }

    // If no confirmed male Spanish voice exists on this device, NEVER allow random/female speechSynthesis
    if (!strictMaleVoice) {
      this.playHolographicSignalPulse();
      await new Promise((r) => setTimeout(r, 260));
      return;
    }

    // Group sentences into natural ~240-char segments so browser speech flows smoothly without choppy breaks
    const rawSentences = cleanText
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const segments: string[] = [];
    let currentBuf = '';
    for (const sentence of rawSentences) {
      if (currentBuf && currentBuf.length + sentence.length > 240) {
        segments.push(currentBuf);
        currentBuf = sentence;
      } else {
        currentBuf = currentBuf ? `${currentBuf} ${sentence}` : sentence;
      }
    }
    if (currentBuf) segments.push(currentBuf);
    if (segments.length === 0) segments.push(cleanText);

    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
      await new Promise((r) => setTimeout(r, 20));
    }

    for (const segment of segments) {
      if (sessionId !== this.speechSessionId) break;
      await new Promise<void>((resolve) => {
        let finished = false;
        const done = () => {
          if (finished) return;
          finished = true;
          clearTimeout(safetyTimer);
          clearInterval(keepAliveTimer);
          if (this.abortBrowserSpeech === done) {
            this.abortBrowserSpeech = null;
          }
          resolve();
        };

        this.abortBrowserSpeech = done;

        const maxWaitMs = Math.min(20000, Math.max(4000, segment.length * 120));
        const safetyTimer = setTimeout(done, maxWaitMs);
        const keepAliveTimer = setInterval(() => {
          try {
            if (window.speechSynthesis.paused) {
              window.speechSynthesis.resume();
            }
          } catch {}
        }, 3500);

        const actorProfile = VOICE_ACTOR_PROFILES[this.voiceActor];
        const utterance = new SpeechSynthesisUtterance(segment);
        utterance.voice = strictMaleVoice;
        utterance.lang = strictMaleVoice.lang || actorProfile.lang;
        utterance.rate = this.speechRate;
        utterance.pitch =
          this.voicePreset === 'grok'
            ? Math.min(0.95, actorProfile.pitch + 0.04)
            : actorProfile.pitch;

        utterance.onend = done;
        utterance.onerror = done;
        window.speechSynthesis.speak(utterance);
      });
    }
  }

  private async drainQueue(sessionId: number) {
    if (this.isDrainingQueue && this.activeDrainSessionId === sessionId) return;
    this.isDrainingQueue = true;
    this.activeDrainSessionId = sessionId;
    let finalOnEnd: (() => void) | undefined;
    // Lock TTS engine within a single response batch so Jarvis never flips from Neural TTS to browser voice mid-sentence
    let sessionEngineMode: 'auto' | 'neural' | 'browser' = 'auto';

    try {
      while (this.sentenceQueue.length > 0 && sessionId === this.speechSessionId) {
        const item = this.sentenceQueue.shift()!;
        if (item.onEnd) finalOnEnd = item.onEnd;

        let streamedOk = false;
        if (sessionEngineMode !== 'browser') {
          streamedOk = await this.streamNeuralTTS(item.text, sessionId);
          // Retry once cleanly if we are already locked onto neural TTS and hit a transient hiccup
          if (!streamedOk && sessionEngineMode === 'neural' && sessionId === this.speechSessionId && Date.now() >= this.neuralTtsCooldownUntil) {
            streamedOk = await this.streamNeuralTTS(item.text, sessionId);
          }
          if (streamedOk) {
            sessionEngineMode = 'neural';
          }
        }

        if (!streamedOk && sessionId === this.speechSessionId) {
          sessionEngineMode = 'browser';
          await this.speakBrowserFallback(item.text, sessionId);
        }
      }

      if (sessionId === this.speechSessionId) {
        await this.waitForScheduledAudioToFinish(sessionId);
      }
    } finally {
      if (this.activeDrainSessionId === sessionId) {
        this.isDrainingQueue = false;
        if (sessionId === this.speechSessionId) {
          if (this.sentenceQueue.length > 0) {
            this.drainQueue(sessionId);
          } else {
            this.finishSpeakingSession(finalOnEnd);
          }
        } else if (this.sentenceQueue.length > 0) {
          this.drainQueue(this.speechSessionId);
        }
      }
    }
  }

  // Interrupt current speech and speak fresh text immediately with J.A.R.V.I.S. neural voice
  public speak(rawText: string, onEnd?: () => void) {
    const cleanText = sanitizeForSpeech(rawText);
    if (!cleanText) {
      onEnd?.();
      return;
    }

    this.stopSpeaking(false);
    const sessionId = ++this.speechSessionId;
    this.nextPlayTime = this.audioCtx ? this.audioCtx.currentTime : 0;

    this.pauseListeningForSpeech();

    this.sentenceQueue.push({ text: cleanText, onEnd });
    this.drainQueue(sessionId);
  }

  // Enqueue a streamed sentence so AI replies begin speaking fluently before full text completes
  public enqueueSpeak(rawText: string, onEnd?: () => void) {
    const cleanText = sanitizeForSpeech(rawText);
    if (!cleanText) return;

    if (!this.isSpeaking && !this.isDrainingQueue && this.sentenceQueue.length === 0) {
      const sessionId = ++this.speechSessionId;
      this.nextPlayTime = this.audioCtx ? this.audioCtx.currentTime : 0;
      this.pauseListeningForSpeech();
      this.sentenceQueue.push({ text: cleanText, onEnd });
      this.drainQueue(sessionId);
      return;
    }

    this.sentenceQueue.push({ text: cleanText, onEnd });
    if (!this.isDrainingQueue) {
      this.drainQueue(this.speechSessionId);
    }
  }

  public testJarvisVoice(customPhrase?: string) {
    this.unlockAudio();
    this.neuralTtsCooldownUntil = 0;
    const actorProfile = VOICE_ACTOR_PROFILES[this.voiceActor];
    const sample = customPhrase || actorProfile.samplePhrase(this.userSalutation);
    this.speak(sample);
  }

  public runVoiceSelfDiagnostics(): {
    audioCtxState: string;
    neuralTtsCooldownMs: number;
    speechSynthesisSupported: boolean;
    strictMaleSpanishVoiceCount: number;
    lockedVoiceName: string | null;
    recognitionSupported: boolean;
    isListening: boolean;
    shouldKeepListening: boolean;
    isSpeaking: boolean;
    pcmCacheEntries: number;
    detectedIssues: string[];
  } {
    const audioCtxState = this.audioCtx ? this.audioCtx.state : 'uninitialized';
    const neuralTtsCooldownMs = Math.max(0, this.neuralTtsCooldownUntil - Date.now());
    const speechSynthesisSupported =
      typeof window !== 'undefined' && 'speechSynthesis' in window;
    const voices = speechSynthesisSupported ? window.speechSynthesis.getVoices() : [];
    const strictVoice = selectStrictMaleSpanishVoice(
      voices,
      this.voiceActor,
      this.lockedBrowserVoiceUris[this.voiceActor]
    );
    const maleSpanishCount = voices.filter(
      (v) => (v.lang || '').toLowerCase().startsWith('es') && !isLikelyFemaleVoice(v)
    ).length;

    const detectedIssues: string[] = [];
    if (audioCtxState === 'suspended' || audioCtxState === 'closed') {
      detectedIssues.push(`AudioContext en estado ${audioCtxState}; requiere reactivación.`);
    }
    if (neuralTtsCooldownMs > 0) {
      detectedIssues.push(
        `Motor neural TTS en pausa temporal (${Math.ceil(neuralTtsCooldownMs / 1000)}s).`
      );
    }
    if (!this.recognition) {
      detectedIssues.push('API SpeechRecognition no disponible en este WebView (usando puente nativo/dictado).');
    }
    if (speechSynthesisSupported && voices.length > 0 && maleSpanishCount === 0) {
      detectedIssues.push('Sin voz masculina española local instalada; dependerá de TTS neural en la nube.');
    }

    return {
      audioCtxState,
      neuralTtsCooldownMs,
      speechSynthesisSupported,
      strictMaleSpanishVoiceCount: maleSpanishCount,
      lockedVoiceName: strictVoice?.name || null,
      recognitionSupported: Boolean(this.recognition),
      isListening: this.isListening,
      shouldKeepListening: this.shouldKeepListening,
      isSpeaking: this.isSpeaking,
      pcmCacheEntries: this.pcmCache.size,
      detectedIssues,
    };
  }

  public async selfHealSpeechEngine(speakReport = false): Promise<{
    repaired: boolean;
    actionsPerformed: string[];
    diagnostics: ReturnType<JarvisSpeechService['runVoiceSelfDiagnostics']>;
  }> {
    const actionsPerformed: string[] = [];

    if (this.neuralTtsCooldownUntil > 0) {
      this.neuralTtsCooldownUntil = 0;
      actionsPerformed.push('Enfriamiento neural TTS del cliente reiniciado.');
    }

    if (this.pcmCache.size > 0) {
      this.pcmCache.clear();
      actionsPerformed.push('Caché de audio PCM depurada.');
    }

    if (this.audioCtx?.state === 'closed') {
      this.audioCtx = null;
      this.masterBus = null;
      actionsPerformed.push('AudioContext cerrado reemplazado por nueva instancia limpia.');
    }

    const running = await this.ensureAudioRunning();
    actionsPerformed.push(
      running
        ? 'Bus maestro Web Audio desbloqueado y calibrado (barítono HUD).'
        : 'Bus Web Audio inicializado en espera de interacción.'
    );

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending || window.speechSynthesis.paused) {
          window.speechSynthesis.cancel();
          actionsPerformed.push('Cola bloqueada de síntesis local liberada.');
        }
      } catch {}
      this.lockedBrowserVoiceUris = {};
      const voices = await this.getBrowserVoicesReady();
      const chosen = selectStrictMaleSpanishVoice(voices, this.voiceActor);
      if (chosen) {
        this.lockedBrowserVoiceUris[this.voiceActor] = chosen.voiceURI;
        actionsPerformed.push(`Voz masculina en español bloqueada: ${chosen.name}.`);
      }
    }

    if (!this.recognition) {
      this.initRecognition();
      if (this.recognition) {
        actionsPerformed.push('Motor SpeechRecognition reinicializado.');
      }
    } else if (this.shouldKeepListening && !this.isListening && !this.isSpeaking) {
      this.safeStart();
      actionsPerformed.push('Escucha continua de micrófono reactivada.');
    }

    this.playSuitCommChirp();
    const diagnostics = this.runVoiceSelfDiagnostics();

    if (speakReport) {
      this.speak(
        `Auto-reparación de voz y enlace completada, ${this.userSalutation}. Todos mis módulos vocales están recalibrados.`
      );
    }

    return {
      repaired: true,
      actionsPerformed,
      diagnostics,
    };
  }

  public stopSpeaking(resumeMic = true) {
    this.speechSessionId++;
    this.sentenceQueue = [];

    if (this.abortBrowserSpeech) {
      try {
        this.abortBrowserSpeech();
      } catch {}
      this.abortBrowserSpeech = null;
    }

    if (this.currentAbortController) {
      try {
        this.currentAbortController.abort();
      } catch {}
      this.currentAbortController = null;
    }

    for (const src of this.activeSources) {
      try {
        src.stop();
        src.disconnect();
      } catch {}
    }
    this.activeSources.clear();
    this.nextPlayTime = 0;

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
    }

    this.setSpeakingState(false);
    if (resumeMic && this.shouldKeepListening) {
      setTimeout(() => {
        if (!this.isSpeaking) this.safeStart();
      }, 280);
    }
  }
}

export const jarvisSpeech = new JarvisSpeechService();
