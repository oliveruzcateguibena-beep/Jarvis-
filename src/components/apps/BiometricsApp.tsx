import React, { useState } from 'react';
import {
  Fingerprint,
  ShieldCheck,
  ShieldAlert,
  Mic,
  RotateCcw,
  Sliders,
  CheckCircle2,
  Lock,
  UserX,
  Volume2,
  ScanFace,
  Trash2,
} from 'lucide-react';
import {
  VoiceprintProfile,
  BiometricMatchResult,
  FaceProfile,
  FaceVerificationResult,
} from '../../types/jarvis';
import { ArcReactor } from '../ArcReactor';
import { playHoloClick } from '../../services/audioFx';

interface BiometricsAppProps {
  profile: VoiceprintProfile | null;
  biometricResult: BiometricMatchResult | null;
  liveF0: number;
  liveSpectrum: number[];
  onRecalibrate: () => void;
  onSimulateImpostor: () => void;
  threshold: number;
  onSetThreshold: (val: number) => void;
  faceProfile?: FaceProfile | null;
  faceResult?: FaceVerificationResult | null;
  onOpenFaceModal?: (mode: 'verify' | 'enroll') => void;
  onToggleFaceAutoScan?: (enabled: boolean) => void;
  onClearFaceProfile?: () => void;
}

export const BiometricsApp: React.FC<BiometricsAppProps> = ({
  profile,
  biometricResult,
  liveF0,
  liveSpectrum,
  onRecalibrate,
  onSimulateImpostor,
  threshold,
  onSetThreshold,
  faceProfile = null,
  faceResult = null,
  onOpenFaceModal,
  onToggleFaceAutoScan,
  onClearFaceProfile,
}) => {
  const isImpostor = biometricResult?.status === 'IMPOSTOR_BLOCKED';

  return (
    <div className="h-full flex flex-col bg-slate-950 text-slate-200 font-sans overflow-y-auto">
      {/* Header */}
      <div className="px-4 py-3 bg-slate-900/90 border-b border-cyan-500/20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Fingerprint className="w-4 h-4 text-cyan-400" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300 font-mono">
            Biometría Vocal // Protocolo Stark
          </h2>
        </div>
        <span
          className={`text-[9px] font-mono px-2 py-0.5 rounded border uppercase font-bold ${
            isImpostor
              ? 'bg-red-950/80 border-red-500 text-red-300 animate-pulse'
              : 'bg-cyan-950/80 border-cyan-500/40 text-cyan-300'
          }`}
        >
          {isImpostor ? 'BLOQUEO ACTIVO' : 'SISTEMA PROTEGIDO'}
        </span>
      </div>

      <div className="p-4 space-y-4">
        {/* Profile Card */}
        <div
          className={`p-4 rounded-2xl border transition-all ${
            isImpostor
              ? 'bg-red-950/40 border-red-500/60 shadow-[0_0_20px_rgba(239,68,68,0.3)]'
              : 'bg-slate-900/80 border-cyan-500/30 shadow-[0_0_20px_rgba(0,229,255,0.1)]'
          }`}
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-full bg-cyan-950 border border-cyan-500/40 flex items-center justify-center text-cyan-300">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 block">
                  Usuario Registrado en Primer Uso:
                </span>
                <h3 className="text-sm font-bold text-white font-sans">
                  {profile?.ownerName || 'Usuario Principal'}
                </h3>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                playHoloClick();
                onRecalibrate();
              }}
              className="px-2.5 py-1 rounded-lg bg-cyan-950 border border-cyan-500/30 hover:bg-cyan-900 text-cyan-300 text-xs font-mono flex items-center gap-1"
            >
              <RotateCcw className="w-3 h-3" />
              Re-calibrar
            </button>
          </div>

          {/* Biometric Metrics Grid */}
          <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-black/50 p-3 rounded-xl border border-slate-800">
            <div>
              <span className="text-[10px] text-slate-400 block">Frecuencia Base (F0)</span>
              <strong className="text-cyan-300 text-sm">
                {profile?.fundamentalFrequency || 142} Hz
              </strong>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block">Rango de Tolerancia</span>
              <span className="text-slate-300">
                {profile?.frequencyRange[0] || 116} - {profile?.frequencyRange[1] || 177} Hz
              </span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block">F0 en Tiempo Real</span>
              <strong className="text-white">
                {liveF0 > 0 ? `${liveF0} Hz` : 'En reposo'}
              </strong>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block">Similitud Acústica</span>
              <strong
                className={`text-sm ${
                  isImpostor ? 'text-red-400' : 'text-emerald-400'
                }`}
              >
                {biometricResult?.score ?? 96}%
              </strong>
            </div>
          </div>
        </div>

        {/* Live vs Master Harmonic Comparison Chart */}
        <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2.5">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-cyan-400 font-bold uppercase tracking-wider text-[11px]">
              Firma Espectral de 32 Bandas (FFT)
            </span>
            <span className="text-slate-400 text-[10px]">
              Master (Cian) vs En Vivo (Azul)
            </span>
          </div>

          <div className="h-24 bg-black/60 rounded-xl p-2 flex items-end justify-between gap-1 border border-cyan-500/20">
            {(profile?.spectralSignature || new Array(24).fill(0.2)).slice(0, 24).map((mVal, i) => {
              const liveVal = liveSpectrum[i] ?? 0;
              return (
                <div key={i} className="flex-1 flex flex-col justify-end items-center gap-0.5 h-full">
                  {/* Master template bar */}
                  <div
                    className="w-full bg-cyan-400/80 rounded-t"
                    style={{ height: `${Math.max(6, mVal * 85)}%` }}
                    title={`Master: Band ${i}`}
                  />
                  {/* Live speech bar */}
                  <div
                    className="w-full bg-blue-500/90 rounded-t"
                    style={{ height: `${Math.max(4, liveVal * 85)}%` }}
                    title={`Live: Band ${i}`}
                  />
                </div>
              );
            })}
          </div>

          <p className="text-[10px] text-slate-400 font-sans leading-relaxed">
            Las barras comparan la resonancia del tracto vocal registrado contra la voz entrante en tiempo real. Si no hay coincidencia, la IA no ejecuta ninguna orden.
          </p>
        </div>

        {/* Security Threshold Slider */}
        <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-cyan-400" />
              <h4 className="text-xs font-bold text-white font-mono uppercase">
                Umbral de Confianza Biométrica
              </h4>
            </div>
            <span className="text-xs font-mono font-bold text-cyan-300">
              {Math.round(threshold * 100)}%
            </span>
          </div>

          <input
            type="range"
            min="0.5"
            max="0.95"
            step="0.05"
            value={threshold}
            onChange={(e) => onSetThreshold(parseFloat(e.target.value))}
            className="w-full accent-cyan-400 cursor-pointer"
          />

          <div className="flex justify-between text-[10px] text-slate-500 font-mono">
            <span>Flexible (50%)</span>
            <span>Estándar Stark (75%)</span>
            <span>Estricto (95%)</span>
          </div>
        </div>

        {/* Impostor Simulation Button */}
        <div className="p-4 rounded-2xl bg-red-950/30 border border-red-500/30 space-y-2">
          <div className="flex items-center gap-2 text-red-300 font-mono text-xs font-bold uppercase">
            <UserX className="w-4 h-4 text-red-400" />
            Prueba de Seguridad Anti-Impostor
          </div>
          <p className="text-xs text-slate-300 font-sans">
            Compruebe qué sucede si otra persona intenta dar órdenes a J.A.R.V.I.S. con su propia voz o un tono no registrado.
          </p>
          <button
            type="button"
            onClick={onSimulateImpostor}
            className="w-full py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs uppercase tracking-wider font-mono flex items-center justify-center gap-2 transition-transform active:scale-95 cursor-pointer shadow-[0_0_20px_rgba(239,68,68,0.4)]"
          >
            <ShieldAlert className="w-4 h-4" />
            Simular Voz de Extraño / Impostor
          </button>
        </div>

        {/* Facial Biometrics Section */}
        <div className="p-4 rounded-2xl bg-slate-900/80 border border-cyan-500/30 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {faceProfile?.referenceImageBase64 ? (
                <img
                  src={faceProfile.referenceImageBase64}
                  alt={`Rostro de ${faceProfile.firstName}`}
                  className="w-11 h-11 rounded-xl object-cover border border-cyan-400/50 shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-xl bg-cyan-950 border border-cyan-500/40 flex items-center justify-center text-cyan-300 shrink-0">
                  <ScanFace className="w-5 h-5" />
                </div>
              )}
              <div className="min-w-0">
                <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 block">
                  Reconocimiento Facial al Entrar
                </span>
                <h4 className="text-sm font-bold text-white truncate">
                  {faceProfile
                    ? `${faceProfile.firstName} (${faceResult?.confidence ?? 95}% confianza)`
                    : 'Sin rostro registrado'}
                </h4>
              </div>
            </div>

            {faceProfile && onToggleFaceAutoScan && (
              <button
                type="button"
                onClick={() => {
                  playHoloClick();
                  onToggleFaceAutoScan(!faceProfile.autoScanOnLaunch);
                }}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  faceProfile.autoScanOnLaunch
                    ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                    : 'bg-slate-950 border-slate-700 text-slate-400'
                }`}
              >
                {faceProfile.autoScanOnLaunch ? 'Saludo Auto: ON' : 'Saludo Auto: OFF'}
              </button>
            )}
          </div>

          <p className="text-xs text-slate-300 font-sans leading-relaxed">
            {faceProfile
              ? 'Al entrar en la aplicación, J.A.R.V.I.S. verifica tu rostro con la cámara frontal y te da la bienvenida por tu nombre.'
              : 'Registra tu rostro para que J.A.R.V.I.S. te reconozca y te salude por tu nombre automáticamente al entrar.'}
          </p>

          <div className="flex flex-wrap gap-2">
            {faceProfile ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    playHoloClick();
                    onOpenFaceModal?.('verify');
                  }}
                  className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ScanFace className="w-4 h-4" />
                  Escanear Rostro
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playHoloClick();
                    onOpenFaceModal?.('enroll');
                  }}
                  className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-200 font-semibold text-xs whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Actualizar
                </button>
                {onClearFaceProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      playHoloClick();
                      onClearFaceProfile();
                    }}
                    className="min-h-[44px] px-3 py-2 rounded-xl bg-red-950/50 hover:bg-red-900/60 border border-red-500/35 text-red-300 text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                    title="Eliminar perfil facial"
                  >
                    <Trash2 className="w-4 h-4" />
                    Borrar
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  playHoloClick();
                  onOpenFaceModal?.('enroll');
                }}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <ScanFace className="w-4 h-4" />
                Registrar Mi Rostro Ahora
              </button>
            )}
          </div>
        </div>

        {/* Technical Privacy Protocol */}
        <div className="p-4 rounded-2xl bg-cyan-950/20 border border-cyan-500/20 text-xs font-sans text-slate-300 space-y-2">
          <div className="flex items-center gap-2 text-cyan-300 font-mono font-bold text-[11px] uppercase">
            <Lock className="w-4 h-4 text-cyan-400" />
            Privacidad & Cómputo Seguro Local
          </div>
          <p>
            • <strong>Procesamiento en el chip:</strong> El análisis de frecuencia se ejecuta localmente mediante la Web Audio API. Ninguna muestra de voz es enviada a servidores para autenticación.
          </p>
          <p>
            • <strong>Plantilla Vectorial Anónima:</strong> No se guardan archivos de audio, sino únicamente coeficientes espectrales normalizados que no pueden convertirse de nuevo en sonido.
          </p>
        </div>
      </div>
    </div>
  );
};
