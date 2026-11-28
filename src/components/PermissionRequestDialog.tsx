import React from 'react';
import { ShieldAlert, Check, X, Clock, AlertTriangle, KeyRound } from 'lucide-react';
import { PermissionId, PermissionRisk } from '../types/jarvis';
import { playHoloClick, playPermissionGrantedSound } from '../services/audioFx';

interface PermissionRequestDialogProps {
  request: {
    permission: PermissionId;
    reason: string;
    riskLevel: PermissionRisk;
  } | null;
  onGrantAlways: (perm: PermissionId) => void;
  onGrantOneTime: (perm: PermissionId) => void;
  onDeny: (perm: PermissionId) => void;
}

const PERMISSION_DETAILS: Record<
  PermissionId,
  { name: string; icon: string; scope: string; category: string }
> = {
  'device.control': {
    name: 'Control Físico del Dispositivo',
    icon: '🎛️',
    scope: 'Permite a J.A.R.V.I.S. controlar linterna, volumen, brillo, pantalla activa y ajustes del sistema.',
    category: 'Sistema',
  },
  'whatsapp.auto': {
    name: 'Lectura y Respuesta Automática WhatsApp',
    icon: '💬',
    scope: 'Permite a J.A.R.V.I.S. leer mensajes entrantes de WhatsApp, responder y automatizar respuestas básicas.',
    category: 'Comunicaciones',
  },
  'phone.call': {
    name: 'Realizar Llamadas Telefónicas',
    icon: '📞',
    scope: 'Permite a J.A.R.V.I.S. iniciar y gestionar llamadas de voz a través del marcador del teléfono.',
    category: 'Comunicaciones',
  },
  'contacts.read': {
    name: 'Lectura de Libreta de Contactos',
    icon: '👥',
    scope: 'Permite a J.A.R.V.I.S. consultar nombres, números de teléfono y direcciones de correo guardadas.',
    category: 'Privacidad',
  },
  'calendar.read': {
    name: 'Lectura de Agenda y Calendario',
    icon: '📅',
    scope: 'Permite a J.A.R.V.I.S. leer tus citas, eventos y horarios programados en el teléfono.',
    category: 'Privacidad',
  },
  'calendar.write': {
    name: 'Modificación del Calendario',
    icon: '🗓️',
    scope: 'Permite a J.A.R.V.I.S. agendar nuevas reuniones, modificar horarios y crear recordatorios.',
    category: 'Productividad',
  },
  'camera.capture': {
    name: 'Cámara y Sensores Ópticos',
    icon: '📷',
    scope: 'Permite a J.A.R.V.I.S. capturar imágenes en tiempo real para visión computacional y análisis visual.',
    category: 'Sensores',
  },
  'device.location': {
    name: 'Telemetría Satelital y GPS',
    icon: '🛰️',
    scope: 'Acceso a coordenadas en tiempo real para cálculo de clima, distancias y navegación local.',
    category: 'Geolocalización',
  },
  'device.haptics': {
    name: 'Retroalimentación Háptica',
    icon: '📳',
    scope: 'Control del motor de vibración del teléfono para alertas táctiles.',
    category: 'Hardware',
  },
  'notes.manage': {
    name: 'Almacenamiento de Notas y Memoria',
    icon: '📝',
    scope: 'Guardar y consultar notas dictadas por voz en el almacenamiento local del teléfono.',
    category: 'Datos',
  },
};

export const PermissionRequestDialog: React.FC<PermissionRequestDialogProps> = ({
  request,
  onGrantAlways,
  onGrantOneTime,
  onDeny,
}) => {
  if (!request) return null;

  const details = PERMISSION_DETAILS[request.permission] || {
    name: request.permission,
    icon: '🛡️',
    scope: 'Acceso a funciones del teléfono.',
    category: 'Sistema',
  };

  const isHighRisk = request.riskLevel === 'Alto' || request.riskLevel === 'Crítico';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-slate-950 border-2 border-cyan-500/60 rounded-2xl overflow-hidden shadow-[0_0_40px_rgba(0,229,255,0.3)] font-mono text-slate-100">
        {/* Holographic Header Bar */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-cyan-950/80 to-slate-900 border-b border-cyan-500/40 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-5 h-5 text-cyan-400" />
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
              SOLICITUD DE ACCESO // J.A.R.V.I.S.
            </span>
          </div>
          <span
            className={`text-[10px] font-bold px-2 py-0.5 rounded border uppercase ${
              isHighRisk
                ? 'bg-amber-950/80 border-amber-500/50 text-amber-300'
                : 'bg-cyan-950/80 border-cyan-500/50 text-cyan-300'
            }`}
          >
            Riesgo: {request.riskLevel}
          </span>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4">
          {/* Main Permission Card */}
          <div className="flex items-start gap-3.5 p-3.5 rounded-xl bg-slate-900/80 border border-cyan-500/30">
            <div className="text-3xl p-2 rounded-lg bg-black/40 border border-cyan-500/20">
              {details.icon}
            </div>
            <div>
              <h4 className="text-sm font-bold text-white font-sans">{details.name}</h4>
              <span className="text-[10px] text-cyan-400/90 block font-mono">
                Código: {request.permission} • {details.category}
              </span>
              <p className="text-xs text-slate-300 font-sans mt-1.5 leading-relaxed">
                {request.reason}
              </p>
            </div>
          </div>

          {/* Scope details */}
          <div className="text-[11px] text-slate-400 bg-black/60 p-3 rounded-lg border border-slate-800 space-y-1 font-sans">
            <strong className="text-cyan-300 font-mono text-[10px] uppercase block">
              Alcance de la autorización:
            </strong>
            <p>{details.scope}</p>
          </div>

          {/* Transparent Notice */}
          <div className="flex items-center gap-2 text-[10px] text-slate-400 font-sans bg-cyan-950/20 p-2 rounded border border-cyan-500/20">
            <ShieldAlert className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span>
              Puedes revocar este permiso en cualquier momento desde el panel de Ajustes de J.A.R.V.I.S.
            </span>
          </div>

          {/* Action Buttons */}
          <div className="space-y-2 pt-1">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  playPermissionGrantedSound();
                  onGrantAlways(request.permission);
                }}
                className="py-2.5 px-3 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all shadow-[0_0_15px_rgba(0,229,255,0.4)] cursor-pointer"
              >
                <Check className="w-4 h-4" />
                Permitir Siempre
              </button>

              <button
                type="button"
                onClick={() => {
                  playPermissionGrantedSound();
                  onGrantOneTime(request.permission);
                }}
                className="py-2.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-cyan-500/40 text-cyan-300 font-semibold text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5" />
                Solo Esta Vez
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                playHoloClick();
                onDeny(request.permission);
              }}
              className="w-full py-2 px-3 rounded-lg bg-transparent hover:bg-red-950/40 border border-red-500/30 text-red-400 hover:text-red-300 text-xs uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Denegar Acceso
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
