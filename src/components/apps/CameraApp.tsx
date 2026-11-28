import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  Camera,
  RefreshCw,
  Sparkles,
  ShieldAlert,
  Download,
  AlertTriangle,
  SwitchCamera,
  Send,
  X,
} from 'lucide-react';
import { playHoloClick } from '../../services/audioFx';

interface CameraAppProps {
  hasCameraPermission: boolean;
  onRequestPermission: (permission: 'camera.capture') => void;
  onAnalyzeSnapshot: (imageBase64: string, prompt?: string) => Promise<string | null>;
  isAnalyzing: boolean;
}

export const CameraApp: React.FC<CameraAppProps> = ({
  hasCameraPermission,
  onRequestPermission,
  onAnalyzeSnapshot,
  isAnalyzing,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const requestIdRef = useRef<number>(0);

  const [streamStatus, setStreamStatus] = useState<'idle' | 'starting' | 'active' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('environment');
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(null);
  const [resolutionLabel, setResolutionLabel] = useState<string>('');
  const [activeCameraLabel, setActiveCameraLabel] = useState<string>('Cámara del dispositivo');
  const [visionAnalysis, setVisionAnalysis] = useState<string | null>(null);
  const [customQuestion, setCustomQuestion] = useState<string>('');
  const [lastCapturedPreview, setLastCapturedPreview] = useState<string | null>(null);

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {}
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      try {
        videoRef.current.pause();
        videoRef.current.srcObject = null;
      } catch {}
    }
  }, []);

  const refreshVideoDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return [];
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const cams = devices.filter((d) => d.kind === 'videoinput');
      setVideoDevices(cams);
      return cams;
    } catch {
      return [];
    }
  }, []);

  const startCamera = useCallback(
    async (overrideDeviceId?: string | null, overrideFacing?: 'user' | 'environment') => {
      const reqId = ++requestIdRef.current;
      stopStream();
      setStreamStatus('starting');
      setErrorMessage(null);

      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
        setStreamStatus('error');
        setErrorMessage('Este navegador no expone la API de cámara (mediaDevices).');
        return;
      }

      const targetDeviceId = overrideDeviceId !== undefined ? overrideDeviceId : selectedDeviceId;
      const targetFacing = overrideFacing || facingMode;

      const constraintAttempts: MediaStreamConstraints[] = [];
      if (targetDeviceId) {
        constraintAttempts.push({
          video: { deviceId: { exact: targetDeviceId }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        constraintAttempts.push({
          video: { deviceId: { exact: targetDeviceId } },
          audio: false,
        });
      }
      constraintAttempts.push({
        video: { facingMode: { ideal: targetFacing }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      constraintAttempts.push({
        video: { facingMode: targetFacing },
        audio: false,
      });
      constraintAttempts.push({
        video: true,
        audio: false,
      });

      let acquiredStream: MediaStream | null = null;
      let lastErr: any = null;

      for (const constraints of constraintAttempts) {
        try {
          acquiredStream = await navigator.mediaDevices.getUserMedia(constraints);
          if (acquiredStream) break;
        } catch (err: any) {
          lastErr = err;
          if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
            break;
          }
        }
      }

      // If unmounted or superseded by a newer camera switch request, clean up immediately
      if (reqId !== requestIdRef.current) {
        if (acquiredStream) {
          acquiredStream.getTracks().forEach((t) => t.stop());
        }
        return;
      }

      if (!acquiredStream) {
        setStreamStatus('error');
        const errName = lastErr?.name || '';
        if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
          setErrorMessage(
            'El navegador bloqueó el acceso a la cámara. Permite la cámara en los ajustes del sitio o en el candado de la barra de direcciones.'
          );
        } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
          setErrorMessage('No se detectó ninguna cámara física disponible en este dispositivo.');
        } else if (errName === 'NotReadableError' || errName === 'TrackStartError') {
          setErrorMessage('La cámara está siendo utilizada por otra aplicación. Ciérrala y pulsa Reintentar.');
        } else {
          setErrorMessage(
            `No se pudo inicializar el flujo de vídeo (${lastErr?.message || 'error de hardware'}).`
          );
        }
        return;
      }

      streamRef.current = acquiredStream;
      const track = acquiredStream.getVideoTracks()[0];
      if (track) {
        const settings = track.getSettings?.();
        if (track.label) {
          setActiveCameraLabel(track.label);
        } else {
          setActiveCameraLabel(
            targetFacing === 'environment' ? 'Cámara trasera' : 'Cámara frontal'
          );
        }
        if (settings?.deviceId && !selectedDeviceId) {
          setSelectedDeviceId(settings.deviceId);
        }
        track.onended = () => {
          if (reqId === requestIdRef.current) {
            setStreamStatus('error');
            setErrorMessage('La cámara se desconectó o fue pausada por el sistema.');
          }
        };
      }

      const video = videoRef.current;
      if (!video) return;

      video.muted = true;
      video.playsInline = true;
      video.autoplay = true;
      video.srcObject = acquiredStream;

      const markActiveWhenReady = () => {
        if (reqId !== requestIdRef.current) return;
        const w = video.videoWidth;
        const h = video.videoHeight;
        if (w > 0 && h > 0) {
          setResolutionLabel(`${w}×${h}`);
          setStreamStatus('active');
        }
      };

      video.onloadedmetadata = () => {
        video
          .play()
          .then(() => {
            markActiveWhenReady();
          })
          .catch(() => {
            setStreamStatus('error');
            setErrorMessage('El navegador pausó la reproducción de vídeo. Pulsa Reintentar.');
          });
      };

      video.onplaying = markActiveWhenReady;
      video.onloadeddata = markActiveWhenReady;

      // Fallback play trigger in case metadata was already cached
      if (video.readyState >= 2) {
        video.play().then(markActiveWhenReady).catch(() => {});
      }

      await refreshVideoDevices();
    },
    [facingMode, selectedDeviceId, stopStream, refreshVideoDevices]
  );

  useEffect(() => {
    if (hasCameraPermission) {
      startCamera(selectedDeviceId, facingMode);
    } else {
      stopStream();
      setStreamStatus('idle');
    }
    return () => {
      requestIdRef.current += 1;
      stopStream();
    };
  }, [hasCameraPermission]);

  const handleSwitchCamera = () => {
    playHoloClick();
    if (videoDevices.length > 1) {
      const currentIdx = videoDevices.findIndex((d) => d.deviceId === selectedDeviceId);
      const nextIdx = (currentIdx + 1) % videoDevices.length;
      const nextCam = videoDevices[nextIdx];
      setSelectedDeviceId(nextCam.deviceId);
      startCamera(nextCam.deviceId, facingMode);
    } else {
      const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
      setFacingMode(nextFacing);
      setSelectedDeviceId(null);
      startCamera(null, nextFacing);
    }
  };

  const captureFrameDataUrl = (): string | null => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.videoWidth === 0 || video.videoHeight === 0) {
      return null;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.88);
  };

  const handleCaptureAndAnalyze = async (promptOverride?: string) => {
    playHoloClick();
    const base64 = captureFrameDataUrl();
    if (!base64) {
      setErrorMessage('La cámara aún está iniciando los fotogramas. Espera un segundo e inténtalo.');
      return;
    }
    setLastCapturedPreview(base64);
    const result = await onAnalyzeSnapshot(
      base64,
      (promptOverride || customQuestion).trim() || undefined
    );
    if (result) {
      setVisionAnalysis(result);
    }
    setCustomQuestion('');
  };

  const handleDownloadPhoto = () => {
    playHoloClick();
    const base64 = captureFrameDataUrl();
    if (!base64) return;
    const a = document.createElement('a');
    a.href = base64;
    a.download = `jarvis-cam-${Date.now()}.jpg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const isFrontCamera =
    /front|user|facetime|integrated|selfie/i.test(activeCameraLabel) ||
    (videoDevices.length <= 1 && facingMode === 'user');

  return (
    <div className="h-full flex flex-col bg-black text-cyan-200 font-mono relative overflow-hidden select-none">
      {/* Header */}
      <div className="px-4 py-2.5 bg-slate-950/90 border-b border-cyan-500/30 flex items-center justify-between gap-2 z-10 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Camera className="w-4 h-4 text-cyan-400 shrink-0" />
          <div className="min-w-0">
            <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300 truncate">
              Óptica del Dispositivo
            </h2>
            {hasCameraPermission && (
              <p className="text-[10px] text-slate-400 truncate font-sans">
                {activeCameraLabel}
                {resolutionLabel ? ` · ${resolutionLabel}` : ''}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {videoDevices.length > 1 && (
            <select
              value={selectedDeviceId || ''}
              onChange={(e) => {
                const nextId = e.target.value || null;
                setSelectedDeviceId(nextId);
                startCamera(nextId, facingMode);
              }}
              className="hidden sm:block max-w-[160px] px-2 py-1 rounded-lg bg-slate-900 border border-cyan-500/30 text-[11px] text-cyan-200 font-sans focus:outline-none focus:border-cyan-400"
              aria-label="Seleccionar cámara"
            >
              {videoDevices.map((cam, idx) => (
                <option key={cam.deviceId || idx} value={cam.deviceId}>
                  {cam.label || `Cámara ${idx + 1}`}
                </option>
              ))}
            </select>
          )}

          {hasCameraPermission && (
            <>
              <button
                type="button"
                onClick={handleSwitchCamera}
                className="px-2.5 py-1.5 rounded-lg bg-cyan-950 hover:bg-cyan-900 border border-cyan-500/30 text-cyan-300 text-[11px] flex items-center gap-1 cursor-pointer"
                title="Cambiar entre cámara frontal y trasera"
              >
                <SwitchCamera className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Cambiar</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  playHoloClick();
                  startCamera(selectedDeviceId, facingMode);
                }}
                className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 cursor-pointer"
                title="Reiniciar vídeo"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Camera Viewport or Permission Notice */}
      {!hasCameraPermission ? (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-amber-500/20 border-2 border-amber-400 flex items-center justify-center text-amber-300">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white font-sans">
              Activar Cámara del Dispositivo
            </h3>
            <p className="text-xs text-slate-400 font-sans max-w-xs mt-1">
              Autoriza el acceso a las cámaras de tu teléfono o PC para ver la imagen en directo y analizarla con J.A.R.V.I.S.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              playHoloClick();
              onRequestPermission('camera.capture');
            }}
            className="px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs uppercase tracking-wider cursor-pointer"
          >
            Autorizar y Abrir Cámara
          </button>
        </div>
      ) : (
        <div className="flex-1 min-h-0 relative flex items-center justify-center bg-slate-950 overflow-hidden">
          {/* Live Video Element */}
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-cover ${isFrontCamera ? 'scale-x-[-1]' : ''}`}
          />
          <canvas ref={canvasRef} className="hidden" />

          {/* Starting Indicator (prevents silent black screen) */}
          {streamStatus === 'starting' && (
            <div className="absolute inset-0 bg-slate-950/85 flex flex-col items-center justify-center gap-3 z-20">
              <RefreshCw className="w-8 h-8 text-cyan-400 animate-spin" />
              <p className="text-xs text-cyan-200 font-sans">
                Iniciando cámara del dispositivo...
              </p>
            </div>
          )}

          {/* Error Diagnostic Overlay (instead of blank black screen) */}
          {streamStatus === 'error' && (
            <div className="absolute inset-0 bg-slate-950/92 flex flex-col items-center justify-center p-6 text-center gap-3 z-20">
              <div className="w-12 h-12 rounded-full bg-red-500/20 border border-red-400/50 flex items-center justify-center text-red-300">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <p className="text-xs text-slate-200 font-sans max-w-sm leading-relaxed">
                {errorMessage || 'No se pudo acceder a la cámara del dispositivo.'}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={() => startCamera(selectedDeviceId, facingMode)}
                  className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  Reintentar Cámara
                </button>
                <button
                  type="button"
                  onClick={handleSwitchCamera}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-semibold text-xs cursor-pointer"
                >
                  Probar Otra Cámara
                </button>
              </div>
            </div>
          )}

          {/* HUD Reticle & Telemetry Overlay when active */}
          {streamStatus === 'active' && (
            <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-3 sm:p-4 border border-cyan-500/20">
              <div className="flex justify-between text-[10px] font-mono text-cyan-300/90 tracking-wider uppercase drop-shadow">
                <span>EN VIVO · {resolutionLabel || 'HD'}</span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  VISIÓN ACTIVA
                </span>
              </div>

              {/* Subtle center reticle */}
              <div className="self-center relative w-36 h-36 sm:w-44 sm:h-44 border border-cyan-400/30 rounded-lg flex items-center justify-center">
                <div className="absolute -top-1 -left-1 w-3.5 h-3.5 border-t-2 border-l-2 border-cyan-400" />
                <div className="absolute -top-1 -right-1 w-3.5 h-3.5 border-t-2 border-r-2 border-cyan-400" />
                <div className="absolute -bottom-1 -left-1 w-3.5 h-3.5 border-b-2 border-l-2 border-cyan-400" />
                <div className="absolute -bottom-1 -right-1 w-3.5 h-3.5 border-b-2 border-r-2 border-cyan-400" />
                <div className="w-5 h-0.5 bg-cyan-400/60" />
                <div className="h-5 w-0.5 bg-cyan-400/60 absolute" />
              </div>

              <div className="h-2" />
            </div>
          )}

          {/* Inline Vision Analysis Card */}
          {visionAnalysis && (
            <div className="absolute bottom-3 left-3 right-3 z-20 p-3 rounded-xl bg-slate-950/92 backdrop-blur-md border border-cyan-500/45 shadow-2xl flex items-start gap-3">
              {lastCapturedPreview && (
                <img
                  src={lastCapturedPreview}
                  alt="Captura analizada"
                  className="w-14 h-14 rounded-lg object-cover border border-cyan-500/30 shrink-0"
                />
              )}
              <div className="flex-1 min-w-0 font-sans">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono font-bold text-cyan-300 uppercase">
                    Análisis J.A.R.V.I.S.
                  </span>
                  <button
                    type="button"
                    onClick={() => setVisionAnalysis(null)}
                    className="text-slate-400 hover:text-white cursor-pointer"
                    aria-label="Cerrar análisis"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-slate-100 mt-1 leading-relaxed max-h-24 overflow-y-auto">
                  {visionAnalysis}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Bottom Action Bar */}
      {hasCameraPermission && (
        <div className="p-3 bg-slate-950/95 border-t border-cyan-500/30 space-y-2 z-10 shrink-0">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={customQuestion}
              onChange={(e) => setCustomQuestion(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleCaptureAndAnalyze();
                }
              }}
              placeholder="Pregunta sobre lo que enfoca la cámara (opcional)..."
              className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-sans placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
            <button
              type="button"
              disabled={isAnalyzing || streamStatus !== 'active'}
              onClick={() => handleCaptureAndAnalyze()}
              className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 disabled:opacity-50 shrink-0 cursor-pointer"
            >
              {customQuestion.trim() ? <Send className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
              <span>{isAnalyzing ? 'Analizando...' : 'Analizar'}</span>
            </button>
            <button
              type="button"
              disabled={streamStatus !== 'active'}
              onClick={handleDownloadPhoto}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 disabled:opacity-50 shrink-0 cursor-pointer"
              title="Guardar foto"
              aria-label="Guardar foto"
            >
              <Download className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
