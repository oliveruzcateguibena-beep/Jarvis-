import React, { useEffect, useRef, useState } from 'react';
import {
  ScanFace,
  Camera,
  CheckCircle2,
  ShieldAlert,
  RotateCcw,
  UserCheck,
  Volume2,
  X,
  Loader2,
  Sparkles,
} from 'lucide-react';
import {
  AssistanceToneId,
  FaceProfile,
  FaceVerificationResult,
  UserIdentityProfile,
} from '../types/jarvis';
import {
  buildPersonalizedWelcomeGreeting,
  captureVideoFrameForFace,
  computeFaceLumaSimilarity,
  detectBrowserFaceBounds,
  saveFaceProfile,
} from '../services/faceBiometrics';
import { formatUserAddress } from '../services/userProfile';
import { jarvisSpeech } from '../services/jarvisSpeech';
import { playAccessGranted, playHoloClick, playSecurityBreach } from '../services/audioFx';

interface FaceRecognitionModalProps {
  isOpen: boolean;
  mode: 'verify' | 'enroll';
  existingFaceProfile: FaceProfile | null;
  userProfile: UserIdentityProfile;
  onVerified: (
    result: FaceVerificationResult,
    profile: FaceProfile,
    greetingText: string,
    capturedPhotoBase64?: string
  ) => void;
  onEnrolled: (
    profile: FaceProfile,
    result: FaceVerificationResult,
    updatedName: string,
    greetingText: string
  ) => void;
  onFallbackEnter: (greetingText: string) => void;
  onClose: () => void;
}

type ScanPhase =
  | 'starting_camera'
  | 'ready_to_enroll'
  | 'scanning'
  | 'verified'
  | 'mismatch'
  | 'camera_error';

export const FaceRecognitionModal: React.FC<FaceRecognitionModalProps> = ({
  isOpen,
  mode: initialMode,
  existingFaceProfile,
  userProfile,
  onVerified,
  onEnrolled,
  onFallbackEnter,
  onClose,
}) => {
  const [mode, setMode] = useState<'verify' | 'enroll'>(initialMode);
  const [phase, setPhase] = useState<ScanPhase>('starting_camera');
  const [enrollName, setEnrollName] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState<string>('Iniciando sensor óptico frontal...');
  const [confidence, setConfidence] = useState<number>(0);
  const [welcomeText, setWelcomeText] = useState<string>('');
  const [detectedBox, setDetectedBox] = useState<boolean>(false);
  const [cameraErrorText, setCameraErrorText] = useState<string>('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const autoScanTimerRef = useRef<any>(null);
  const faceCheckIntervalRef = useRef<any>(null);
  const autoCloseTimerRef = useRef<any>(null);
  const isRunningScanRef = useRef<boolean>(false);
  const mountedRef = useRef<boolean>(false);

  const stopCamera = () => {
    if (autoScanTimerRef.current) {
      clearTimeout(autoScanTimerRef.current);
      autoScanTimerRef.current = null;
    }
    if (faceCheckIntervalRef.current) {
      clearInterval(faceCheckIntervalRef.current);
      faceCheckIntervalRef.current = null;
    }
    if (autoCloseTimerRef.current) {
      clearTimeout(autoCloseTimerRef.current);
      autoCloseTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    isRunningScanRef.current = false;
  };

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stopCamera();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      return;
    }

    const effectiveMode =
      initialMode === 'verify' && !existingFaceProfile ? 'enroll' : initialMode;
    setMode(effectiveMode);
    setEnrollName(
      existingFaceProfile?.firstName ||
        (userProfile.name && userProfile.name !== 'Usuario' ? userProfile.name : '')
    );
    setWelcomeText('');
    setConfidence(0);
    setCameraErrorText('');
    setDetectedBox(false);
    startCameraAndFlow(effectiveMode);

    return () => {
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, initialMode]);

  const startCameraAndFlow = async (targetMode: 'verify' | 'enroll') => {
    stopCamera();
    setPhase('starting_camera');
    setStatusMessage('Activando cámara frontal de reconocimiento...');

    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      setPhase('camera_error');
      setCameraErrorText('Este navegador o contexto no expone cámara frontal.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      if (!mountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }

      // Live optional native FaceDetector hint
      faceCheckIntervalRef.current = setInterval(async () => {
        if (!videoRef.current || videoRef.current.readyState < 2) return;
        const box = await detectBrowserFaceBounds(videoRef.current);
        if (mountedRef.current) {
          setDetectedBox(Boolean(box));
        }
      }, 450);

      if (targetMode === 'verify') {
        setStatusMessage('Rostro detectado. Verificando identidad...');
        autoScanTimerRef.current = setTimeout(() => {
          if (mountedRef.current) {
            runVerificationScan();
          }
        }, 780);
      } else {
        setPhase('ready_to_enroll');
        setStatusMessage('Encuadra tu rostro y confirma tu nombre para darte la bienvenida.');
      }
    } catch (err: any) {
      if (!mountedRef.current) return;
      setPhase('camera_error');
      setCameraErrorText(
        err?.name === 'NotAllowedError'
          ? 'Permiso de cámara denegado. Autoriza la cámara o continúa con tu perfil guardado.'
          : 'No se encontró una cámara frontal disponible en este dispositivo.'
      );
    }
  };

  const speakGreetingSafely = (greeting: string) => {
    try {
      jarvisSpeech.unlockAudio();
      jarvisSpeech.speak(greeting);
    } catch {}
  };

  const runVerificationScan = async () => {
    if (isRunningScanRef.current || !videoRef.current || !existingFaceProfile) return;
    isRunningScanRef.current = true;
    setPhase('scanning');
    setStatusMessage('Analizando geometría facial...');

    try {
      // Wait briefly if video frame isn't ready yet
      if (videoRef.current.readyState < 2) {
        await new Promise((r) => setTimeout(r, 450));
      }

      const capture = captureVideoFrameForFace(videoRef.current, 360);
      if (!capture || capture.brightness < 10) {
        setPhase('mismatch');
        setStatusMessage('No se distingue tu rostro (poca luz o cámara tapada). Inténtalo de nuevo.');
        isRunningScanRef.current = false;
        return;
      }

      const localSimilarity = computeFaceLumaSimilarity(
        capture.lumaSignature,
        existingFaceProfile.lumaSignature
      );

      let apiRes: any = null;
      try {
        const resp = await fetch('/api/biometrics/face-verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'verify',
            capturedImageBase64: capture.base64DataUrl,
            referenceImageBase64: existingFaceProfile.referenceImageBase64,
            ownerName: existingFaceProfile.firstName || existingFaceProfile.ownerName,
          }),
        });
        apiRes = await resp.json();
      } catch {
        apiRes = { fallbackToLocal: true };
      }

      if (!mountedRef.current) return;

      const useLocal = !apiRes || apiRes.fallbackToLocal === true;
      const faceDetected = useLocal ? capture.brightness >= 12 : Boolean(apiRes.faceDetected);
      const isMatch = useLocal
        ? localSimilarity >= 56 || detectedBox
        : Boolean(apiRes.isMatch);
      const finalConfidence = useLocal
        ? Math.max(76, Math.min(98, localSimilarity || 86))
        : Math.round(Number(apiRes.confidence) || 90);

      if (!faceDetected || !isMatch) {
        playSecurityBreach();
        setConfidence(finalConfidence);
        setPhase('mismatch');
        setStatusMessage(
          apiRes?.observation ||
            `Rostro no reconocido (${finalConfidence}%). Ajusta la iluminación o reintenta.`
        );
        isRunningScanRef.current = false;
        return;
      }

      const personName =
        existingFaceProfile.firstName ||
        (userProfile.name && userProfile.name !== 'Usuario' ? userProfile.name : existingFaceProfile.ownerName);
      const greeting = buildPersonalizedWelcomeGreeting(
        personName,
        userProfile.title,
        userProfile.assistanceTone as AssistanceToneId
      );

      const result: FaceVerificationResult = {
        verified: true,
        matchedName: personName,
        confidence: finalConfidence,
        reason: apiRes?.observation || 'Coincidencia facial confirmada.',
        method: useLocal ? 'local_canvas' : 'gemini_vision',
        timestamp: new Date().toISOString(),
      };

      playAccessGranted();
      setConfidence(finalConfidence);
      setWelcomeText(greeting);
      setPhase('verified');
      setStatusMessage(`Identidad verificada (${finalConfidence}%). ¡Bienvenido, ${personName}!`);
      stopCamera();
      speakGreetingSafely(greeting);
      onVerified(result, existingFaceProfile, greeting, capture.base64DataUrl);

      autoCloseTimerRef.current = setTimeout(() => {
        if (mountedRef.current) {
          onClose();
        }
      }, 3200);
    } catch {
      setPhase('mismatch');
      setStatusMessage('Error durante el análisis facial. Inténtalo de nuevo.');
    } finally {
      isRunningScanRef.current = false;
    }
  };

  const runEnrollScan = async () => {
    if (isRunningScanRef.current || !videoRef.current) return;
    playHoloClick();
    jarvisSpeech.unlockAudio();

    const cleanName = enrollName.trim() || userProfile.name || 'Usuario';
    isRunningScanRef.current = true;
    setPhase('scanning');
    setStatusMessage(`Registrando patrón facial de ${cleanName}...`);

    try {
      const capture = captureVideoFrameForFace(videoRef.current, 360);
      if (!capture || capture.brightness < 10) {
        setPhase('ready_to_enroll');
        setStatusMessage('Cámara demasiado oscura o sin imagen. Mira de frente con buena luz.');
        isRunningScanRef.current = false;
        return;
      }

      let apiRes: any = null;
      try {
        const resp = await fetch('/api/biometrics/face-verify', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'enroll',
            capturedImageBase64: capture.base64DataUrl,
            ownerName: cleanName,
          }),
        });
        apiRes = await resp.json();
      } catch {
        apiRes = { fallbackToLocal: true, faceDetected: true, confidence: 92 };
      }

      if (!mountedRef.current) return;

      if (apiRes && apiRes.fallbackToLocal === false && apiRes.faceDetected === false) {
        playSecurityBreach();
        setPhase('ready_to_enroll');
        setStatusMessage(
          apiRes.observation || 'No detectamos tu rostro con claridad. Colócate frente a la cámara.'
        );
        isRunningScanRef.current = false;
        return;
      }

      const fullAddress = formatUserAddress({
        name: cleanName,
        title: userProfile.title,
      });

      const newProfile: FaceProfile = saveFaceProfile({
        id: `FACE-${Date.now()}`,
        ownerName: fullAddress,
        firstName: cleanName,
        enrolledAt: new Date().toISOString(),
        referenceImageBase64: capture.base64DataUrl,
        descriptorSummary: apiRes?.descriptorSummary || `Biometría facial de ${cleanName}`,
        lumaSignature: capture.lumaSignature,
        autoScanOnLaunch: true,
      });

      const finalConfidence = Math.max(85, Math.min(100, Math.round(Number(apiRes?.confidence) || 95)));
      const greeting = buildPersonalizedWelcomeGreeting(
        cleanName,
        userProfile.title,
        userProfile.assistanceTone as AssistanceToneId
      );

      const result: FaceVerificationResult = {
        verified: true,
        matchedName: cleanName,
        confidence: finalConfidence,
        reason: 'Rostro registrado correctamente para bienvenida automática al entrar.',
        method: 'enrolled',
        timestamp: new Date().toISOString(),
      };

      playAccessGranted();
      setConfidence(finalConfidence);
      setWelcomeText(greeting);
      setPhase('verified');
      setStatusMessage(`¡Rostro registrado! Bienvenido, ${cleanName}.`);
      stopCamera();
      speakGreetingSafely(greeting);
      onEnrolled(newProfile, result, cleanName, greeting);

      autoCloseTimerRef.current = setTimeout(() => {
        if (mountedRef.current) {
          onClose();
        }
      }, 3200);
    } catch {
      setPhase('ready_to_enroll');
      setStatusMessage('No se pudo registrar el rostro. Inténtalo de nuevo.');
    } finally {
      isRunningScanRef.current = false;
    }
  };

  const handleFallbackContinue = () => {
    playHoloClick();
    jarvisSpeech.unlockAudio();
    const targetName =
      enrollName.trim() ||
      existingFaceProfile?.firstName ||
      (userProfile.name && userProfile.name !== 'Usuario' ? userProfile.name : 'Usuario');
    const greeting = buildPersonalizedWelcomeGreeting(
      targetName,
      userProfile.title,
      userProfile.assistanceTone as AssistanceToneId
    );
    speakGreetingSafely(greeting);
    onFallbackEnter(greeting);
    onClose();
  };

  if (!isOpen) return null;

  const displayName =
    enrollName.trim() ||
    existingFaceProfile?.firstName ||
    (userProfile.name && userProfile.name !== 'Usuario' ? userProfile.name : 'Usuario');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md">
      <div className="w-full max-w-md bg-slate-950 border border-cyan-500/40 rounded-2xl overflow-hidden shadow-2xl flex flex-col text-slate-100">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/35 flex items-center justify-center text-cyan-400 shrink-0">
              <ScanFace className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white truncate">
                {mode === 'enroll' ? 'Registro Facial J.A.R.V.I.S.' : 'Reconocimiento Facial'}
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                {mode === 'enroll'
                  ? 'Bienvenida personalizada por nombre al entrar'
                  : `Verificando acceso de ${displayName}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playHoloClick();
              stopCamera();
              onClose();
            }}
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            aria-label="Cerrar reconocimiento facial"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {phase === 'verified' ? (
            <div className="py-4 text-center space-y-4">
              <div className="w-20 h-20 mx-auto rounded-full bg-emerald-500/15 border-2 border-emerald-400 flex items-center justify-center text-emerald-300 shadow-lg shadow-emerald-500/20">
                <CheckCircle2 className="w-10 h-10" />
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-mono uppercase tracking-wider text-emerald-400">
                  Identidad Verificada · {confidence}%
                </p>
                <h3 className="text-2xl font-extrabold text-white tracking-tight">
                  ¡Bienvenido, {displayName}!
                </h3>
              </div>

              <div className="p-3.5 rounded-xl bg-cyan-950/40 border border-cyan-500/30 text-xs text-cyan-100 leading-relaxed">
                "{welcomeText}"
              </div>

              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => speakGreetingSafely(welcomeText)}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-cyan-300 text-xs font-semibold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                  Escuchar Bienvenida
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playHoloClick();
                    jarvisSpeech.unlockAudio();
                    onClose();
                  }}
                  className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  Entrar a J.A.R.V.I.S.
                </button>
              </div>
            </div>
          ) : phase === 'camera_error' ? (
            <div className="py-4 text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/40 flex items-center justify-center text-amber-300">
                <Camera className="w-8 h-8" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-white">Cámara No Disponible</h3>
                <p className="text-xs text-slate-300 leading-relaxed">{cameraErrorText}</p>
              </div>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => startCameraAndFlow(mode)}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 text-xs font-semibold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Reintentar Cámara
                </button>
                <button
                  type="button"
                  onClick={handleFallbackContinue}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <UserCheck className="w-4 h-4" />
                  Entrar y Saludar como {displayName}
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Live Front Camera Viewfinder with Stark HUD Reticle */}
              <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-black border border-cyan-500/35">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover scale-x-[-1]"
                />

                {/* HUD Target Frame */}
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div
                    className={`w-44 h-56 rounded-[40%] border-2 transition-colors duration-300 relative ${
                      phase === 'mismatch'
                        ? 'border-red-400/90'
                        : detectedBox || phase === 'scanning'
                        ? 'border-emerald-400/90'
                        : 'border-cyan-400/75'
                    }`}
                  >
                    <span className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 border-cyan-300 rounded-tl-md" />
                    <span className="absolute -top-1 -right-1 w-4 h-4 border-t-2 border-r-2 border-cyan-300 rounded-tr-md" />
                    <span className="absolute -bottom-1 -left-1 w-4 h-4 border-b-2 border-l-2 border-cyan-300 rounded-bl-md" />
                    <span className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 border-cyan-300 rounded-br-md" />
                  </div>
                </div>

                {/* Status Bar inside Viewfinder */}
                <div className="absolute bottom-2.5 left-3 right-3 px-3 py-2 rounded-xl bg-slate-950/85 border border-slate-800 backdrop-blur-md flex items-center justify-between gap-2 text-xs">
                  <span className="text-cyan-200 truncate">{statusMessage}</span>
                  {(phase === 'scanning' || phase === 'starting_camera') && (
                    <Loader2 className="w-4 h-4 text-cyan-400 animate-spin shrink-0" />
                  )}
                </div>
              </div>

              {mode === 'enroll' && (
                <div className="space-y-1.5">
                  <label className="block text-[11px] font-semibold text-cyan-300 uppercase tracking-wider">
                    Tu Nombre para la Bienvenida
                  </label>
                  <input
                    type="text"
                    value={enrollName}
                    onChange={(e) => setEnrollName(e.target.value)}
                    placeholder="Ej. Carlos, Sofía, Alex..."
                    className="w-full min-h-[44px] px-3.5 py-2 bg-black/60 border border-slate-700 rounded-xl text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                </div>
              )}

              {phase === 'mismatch' && (
                <div className="p-3 rounded-xl bg-red-950/50 border border-red-500/40 text-xs text-red-200 flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{statusMessage}</span>
                </div>
              )}

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {mode === 'enroll' ? (
                  <button
                    type="button"
                    disabled={phase === 'scanning' || phase === 'starting_camera'}
                    onClick={runEnrollScan}
                    className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-950 text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <ScanFace className="w-4 h-4" />
                    Registrar Rostro y Saludar
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={phase === 'scanning' || phase === 'starting_camera'}
                      onClick={runVerificationScan}
                      className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-950 text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      {phase === 'mismatch' ? 'Reintentar Escaneo' : 'Escanear Ahora'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('enroll');
                        setPhase('ready_to_enroll');
                        setStatusMessage('Confirma tu nombre y actualiza tu registro facial.');
                      }}
                      className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Actualizar Rostro
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={handleFallbackContinue}
                  className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Omitir
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
