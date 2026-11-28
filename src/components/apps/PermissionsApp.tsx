import React, { useState } from 'react';
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  Phone,
  Users,
  Calendar,
  Camera,
  MapPin,
  Vibrate,
  FileText,
  Activity,
  Trash2,
  CheckCircle2,
  XCircle,
  HelpCircle,
  MessageCircle,
  Sliders,
} from 'lucide-react';
import { PermissionId, PermissionGrant, AuditLogEntry, PermissionRisk } from '../../types/jarvis';
import { playHoloClick } from '../../services/audioFx';

interface PermissionsAppProps {
  permissions: Record<PermissionId, PermissionGrant>;
  onTogglePermission: (id: PermissionId) => void;
  auditLogs: AuditLogEntry[];
  onClearAuditLogs: () => void;
}

interface PermItemInfo {
  id: PermissionId;
  name: string;
  category: string;
  risk: PermissionRisk;
  icon: any;
  purpose: string;
  dataAccess: string;
}

const PERMISSIONS_CATALOG: PermItemInfo[] = [
  {
    id: 'device.control',
    name: 'Control Físico del Dispositivo',
    category: 'Hardware',
    risk: 'Alto',
    icon: Sliders,
    purpose: 'Controlar linterna, volumen, brillo, pantalla activa y ajustes del teléfono por voz o panel.',
    dataAccess: 'Hardware de cámara (flash), audio del sistema, brillo y accesos directos de sistema.',
  },
  {
    id: 'whatsapp.auto',
    name: 'Lectura y Respuesta Automática WhatsApp',
    category: 'Comunicaciones',
    risk: 'Alto',
    icon: MessageCircle,
    purpose: 'Leer mensajes entrantes de WhatsApp, responder manualmente o automatizar respuestas básicas.',
    dataAccess: 'Notificaciones reales de WhatsApp y acciones de respuesta rápida Android.',
  },
  {
    id: 'phone.call',
    name: 'Realizar Llamadas Telefónicas',
    category: 'Comunicaciones',
    risk: 'Alto',
    icon: Phone,
    purpose: 'Iniciar llamadas telefónicas a contactos o números especificados por voz.',
    dataAccess: 'Marcador del sistema y estado de llamada en curso.',
  },
  {
    id: 'contacts.read',
    name: 'Libreta de Contactos',
    category: 'Privacidad',
    risk: 'Medio',
    icon: Users,
    purpose: 'Buscar personas y consultar sus números telefónicos.',
    dataAccess: 'Nombres, números y fotos de tu libreta de contactos.',
  },
  {
    id: 'calendar.read',
    name: 'Lectura de Calendario',
    category: 'Privacidad',
    risk: 'Medio',
    icon: Calendar,
    purpose: 'Permitir a J.A.R.V.I.S. informarle sobre sus próximas reuniones y agenda.',
    dataAccess: 'Títulos, fechas, horas y ubicaciones de sus citas.',
  },
  {
    id: 'calendar.write',
    name: 'Escritura en Calendario',
    category: 'Productividad',
    risk: 'Medio',
    icon: Calendar,
    purpose: 'Crear nuevas citas, agendar reuniones y fijar recordatorios.',
    dataAccess: 'Capacidad de insertar y modificar eventos en la agenda.',
  },
  {
    id: 'camera.capture',
    name: 'Cámara y Visión Computacional',
    category: 'Sensores',
    risk: 'Alto',
    icon: Camera,
    purpose: 'Analizar lo que ve el teléfono en tiempo real con Gemini Vision.',
    dataAccess: 'Fotogramas en vivo capturados por la cámara.',
  },
  {
    id: 'device.location',
    name: 'Ubicación GPS Satelital',
    category: 'Geolocalización',
    risk: 'Medio',
    icon: MapPin,
    purpose: 'Proveer contexto local para clima, navegación y cálculo de distancias.',
    dataAccess: 'Coordenadas de latitud y longitud en tiempo real.',
  },
  {
    id: 'device.haptics',
    name: 'Retroalimentación Háptica',
    category: 'Hardware',
    risk: 'Bajo',
    icon: Vibrate,
    purpose: 'Emitir vibraciones de confirmación de órdenes de voz.',
    dataAccess: 'Motor de vibración del smartphone.',
  },
  {
    id: 'notes.manage',
    name: 'Gestión de Notas y Memoria',
    category: 'Datos',
    risk: 'Bajo',
    icon: FileText,
    purpose: 'Guardar y recordar notas dictadas por voz en el teléfono.',
    dataAccess: 'Almacenamiento local de notas rápidas.',
  },
];

export const PermissionsApp: React.FC<PermissionsAppProps> = ({
  permissions,
  onTogglePermission,
  auditLogs,
  onClearAuditLogs,
}) => {
  const [activeTab, setActiveTab] = useState<'matrix' | 'audit'>('matrix');
  const [selectedFilter, setSelectedFilter] = useState<string>('TODOS');

  const filteredCatalog = PERMISSIONS_CATALOG.filter((item) => {
    if (selectedFilter === 'TODOS') return true;
    if (selectedFilter === 'ALTO') return item.risk === 'Alto';
    if (selectedFilter === 'MEDIO') return item.risk === 'Medio';
    if (selectedFilter === 'BAJO') return item.risk === 'Bajo';
    return true;
  });

  return (
    <div className="h-full flex flex-col bg-slate-950 text-slate-200 font-sans">
      {/* Header */}
      <div className="px-4 py-3 bg-slate-900/90 border-b border-cyan-500/20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-cyan-400" />
          <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-300 font-mono">
            Stark Permission Matrix
          </h2>
        </div>

        {/* Tab switch */}
        <div className="flex bg-black/60 p-0.5 rounded-lg border border-cyan-500/30 text-xs font-mono">
          <button
            type="button"
            onClick={() => setActiveTab('matrix')}
            className={`px-3 py-1 rounded-md transition-all ${
              activeTab === 'matrix' ? 'bg-cyan-500 text-black font-bold' : 'text-slate-400'
            }`}
          >
            Permisos
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('audit')}
            className={`px-3 py-1 rounded-md transition-all flex items-center gap-1.5 ${
              activeTab === 'audit' ? 'bg-cyan-500 text-black font-bold' : 'text-slate-400'
            }`}
          >
            <Activity className="w-3 h-3" />
            Auditoría ({auditLogs.length})
          </button>
        </div>
      </div>

      {/* Main Tab: Permissions Matrix */}
      {activeTab === 'matrix' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Quick filter chips */}
          <div className="px-3 py-2 bg-slate-900/50 border-b border-slate-800 flex items-center gap-1.5 text-[11px] font-mono">
            {['TODOS', 'ALTO', 'MEDIO', 'BAJO'].map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setSelectedFilter(filter)}
                className={`px-2.5 py-0.5 rounded-md border transition-all ${
                  selectedFilter === filter
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                    : 'border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                {filter}
              </button>
            ))}
          </div>

          {/* Matrix items list */}
          <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
            {filteredCatalog.map((item) => {
              const grant = permissions[item.id];
              const isGranted = grant?.status === 'GRANTED';
              const IconComponent = item.icon;

              return (
                <div
                  key={item.id}
                  className={`p-3 rounded-xl border transition-all ${
                    isGranted
                      ? 'bg-slate-900/90 border-cyan-500/40 shadow-[0_0_15px_rgba(0,229,255,0.08)]'
                      : 'bg-slate-950 border-slate-800/80 opacity-75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div
                        className={`p-2 rounded-lg border mt-0.5 ${
                          isGranted
                            ? 'bg-cyan-950/80 border-cyan-500/40 text-cyan-400'
                            : 'bg-slate-900 border-slate-800 text-slate-500'
                        }`}
                      >
                        <IconComponent className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold text-white font-sans">{item.name}</h4>
                          <span
                            className={`text-[9px] font-mono px-1.5 py-0.2 rounded border font-semibold ${
                              item.risk === 'Alto'
                                ? 'bg-red-950/60 border-red-500/40 text-red-300'
                                : item.risk === 'Medio'
                                ? 'bg-amber-950/60 border-amber-500/40 text-amber-300'
                                : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                            }`}
                          >
                            Riesgo {item.risk}
                          </span>
                        </div>
                        <span className="text-[10px] text-cyan-400 font-mono block">
                          ID: {item.id} • {item.category}
                        </span>
                        <p className="text-[11px] text-slate-300 mt-1 leading-snug">
                          {item.purpose}
                        </p>
                        <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                          Acceso: {item.dataAccess}
                        </p>
                      </div>
                    </div>

                    {/* Permission Toggle */}
                    <button
                      type="button"
                      onClick={() => {
                        playHoloClick();
                        onTogglePermission(item.id);
                      }}
                      className={`w-12 h-6 rounded-full transition-colors relative shrink-0 cursor-pointer ${
                        isGranted ? 'bg-cyan-500' : 'bg-slate-800'
                      }`}
                    >
                      <div
                        className={`w-4 h-4 rounded-full bg-black absolute top-1 transition-transform ${
                          isGranted ? 'translate-x-7' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab: Transparent Audit Trail */}
      {activeTab === 'audit' && (
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="px-3 py-2 bg-slate-900/60 border-b border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-400 font-mono text-[11px]">
              REGISTRO CRONOLÓGICO DE ACCESO A DATOS
            </span>
            <button
              type="button"
              onClick={onClearAuditLogs}
              className="text-[11px] text-red-400 hover:text-red-300 font-mono flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" />
              Limpiar
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {auditLogs.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-xs font-mono">
                No hay registros de actividad todavía. Las llamadas a APIs del teléfono quedarán auditadas aquí en tiempo real.
              </div>
            ) : (
              auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 text-xs font-mono space-y-1"
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-slate-400">
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </span>
                    <span
                      className={`px-1.5 py-0.5 rounded font-bold ${
                        log.authorized
                          ? 'bg-cyan-950 border border-cyan-500/40 text-cyan-300'
                          : 'bg-red-950 border border-red-500/40 text-red-300'
                      }`}
                    >
                      {log.authorized ? 'AUTORIZADO' : 'BLOQUEADO'}
                    </span>
                  </div>
                  <h5 className="font-bold text-white text-xs font-sans">{log.action}</h5>
                  <p className="text-[11px] text-slate-300 font-sans">{log.details}</p>
                  <div className="flex items-center justify-between text-[9px] text-slate-400 pt-0.5 border-t border-slate-800/80">
                    <span>Permiso: {log.permissionUsed || 'Ninguno (Básico)'}</span>
                    <span>Biometría: {log.biometricScore}% Match</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
