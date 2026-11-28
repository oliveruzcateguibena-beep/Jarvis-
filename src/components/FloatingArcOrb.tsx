import React, { useState, useRef } from 'react';
import { ArcReactor } from './ArcReactor';
import { playHoloClick } from '../services/audioFx';
import { Mic, Radio, Menu, Send } from 'lucide-react';

interface FloatingArcOrbProps {
  isVisible: boolean;
  onExpand: () => void;
  status: 'IDLE' | 'LISTENING' | 'PROCESSING' | 'ALERT' | 'SPEAKING';
  audioLevel: number;
  isListening: boolean;
  wakeWordOnly: boolean;
  biometricScore: number;
  onActivateJarvisWakeMic: () => void;
  onToggleDirectTalkMic: () => void;
  onOpenSidebar: () => void;
  onOpenMessageOverlay: () => void;
}

export const FloatingArcOrb: React.FC<FloatingArcOrbProps> = ({
  isVisible,
  onExpand,
  status,
  audioLevel,
  isListening,
  wakeWordOnly,
  biometricScore,
  onActivateJarvisWakeMic,
  onToggleDirectTalkMic,
  onOpenSidebar,
  onOpenMessageOverlay,
}) => {
  const [position, setPosition] = useState({ x: 16, y: 120 });
  const isDragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0, startX: 0, startY: 0 });

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    isDragging.current = true;
    dragStart.current = {
      x: e.clientX,
      y: e.clientY,
      startX: position.x,
      startY: position.y,
    };
    try {
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    } catch {}
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging.current) return;
    const deltaX = e.clientX - dragStart.current.x;
    const deltaY = e.clientY - dragStart.current.y;
    const parent = (e.currentTarget as HTMLElement).offsetParent as HTMLElement | null;
    const maxW = parent ? parent.clientWidth : window.innerWidth;
    const maxH = parent ? parent.clientHeight : window.innerHeight;
    setPosition({
      x: Math.max(8, Math.min(maxW - 190, dragStart.current.startX + deltaX)),
      y: Math.max(40, Math.min(maxH - 110, dragStart.current.startY + deltaY)),
    });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (isDragging.current) {
      isDragging.current = false;
      try {
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {}
      const totalDist =
        Math.hypot(e.clientX - dragStart.current.x, e.clientY - dragStart.current.y);
      if (totalDist < 6) {
        playHoloClick();
        onExpand();
      }
    }
  };

  if (!isVisible) return null;

  const isWakeMicActive = isListening && wakeWordOnly;
  const isDirectMicActive = isListening && !wakeWordOnly;

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      style={{ left: `${position.x}px`, top: `${position.y}px` }}
      className="fixed z-50 flex items-center gap-2 cursor-grab active:cursor-grabbing select-none touch-none filter drop-shadow-[0_0_20px_rgba(0,229,255,0.5)] animate-in fade-in zoom-in-75 duration-200"
      title="Burbuja Flotante J.A.R.V.I.S. • Arrastra o Toca para abrir"
    >
      {/* Draggable Reactor Orb */}
      <div className="relative group shrink-0">
        <ArcReactor size={66} audioLevel={audioLevel} status={status} showTelemetry={false} />
        {isListening && (
          <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-cyan-400 border border-black flex items-center justify-center text-black text-[10px] animate-pulse">
            <Mic className="w-3 h-3" />
          </div>
        )}
        <div className="absolute left-1/2 -translate-x-1/2 -bottom-5 px-2 py-0.5 rounded bg-black/90 border border-cyan-500/40 text-[9px] font-mono text-cyan-300 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
          J.A.R.V.I.S. ({biometricScore}%)
        </div>
      </div>

      {/* Outside-App Mini-Control Capsule: Sidebar Menu + Dual Mini-Mics (Wake "Jarvis" + Direct User Mic) + Overlay Msg */}
      <div className="flex items-center gap-1 p-1.5 rounded-2xl bg-slate-950/90 border border-cyan-500/40 backdrop-blur-md shadow-xl">
        {/* Mini-Mic 1: Wake-word "Jarvis" */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            playHoloClick();
            onActivateJarvisWakeMic();
          }}
          className={`w-9 h-9 rounded-xl border flex flex-col items-center justify-center cursor-pointer transition-colors ${
            isWakeMicActive
              ? 'bg-amber-500 text-slate-950 border-amber-300'
              : 'bg-slate-900 hover:bg-slate-800 text-amber-300 border-amber-500/35'
          }`}
          title='Mini-Mic 1: Activación por voz "Jarvis"'
        >
          <Radio className={`w-3.5 h-3.5 ${isWakeMicActive ? 'animate-pulse' : ''}`} />
          <span className="text-[7px] font-bold leading-none mt-0.5">JARVIS</span>
        </button>

        {/* Mini-Mic 2: User Controlled Direct Mic */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            playHoloClick();
            onToggleDirectTalkMic();
          }}
          className={`w-9 h-9 rounded-xl border flex flex-col items-center justify-center cursor-pointer transition-colors ${
            isDirectMicActive
              ? 'bg-cyan-400 text-slate-950 border-cyan-200'
              : 'bg-slate-900 hover:bg-slate-800 text-cyan-300 border-cyan-500/40'
          }`}
          title="Mini-Mic 2: Micrófono directo para hablar tú con Jarvis"
        >
          <Mic className={`w-3.5 h-3.5 ${isDirectMicActive ? 'animate-pulse' : ''}`} />
          <span className="text-[7px] font-bold leading-none mt-0.5">TÚ</span>
        </button>

        {/* Quick In-App Overlay Message Button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            playHoloClick();
            onOpenMessageOverlay();
          }}
          className="w-9 h-9 rounded-xl bg-slate-900 hover:bg-emerald-500/20 border border-emerald-500/35 text-emerald-300 flex flex-col items-center justify-center cursor-pointer"
          title="Escribir mensaje en superposición"
        >
          <Send className="w-3.5 h-3.5" />
          <span className="text-[7px] font-bold leading-none mt-0.5">MSG</span>
        </button>

        {/* Super-Advanced Sidebar Trigger Outside App */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            playHoloClick();
            onOpenSidebar();
          }}
          className="w-9 h-9 rounded-xl bg-cyan-500/20 hover:bg-cyan-500 text-cyan-200 hover:text-slate-950 border border-cyan-500/40 flex flex-col items-center justify-center cursor-pointer transition-colors"
          title="Abrir Menú Avanzado de Jarvis"
        >
          <Menu className="w-3.5 h-3.5" />
          <span className="text-[7px] font-bold leading-none mt-0.5">MENÚ</span>
        </button>
      </div>
    </div>
  );
};
