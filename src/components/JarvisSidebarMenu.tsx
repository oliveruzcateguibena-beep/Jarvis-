import React from 'react';
import {
  X,
  Mic,
  Radio,
  Sparkles,
  MessageCircle,
  Images,
  Mail,
  Bell,
  Calendar,
  Camera,
  FileText,
  Fingerprint,
  Cpu,
  Flashlight,
  Volume2,
  VolumeX,
  Minimize2,
  Send,
  Smartphone,
} from 'lucide-react';
import { DeviceControlActionType, DeviceControlState } from '../types/jarvis';
import { playHoloClick } from '../services/audioFx';
import { JarvisAnimatedLogo } from './JarvisAnimatedLogo';

export type SidebarTabId =
  | 'assistant'
  | 'whatsapp'
  | 'notifications'
  | 'gmail'
  | 'calendar'
  | 'camera'
  | 'notes'
  | 'biometrics'
  | 'imageStudio'
  | 'diagnostics';

interface JarvisSidebarMenuProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: SidebarTabId;
  onSelectTab: (tab: SidebarTabId) => void;
  onOpenMessageOverlay: () => void;
  onMinimizeToOrb: () => void;
  isListening: boolean;
  wakeWordOnly: boolean;
  onActivateJarvisWakeMic: () => void;
  onToggleDirectTalkMic: () => void;
  deviceControlState: DeviceControlState;
  onDeviceControl: (action: DeviceControlActionType) => Promise<string>;
  backgroundSessionActive: boolean;
  onToggleBackgroundMode: () => void;
  isOutsideOrb?: boolean;
}

const MENU_ITEMS: {
  id: SidebarTabId;
  label: string;
  sub: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'assistant', label: 'Núcleo Asistente', sub: 'Chat IA y Esfera', icon: Sparkles },
  { id: 'imageStudio', label: 'Estudio Fotos IA', sub: 'Generar & Quitar Fondo', icon: Images },
  { id: 'whatsapp', label: 'WhatsApp & Móvil', sub: 'Control y Respuestas', icon: MessageCircle },
  { id: 'diagnostics', label: 'Auto-Diagnóstico IA', sub: 'Código y Auto-Reparación', icon: Cpu },
  { id: 'gmail', label: 'Correo Gmail', sub: 'Bandeja sin Error 403', icon: Mail },
  { id: 'notifications', label: 'Avisos Reales', sub: 'Notificaciones en vivo', icon: Bell },
  { id: 'calendar', label: 'Agenda', sub: 'Citas y Tareas', icon: Calendar },
  { id: 'camera', label: 'Visión Cámara', sub: 'Escáner Óptico', icon: Camera },
  { id: 'notes', label: 'Notas', sub: 'Memoria rápida', icon: FileText },
  { id: 'biometrics', label: 'Biometría', sub: 'Voz y Rostro', icon: Fingerprint },
];

export const JarvisSidebarMenu: React.FC<JarvisSidebarMenuProps> = ({
  isOpen,
  onClose,
  activeTab,
  onSelectTab,
  onOpenMessageOverlay,
  onMinimizeToOrb,
  isListening,
  wakeWordOnly,
  onActivateJarvisWakeMic,
  onToggleDirectTalkMic,
  deviceControlState,
  onDeviceControl,
  backgroundSessionActive,
  onToggleBackgroundMode,
  isOutsideOrb = false,
}) => {
  if (!isOpen) return null;

  const isWakeMicActive = isListening && wakeWordOnly;
  const isDirectMicActive = isListening && !wakeWordOnly;

  return (
    <div className="fixed inset-0 z-[90] flex">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="flex-1 bg-black/65 backdrop-blur-sm animate-in fade-in duration-150"
      />

      {/* Left Sliding Super-Advanced Sidebar */}
      <aside className="order-first w-[290px] sm:w-[320px] max-w-[86vw] h-full bg-slate-950/95 border-r border-cyan-500/40 shadow-[10px_0_45px_rgba(0,229,255,0.2)] flex flex-col overflow-hidden animate-in slide-in-from-left duration-200">
        {/* Sidebar Header */}
        <div className="px-4 py-3.5 bg-slate-900/95 border-b border-cyan-500/30 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <JarvisAnimatedLogo size={30} active={true} />
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold tracking-wider text-cyan-300 truncate">
                MENÚ J.A.R.V.I.S.
              </h2>
              <p className="text-[10px] font-mono text-slate-400 truncate">
                {isOutsideOrb ? 'Modo Flotante Externo' : 'Centro de Mando Avanzado'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playHoloClick();
              onClose();
            }}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Cerrar menú lateral"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dual Adjacent Mini-Microphones Dock */}
        <div className="p-3 bg-cyan-950/35 border-b border-cyan-500/25 space-y-2 shrink-0">
          <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-300 block">
            Doble Mini-Micrófono (Dentro & Fuera de la App)
          </span>
          <div className="grid grid-cols-2 gap-2">
            {/* Mini-Mic 1: Wake-word "Jarvis" */}
            <button
              type="button"
              onClick={() => {
                playHoloClick();
                onActivateJarvisWakeMic();
              }}
              className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                isWakeMicActive
                  ? 'bg-amber-500 text-slate-950 border-amber-300 shadow-lg shadow-amber-500/25'
                  : 'bg-slate-900 hover:bg-slate-800 border-amber-500/35 text-amber-200'
              }`}
              title='Activa escucha por palabra "Jarvis"'
            >
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${isWakeMicActive ? 'bg-slate-950/20' : 'bg-amber-500/15'}`}>
                <Radio className={`w-4 h-4 ${isWakeMicActive ? 'animate-pulse' : ''}`} />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold leading-tight truncate">Voz Jarvis</div>
                <div className={`text-[9px] truncate ${isWakeMicActive ? 'text-slate-900 font-semibold' : 'text-slate-400'}`}>
                  {isWakeMicActive ? 'Di "Jarvis"' : 'Auto-voz'}
                </div>
              </div>
            </button>

            {/* Mini-Mic 2: User-Controlled Direct Mic */}
            <button
              type="button"
              onClick={() => {
                playHoloClick();
                onToggleDirectTalkMic();
              }}
              className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                isDirectMicActive
                  ? 'bg-cyan-400 text-slate-950 border-cyan-200 shadow-lg shadow-cyan-500/30'
                  : 'bg-slate-900 hover:bg-slate-800 border-cyan-500/40 text-cyan-200'
              }`}
              title="Enciende tú este micrófono para hablar directo con Jarvis"
            >
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${isDirectMicActive ? 'bg-slate-950/20' : 'bg-cyan-500/15'}`}>
                <Mic className={`w-4 h-4 ${isDirectMicActive ? 'animate-pulse' : ''}`} />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold leading-tight truncate">Hablar Tú</div>
                <div className={`text-[9px] truncate ${isDirectMicActive ? 'text-slate-900 font-semibold' : 'text-slate-400'}`}>
                  {isDirectMicActive ? 'Activo ahora' : 'Manual ON/OFF'}
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Scrollable Modules & Actions */}
        <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-4">
          {/* Quick Message Overlay Button */}
          <button
            type="button"
            onClick={() => {
              playHoloClick();
              onOpenMessageOverlay();
              onClose();
            }}
            className="w-full p-3 rounded-xl bg-gradient-to-r from-emerald-500/20 to-cyan-500/20 hover:from-emerald-500/30 hover:to-cyan-500/30 border border-emerald-400/40 text-left flex items-center gap-2.5 cursor-pointer transition-colors"
          >
            <div className="w-8 h-8 rounded-lg bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0">
              <Send className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">
                Mensaje en Superposición
              </div>
              <div className="text-[10px] text-emerald-200 truncate">
                Escribir o responder sin salir de J.A.R.V.I.S.
              </div>
            </div>
          </button>

          {/* Navigation Functions */}
          <div className="space-y-1">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 px-1">
              Módulos de J.A.R.V.I.S.
            </span>
            <div className="space-y-1">
              {MENU_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      playHoloClick();
                      onSelectTab(item.id);
                      onClose();
                    }}
                    className={`w-full px-3 py-2 rounded-xl flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-cyan-500 text-slate-950 font-bold'
                        : 'bg-slate-900/60 hover:bg-slate-800 text-slate-200 border border-slate-800/80'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-slate-950' : 'text-cyan-400'}`} />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs leading-tight truncate">{item.label}</div>
                      <div className={`text-[10px] truncate ${active ? 'text-slate-900' : 'text-slate-400'}`}>
                        {item.sub}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hardware & Overlay Quick Controls */}
          <div className="space-y-1.5 pt-1 border-t border-slate-800">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 px-1">
              Hardware y Modo Flotante
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => onDeviceControl('flashlight_toggle')}
                className={`p-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                  deviceControlState.flashlightOn
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
                }`}
              >
                <Flashlight className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Linterna</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onDeviceControl(deviceControlState.muted ? 'volume_unmute' : 'volume_mute')
                }
                className={`p-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                  deviceControlState.muted
                    ? 'bg-red-500/20 text-red-200 border-red-400'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
                }`}
              >
                {deviceControlState.muted ? <VolumeX className="w-3.5 h-3.5 shrink-0" /> : <Volume2 className="w-3.5 h-3.5 shrink-0 text-cyan-400" />}
                <span className="truncate">{deviceControlState.muted ? 'Silencio' : 'Audio'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playHoloClick();
                  onToggleBackgroundMode();
                }}
                className={`p-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer ${
                  backgroundSessionActive
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
                    : 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
                }`}
              >
                <Radio className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">2º Plano</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playHoloClick();
                  onMinimizeToOrb();
                  onClose();
                }}
                className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-500/35 text-cyan-300 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Minimize2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Modo Orbe</span>
              </button>
            </div>

            {typeof window !== 'undefined' && (window as any).JarvisAndroidBridge?.minimizeApp && (
              <button
                type="button"
                onClick={() => {
                  playHoloClick();
                  (window as any).JarvisAndroidBridge.minimizeApp();
                }}
                className="w-full p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Smartphone className="w-3.5 h-3.5 text-cyan-400" />
                <span>Salir al escritorio (mantener Jarvis)</span>
              </button>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};
