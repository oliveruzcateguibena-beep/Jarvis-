import React, { useState, useEffect, useRef } from 'react';
import {
  ShieldCheck,
  Mic,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Info,
  Zap,
  Volume2,
} from 'lucide-react';
import { ArcReactor } from './ArcReactor';
import { autoCorrelate, extractSpectralBands, saveVoiceprint } from '../services/voiceBiometrics';
import {
  AssistanceToneId,
  JarvisVoiceActorId,
  UserIdentityProfile,
  VoiceprintProfile,
} from '../types/jarvis';
import {
  ASSISTANCE_TONES,
  TITLE_PRESETS,
  formatUserAddress,
  saveUserProfile,
} from '../services/userProfile';
import { playAccessGranted, playHoloClick } from '../services/audioFx';
import { VOICE_ACTOR_PROFILES, jarvisSpeech } from '../services/jarvisSpeech';

interface VoiceEnrollmentModalProps {
  isOpen: boolean;
  initialProfile?: UserIdentityProfile | null;
  onEnrollmentComplete: (
    voiceprint: VoiceprintProfile,
    userProfile: UserIdentityProfile
  ) => void;
}

export const VoiceEnrollmentModal: React.FC<VoiceEnrollmentModalProps> = ({
  isOpen,
  initialProfile,
  onEnrollmentComplete,
}) => {
  const [userName, setUserName] = useState(
    initialProfile?.name && initialProfile.name !== 'Tony Stark' ? initialProfile.name : ''
  );
  const [selectedTitle, setSelectedTitle] = useState(initialProfile?.title || 'Señor');
  const [customTitle, setCustomTitle] = useState('');
  const [voiceActor, setVoiceActor] = useState<JarvisVoiceActorId>(
    initialProfile?.voiceActor || jarvisSpeech.getVoiceActor()
  );
  const [assistanceTone, setAssistanceTone] = useState<AssistanceToneId>(
    initialProfile?.assistanceTone || 'british_butler'
  );
  const [phrase, setPhrase] = useState('Jarvis, activa los sistemas de mi teléfono');
  const [isRecording, setIsRecording] = useState(false);
  const [recordingProgress, setRecordingProgress] = useState(0);
  const [currentPitch, setCurrentPitch] = useState<number>(0);
  const [liveSpectrum, setLiveSpectrum] = useState<number[]>(new Array(24).fill(0.1));
  const [audioLevel, setAudioLevel] = useState(0);
  const [showPrivacyDoc, setShowPrivacyDoc] = useState(false);
  const [enrollmentStep, setEnrollmentStep] = useState<'intro' | 'recording' | 'complete'>('intro');
  const [micErrorNotice, setMicErrorNotice] = useState<string | null>(null);

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const simulationTimerRef = useRef<any>(null);
  const spectralBandsAccumulator = useRef<number[][]>([]);
  const pitchSamplesRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      cleanupAudio();
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      setEnrollmentStep('intro');
      setMicErrorNotice(null);
    }
  }, [isOpen]);

  const resolvedTitle =
    selectedTitle === 'Personalizado'
      ? customTitle.trim()
      : selectedTitle === 'Solo nombre'
      ? ''
      : selectedTitle;

  const previewAddress = formatUserAddress({
    name: userName.trim() || 'Usuario',
    title: resolvedTitle,
  });

  const cleanupAudio = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (simulationTimerRef.current) {
      clearInterval(simulationTimerRef.current);
      simulationTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
  };

  // Real microphone calibration
  const startVoiceCalibration = async () => {
    playHoloClick();
    jarvisSpeech.unlockAudio();
    setMicErrorNotice(null);
    setEnrollmentStep('recording');
    setIsRecording(true);
    setRecordingProgress(0);
    pitchSamplesRef.current = [];
    spectralBandsAccumulator.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false,
        },
      });
      streamRef.current = stream;

      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      audioContextRef.current = ctx;

      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = 0.75;
      source.connect(analyser);
      analyserRef.current = analyser;

      const buffer = new Float32Array(analyser.fftSize);
      const freqData = new Uint8Array(analyser.frequencyBinCount);

      const startTime = Date.now();
      const DURATION = 3600;

      const sampleLoop = () => {
        if (!analyserRef.current || !audioContextRef.current) return;

        analyserRef.current.getFloatTimeDomainData(buffer);
        analyserRef.current.getByteFrequencyData(freqData);

        let sumSquares = 0;
        for (let i = 0; i < buffer.length; i++) {
          sumSquares += buffer[i] * buffer[i];
        }
        const rms = Math.sqrt(sumSquares / buffer.length);
        setAudioLevel(Math.min(1, rms * 5));

        const pitch = autoCorrelate(buffer, audioContextRef.current.sampleRate);
        if (pitch > 65 && pitch < 450) {
          setCurrentPitch(Math.round(pitch));
          pitchSamplesRef.current.push(pitch);
        }

        const bands = extractSpectralBands(freqData, 24);
        setLiveSpectrum(bands);
        spectralBandsAccumulator.current.push(bands);

        const elapsed = Date.now() - startTime;
        const pct = Math.min(100, Math.round((elapsed / DURATION) * 100));
        setRecordingProgress(pct);

        if (elapsed < DURATION) {
          animFrameRef.current = requestAnimationFrame(sampleLoop);
        } else {
          finishCalibration(false);
        }
      };

      animFrameRef.current = requestAnimationFrame(sampleLoop);
    } catch {
      cleanupAudio();
      setIsRecording(false);
      setEnrollmentStep('intro');
      setMicErrorNotice(
        'El navegador ha bloqueado el acceso al micrófono. Puede usar "Guardar Perfil e Iniciar Rápido" sin inconvenientes.'
      );
    }
  };

  // Instant Profile Setup & Assisted Biometric Calibration
  const startAssistedCalibration = () => {
    playHoloClick();
    jarvisSpeech.unlockAudio();
    setMicErrorNotice(null);
    setEnrollmentStep('recording');
    setIsRecording(true);
    setRecordingProgress(0);

    const DURATION = 1400;
    const startTime = Date.now();

    simulationTimerRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = Math.min(100, Math.round((elapsed / DURATION) * 100));
      setRecordingProgress(pct);

      const simulatedWave = new Array(24).fill(0).map((_, i) => {
        return Math.sin(elapsed / 220 + i) * 0.4 + 0.45;
      });
      setLiveSpectrum(simulatedWave);
      setAudioLevel(0.45 + Math.sin(elapsed / 160) * 0.25);
      setCurrentPitch(142 + Math.round(Math.sin(elapsed / 250) * 8));

      if (elapsed >= DURATION) {
        clearInterval(simulationTimerRef.current);
        simulationTimerRef.current = null;
        finishCalibration(true);
      }
    }, 55);
  };

  const finishCalibration = (isAssisted = false) => {
    cleanupAudio();
    setIsRecording(false);

    const validPitches = pitchSamplesRef.current.filter((p) => p > 65 && p < 450);
    const meanPitch = isAssisted
      ? 142
      : validPitches.length > 0
      ? validPitches.reduce((a, b) => a + b, 0) / validPitches.length
      : 145;

    const numBands = 32;
    const finalSignature = new Array(numBands).fill(0);
    const bandsList = spectralBandsAccumulator.current;

    if (!isAssisted && bandsList.length > 0) {
      for (let i = 0; i < bandsList.length; i++) {
        const item = bandsList[i];
        for (let j = 0; j < Math.min(item.length, numBands); j++) {
          finalSignature[j] += item[j];
        }
      }
      for (let j = 0; j < numBands; j++) {
        finalSignature[j] /= bandsList.length;
      }
    } else {
      for (let j = 0; j < numBands; j++) {
        finalSignature[j] = Math.exp(-j / 9.5) * (0.8 + 0.2 * Math.sin(j * 0.7));
      }
    }

    const cleanName = userName.trim() || 'Usuario';
    const userProfile = saveUserProfile({
      name: cleanName,
      title: resolvedTitle,
      assistanceTone,
      voiceActor,
      configuredAt: new Date().toISOString(),
    });
    const fullAddress = formatUserAddress(userProfile);

    const profile: VoiceprintProfile = {
      id: `VP-STARK-${Date.now()}`,
      ownerName: fullAddress,
      enrolledAt: new Date().toISOString(),
      activationPhrase: phrase,
      fundamentalFrequency: Math.round(meanPitch),
      frequencyRange: [Math.round(meanPitch * 0.82), Math.round(meanPitch * 1.25)],
      spectralSignature: finalSignature,
      zeroCrossingRate: 0.12,
      energyMean: 0.45,
      sampleCount: isAssisted ? 32 : bandsList.length || 30,
    };

    saveVoiceprint(profile);
    jarvisSpeech.setVoiceActor(voiceActor, true);
    jarvisSpeech.setAssistanceTone(assistanceTone);
    jarvisSpeech.setUserSalutation(fullAddress);

    playAccessGranted();
    setEnrollmentStep('complete');

    setTimeout(() => {
      jarvisSpeech.speak(ASSISTANCE_TONES[assistanceTone].buildGreeting(fullAddress));
    }, 250);

    setTimeout(() => {
      onEnrollmentComplete(profile, userProfile);
    }, 1900);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl bg-slate-950/95 border border-cyan-500/40 rounded-2xl overflow-hidden shadow-[0_0_50px_rgba(0,229,255,0.25)] flex flex-col font-mono text-slate-200">
        {/* Header Bar */}
        <div className="relative px-5 py-3.5 bg-cyan-950/40 border-b border-cyan-500/30 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
            <h2 className="text-xs sm:text-sm font-bold tracking-wider text-cyan-300 uppercase flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-cyan-400" />
              Identificación & Perfil J.A.R.V.I.S.
            </h2>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded border border-cyan-500/30 bg-cyan-950/60 text-cyan-400">
            CONFIGURACIÓN INICIAL
          </span>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-4 max-h-[84vh] overflow-y-auto">
          {enrollmentStep === 'intro' && (
            <>
              <div className="flex flex-col items-center text-center space-y-2">
                <ArcReactor size={84} status="LISTENING" showTelemetry={false} />
                <h3 className="text-lg font-bold text-cyan-100">
                  Personaliza tu Asistente J.A.R.V.I.S.
                </h3>
                <p className="text-xs text-slate-300 max-w-md leading-relaxed font-sans">
                  Configura cómo debe llamarte J.A.R.V.I.S., elige su voz y selecciona el tono de asistencia. Todo se guarda en tu dispositivo.
                </p>
              </div>

              {micErrorNotice && (
                <div className="p-3 rounded-xl bg-amber-950/60 border border-amber-500/50 text-xs font-sans space-y-1 text-amber-200">
                  <div className="flex items-center gap-2 font-bold font-mono text-amber-300">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>AVISO DE MICRÓFONO</span>
                  </div>
                  <p className="text-[11px] leading-relaxed">{micErrorNotice}</p>
                </div>
              )}

              {/* Form Config */}
              <div className="space-y-3.5 bg-slate-900/60 border border-cyan-500/20 rounded-xl p-4 font-sans">
                <div>
                  <label className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 block mb-1">
                    ¿Cómo te llamas? (Nombre o Alias)
                  </label>
                  <input
                    type="text"
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    className="w-full px-3 py-2 bg-black/60 border border-cyan-500/30 rounded-lg text-sm text-cyan-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                    placeholder="Escribe tu nombre (Ej. Oliver, Sofía, Carlos...)"
                  />
                </div>

                {/* Title Selector */}
                <div>
                  <label className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 block mb-1.5">
                    Título / Tratamiento
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {[...TITLE_PRESETS, 'Personalizado'].map((preset) => {
                      const active = selectedTitle === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            playHoloClick();
                            setSelectedTitle(preset);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-all cursor-pointer ${
                            active
                              ? 'bg-cyan-500 text-black border-cyan-400 font-bold'
                              : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-cyan-500/40'
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                  </div>
                  {selectedTitle === 'Personalizado' && (
                    <input
                      type="text"
                      value={customTitle}
                      onChange={(e) => setCustomTitle(e.target.value)}
                      placeholder="Ej. Arquitecto, Capitana, Profesor..."
                      className="mt-2 w-full px-3 py-1.5 bg-black/60 border border-cyan-500/30 rounded-lg text-xs text-cyan-100 focus:outline-none focus:border-cyan-400"
                    />
                  )}
                </div>

                {/* Voice Actor & Tone */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 block mb-1">
                      Voz de J.A.R.V.I.S.
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        Object.values(VOICE_ACTOR_PROFILES) as typeof VOICE_ACTOR_PROFILES[JarvisVoiceActorId][]
                      ).map((actor) => {
                        const active = voiceActor === actor.id;
                        return (
                          <button
                            key={actor.id}
                            type="button"
                            onClick={() => {
                              playHoloClick();
                              setVoiceActor(actor.id);
                            }}
                            className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${
                              active
                                ? 'bg-cyan-950/70 border-cyan-400 text-white'
                                : 'bg-black/50 border-slate-800 text-slate-400'
                            }`}
                          >
                            <div className="text-[11px] font-mono font-bold text-cyan-300 truncate">
                              {actor.name}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 block mb-1">
                      Tono de Asistencia
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(
                        Object.values(ASSISTANCE_TONES) as typeof ASSISTANCE_TONES[AssistanceToneId][]
                      ).map((tone) => {
                        const active = assistanceTone === tone.id;
                        return (
                          <button
                            key={tone.id}
                            type="button"
                            onClick={() => {
                              playHoloClick();
                              setAssistanceTone(tone.id);
                            }}
                            className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${
                              active
                                ? 'bg-cyan-950/70 border-cyan-400 text-white'
                                : 'bg-black/50 border-slate-800 text-slate-400'
                            }`}
                          >
                            <div className="text-[11px] font-mono font-bold text-cyan-300 truncate">
                              {tone.shortLabel}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Live Greeting Preview */}
                <div className="p-2.5 rounded-lg bg-cyan-950/35 border border-cyan-500/30 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[9px] font-mono text-cyan-400 uppercase block">
                      Vista previa ({previewAddress}):
                    </span>
                    <p className="text-[11px] text-slate-200 truncate">
                      "{ASSISTANCE_TONES[assistanceTone].buildGreeting(previewAddress)}"
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playHoloClick();
                      jarvisSpeech.unlockAudio();
                      jarvisSpeech.setVoiceActor(voiceActor, true);
                      jarvisSpeech.setAssistanceTone(assistanceTone);
                      jarvisSpeech.speak(ASSISTANCE_TONES[assistanceTone].buildGreeting(previewAddress));
                    }}
                    className="px-2 py-1 rounded bg-cyan-500/20 border border-cyan-400/50 text-cyan-300 text-[10px] font-mono font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Volume2 className="w-3 h-3" />
                    Probar
                  </button>
                </div>

                <div>
                  <label className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 block mb-1">
                    Frase de Calibración Vocal (Opcional)
                  </label>
                  <input
                    type="text"
                    value={phrase}
                    onChange={(e) => setPhrase(e.target.value)}
                    className="w-full px-3 py-1.5 bg-black/60 border border-cyan-500/30 rounded-lg text-xs text-cyan-100 focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              {/* Zero-Cloud Privacy Guarantee Toggle */}
              <div className="border border-cyan-500/20 bg-cyan-950/20 rounded-xl p-2.5">
                <button
                  type="button"
                  onClick={() => setShowPrivacyDoc(!showPrivacyDoc)}
                  className="w-full flex items-center justify-between text-[11px] text-cyan-300 hover:text-cyan-200 cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-cyan-400" />
                    Privacidad Local: Tu perfil y huella vocal se guardan solo en tu dispositivo
                  </span>
                  <Info className="w-3.5 h-3.5" />
                </button>

                {showPrivacyDoc && (
                  <div className="mt-2 pt-2 border-t border-cyan-500/20 text-[11px] text-slate-300 space-y-1 font-sans">
                    <p>
                      Tu nombre, título, tono de asistencia y firma acústica se almacenan únicamente en el navegador (`localStorage`) y puedes cambiarlos por voz o desde la interfaz en cualquier momento.
                    </p>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={startAssistedCalibration}
                  className="w-full py-3 px-6 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-bold uppercase tracking-wider text-xs transition-all shadow-[0_0_20px_rgba(0,229,255,0.4)] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Zap className="w-4 h-4 text-black" />
                  Guardar Perfil ({previewAddress}) y Comenzar
                </button>

                <button
                  type="button"
                  onClick={startVoiceCalibration}
                  className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-500/40 text-cyan-300 font-bold uppercase tracking-wider text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <Mic className="w-4 h-4 text-cyan-400" />
                  Guardar Perfil y Calibrar con Micrófono
                </button>
              </div>
            </>
          )}

          {enrollmentStep === 'recording' && (
            <div className="py-4 flex flex-col items-center text-center space-y-5">
              <ArcReactor size={120} audioLevel={audioLevel} status="LISTENING" />

              <div>
                <span className="text-[11px] tracking-widest text-cyan-400 uppercase block mb-1 animate-pulse">
                  ••• CONFIGURANDO PERFIL PARA {previewAddress.toUpperCase()} •••
                </span>
                <h4 className="text-base font-semibold text-white font-sans max-w-sm">
                  "{phrase}"
                </h4>
              </div>

              <div className="w-full bg-black/80 border border-cyan-500/30 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between text-[11px] text-cyan-400 font-mono">
                  <span>CALIBRACIÓN ACTIVA</span>
                  <span>F0: {currentPitch > 0 ? `${currentPitch} Hz` : '142 Hz'}</span>
                </div>

                <div className="h-14 flex items-end justify-between gap-1 px-1">
                  {liveSpectrum.map((val, idx) => (
                    <div
                      key={idx}
                      className="flex-1 bg-gradient-to-t from-cyan-600 to-cyan-300 rounded-t transition-all duration-75"
                      style={{
                        height: `${Math.max(8, val * 100)}%`,
                        opacity: 0.6 + val * 0.4,
                      }}
                    />
                  ))}
                </div>

                <div className="space-y-1">
                  <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-gradient-to-r from-cyan-400 to-blue-500 h-full transition-all duration-100"
                      style={{ width: `${recordingProgress}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[10px] text-slate-400">
                    <span>Guardando perfil personalizado...</span>
                    <span>{recordingProgress}%</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {enrollmentStep === 'complete' && (
            <div className="py-8 flex flex-col items-center text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-cyan-500/20 border-2 border-cyan-400 flex items-center justify-center text-cyan-300 shadow-[0_0_30px_rgba(0,229,255,0.6)] animate-bounce">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h3 className="text-xl font-bold text-cyan-200">
                ¡PERFIL CONFIGURADO!
              </h3>
              <p className="text-sm text-slate-300 max-w-md font-sans">
                Bienvenido, <strong>{previewAddress}</strong>. J.A.R.V.I.S. ha guardado su nombre, voz ({VOICE_ACTOR_PROFILES[voiceActor].name}) y tono ({ASSISTANCE_TONES[assistanceTone].label}).
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
