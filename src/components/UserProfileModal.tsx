import React, { useState, useEffect } from 'react';
import {
  User,
  Sparkles,
  Volume2,
  X,
  Check,
  ShieldCheck,
  Sliders,
  Cpu,
} from 'lucide-react';
import {
  AssistanceToneId,
  JarvisVoiceActorId,
  UserIdentityProfile,
} from '../types/jarvis';
import {
  ASSISTANCE_TONES,
  TITLE_PRESETS,
  formatUserAddress,
} from '../services/userProfile';
import { VOICE_ACTOR_PROFILES, jarvisSpeech } from '../services/jarvisSpeech';
import { playHoloClick } from '../services/audioFx';

interface UserProfileModalProps {
  isOpen: boolean;
  currentProfile: UserIdentityProfile;
  onSaveProfile: (updated: UserIdentityProfile) => void;
  onOpenDiagnostics?: () => void;
  onClose: () => void;
}

export const UserProfileModal: React.FC<UserProfileModalProps> = ({
  isOpen,
  currentProfile,
  onSaveProfile,
  onOpenDiagnostics,
  onClose,
}) => {
  const [name, setName] = useState(currentProfile.name);
  const [title, setTitle] = useState(currentProfile.title || 'Señor');
  const [customTitle, setCustomTitle] = useState('');
  const [voiceActor, setVoiceActor] = useState<JarvisVoiceActorId>(currentProfile.voiceActor);
  const [assistanceTone, setAssistanceTone] = useState<AssistanceToneId>(
    currentProfile.assistanceTone
  );

  useEffect(() => {
    if (isOpen) {
      setName(currentProfile.name === 'Tony Stark' ? '' : currentProfile.name);
      const isPreset = TITLE_PRESETS.includes(currentProfile.title || 'Solo nombre');
      if (isPreset || !currentProfile.title) {
        setTitle(currentProfile.title || 'Solo nombre');
        setCustomTitle('');
      } else {
        setTitle('Personalizado');
        setCustomTitle(currentProfile.title);
      }
      setVoiceActor(currentProfile.voiceActor);
      setAssistanceTone(currentProfile.assistanceTone);
    }
  }, [isOpen, currentProfile]);

  if (!isOpen) return null;

  const resolvedTitle = title === 'Personalizado' ? customTitle.trim() : title;
  const previewProfile: UserIdentityProfile = {
    name: name.trim() || currentProfile.name || 'Usuario',
    title: resolvedTitle,
    assistanceTone,
    voiceActor,
  };
  const previewAddress = formatUserAddress(previewProfile);

  const handleTestVoice = () => {
    playHoloClick();
    jarvisSpeech.unlockAudio();
    jarvisSpeech.setVoiceActor(voiceActor, true);
    jarvisSpeech.setAssistanceTone(assistanceTone);
    jarvisSpeech.setUserSalutation(previewAddress);
    jarvisSpeech.speak(ASSISTANCE_TONES[assistanceTone].buildGreeting(previewAddress));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    playHoloClick();
    onSaveProfile({
      name: name.trim() || 'Usuario',
      title: resolvedTitle === 'Solo nombre' ? '' : resolvedTitle,
      assistanceTone,
      voiceActor,
      configuredAt: new Date().toISOString(),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="w-full max-w-md bg-slate-950/95 border border-cyan-500/40 rounded-2xl overflow-hidden shadow-[0_0_45px_rgba(0,229,255,0.25)] font-mono text-slate-200 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-4 py-3 bg-cyan-950/50 border-b border-cyan-500/30 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <User className="w-4 h-4 text-cyan-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
              Identidad, Voz y Tono de Asistencia
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              playHoloClick();
              onClose();
            }}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="p-4 space-y-4 overflow-y-auto text-xs font-sans">
          {/* Dynamic Preview Banner */}
          <div className="p-3 rounded-xl bg-cyan-950/35 border border-cyan-500/30 space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              Tratamiento Activo
            </span>
            <p className="text-sm font-bold text-white">
              «{previewAddress}»
            </p>
            <p className="text-[11px] text-slate-300 italic">
              "{ASSISTANCE_TONES[assistanceTone].buildGreeting(previewAddress)}"
            </p>
          </div>

          {/* User Name */}
          <div>
            <label className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 block mb-1">
              Tu Nombre o Alias
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Oliver, Sofía, Carlos..."
              className="w-full px-3 py-2 bg-black/70 border border-cyan-500/30 rounded-lg text-sm text-cyan-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
          </div>

          {/* Title / Salutation */}
          <div>
            <label className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 block mb-1.5">
              Título / Tratamiento
            </label>
            <div className="flex flex-wrap gap-1.5">
              {[...TITLE_PRESETS, 'Personalizado'].map((preset) => {
                const active = title === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      playHoloClick();
                      setTitle(preset);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border transition-all cursor-pointer ${
                      active
                        ? 'bg-cyan-500 text-black border-cyan-400 font-bold'
                        : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-cyan-500/40'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
            {title === 'Personalizado' && (
              <input
                type="text"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="Escribe tu título (Ej. Arquitecto, Capitana, Maestro...)"
                className="mt-2 w-full px-3 py-1.5 bg-black/70 border border-cyan-500/30 rounded-lg text-xs text-cyan-100 focus:outline-none focus:border-cyan-400"
              />
            )}
          </div>

          {/* Voice Actor Selector */}
          <div>
            <label className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 block mb-1.5">
              Voz de Doblaje
            </label>
            <div className="grid grid-cols-2 gap-2">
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
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-cyan-950/60 border-cyan-400 text-white shadow-[0_0_12px_rgba(0,229,255,0.2)]'
                        : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:border-cyan-500/30'
                    }`}
                  >
                    <div className="font-mono font-bold text-xs text-cyan-300">{actor.name}</div>
                    <div className="text-[10px] text-slate-400 mt-0.5">{actor.subtitle}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Assistance Tone Selector */}
          <div>
            <label className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 flex items-center gap-1.5 mb-1.5">
              <Sliders className="w-3 h-3" />
              Tono de Asistencia
            </label>
            <div className="grid grid-cols-2 gap-2">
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
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-cyan-950/60 border-cyan-400 text-white'
                        : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:border-cyan-500/30'
                    }`}
                  >
                    <div className="font-mono font-bold text-[11px] text-cyan-300 flex items-center gap-1">
                      <Sparkles className="w-3 h-3 shrink-0" />
                      {tone.label}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5 leading-snug">
                      {tone.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Native Self-Diagnostics & Auto-Repair Trigger inside Settings */}
          {onOpenDiagnostics && (
            <div className="p-3 rounded-xl bg-slate-900/90 border border-cyan-500/35 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 shrink-0" />
                  <span>Auto-Diagnóstico y Auto-Reparación IA</span>
                </div>
                <p className="text-[10px] text-slate-400 truncate mt-0.5">
                  Analiza código exacto, ventajas y repara fallos de servidor o voz.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  playHoloClick();
                  onClose();
                  onOpenDiagnostics();
                }}
                className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500 text-cyan-200 hover:text-slate-950 border border-cyan-400/40 text-[11px] font-bold shrink-0 cursor-pointer transition-colors"
              >
                Abrir Modo
              </button>
            </div>
          )}

          {/* Actions */}
          <div className="pt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={handleTestVoice}
              className="px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-500/40 text-cyan-300 font-mono font-bold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              Escuchar
            </button>
            <button
              type="submit"
              className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-mono font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-[0_0_15px_rgba(0,229,255,0.35)] cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Guardar Perfil
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
