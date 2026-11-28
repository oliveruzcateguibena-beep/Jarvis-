import React, { useState } from 'react';
import {
  Bell,
  Volume2,
  VolumeX,
  Sparkles,
  Trash2,
  Copy,
  Check,
  Smartphone,
  MessageCircle,
  Loader2,
  Link2,
  Download,
  RefreshCw,
} from 'lucide-react';
import { PhoneNotificationItem } from '../../types/jarvis';
import {
  hasNativeAndroidNotificationBridge,
  isNativeNotificationAccessGranted,
  openNativeNotificationSettings,
} from '../../services/phoneNotifications';
import { copyToClipboard, sendRealWhatsApp } from '../../services/nativePhoneBridge';
import { playHoloClick } from '../../services/audioFx';

interface NotificationsAppProps {
  deviceId: string;
  notifications: PhoneNotificationItem[];
  autoReadAloud: boolean;
  onToggleAutoReadAloud: () => void;
  streamState: 'connected' | 'reconnecting';
  isAnalyzing: boolean;
  briefingText: string | null;
  onAnalyzeAll: () => Promise<void>;
  onReadSingle: (item: PhoneNotificationItem) => void;
  onMarkAllRead: () => void;
  onDeleteOne: (id: string) => void;
  onClearAll: () => void;
  onRefreshFromServer: () => Promise<void>;
  onOpenApkInstaller: () => void;
}

export const NotificationsApp: React.FC<NotificationsAppProps> = ({
  deviceId,
  notifications,
  autoReadAloud,
  onToggleAutoReadAloud,
  streamState,
  isAnalyzing,
  briefingText,
  onAnalyzeAll,
  onReadSingle,
  onMarkAllRead,
  onDeleteOne,
  onClearAll,
  onRefreshFromServer,
  onOpenApkInstaller,
}) => {
  const [showLinkSetup, setShowLinkSetup] = useState(notifications.length === 0);
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  const hasAndroidBridge = hasNativeAndroidNotificationBridge();
  const androidAccessGranted = hasAndroidBridge ? isNativeNotificationAccessGranted() : false;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const webhookUrl = `${origin}/api/phone/notifications?deviceId=${encodeURIComponent(deviceId)}`;
  const jsonTemplate = JSON.stringify(
    {
      deviceId,
      appName: '{app_name}',
      title: '{not_title}',
      body: '{not_text}',
    },
    null,
    2
  );

  const unreadCount = notifications.filter((n) => !n.read).length;
  const urgentCount = notifications.filter((n) => n.priority === 'alta').length;

  return (
    <div className="h-full flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      {/* Header Toolbar */}
      <div className="px-4 py-3 bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Bell className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>Notificaciones del Teléfono</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
            {streamState === 'connected' ? 'Enlace en tiempo real activo' : 'Reconectando enlace'} ·{' '}
            {notifications.length} recibidas · {unreadCount} sin leer · {urgentCount} urgentes
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => {
              playHoloClick();
              onToggleAutoReadAloud();
            }}
            className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold border flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              autoReadAloud
                ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-cyan-500/40'
            }`}
          >
            {autoReadAloud ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{autoReadAloud ? 'Lectura Auto: ON' : 'Lectura Auto: OFF'}</span>
          </button>

          <button
            type="button"
            disabled={isAnalyzing}
            onClick={() => {
              playHoloClick();
              onAnalyzeAll();
            }}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 border border-cyan-500/35 text-cyan-200 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 transition-colors"
          >
            {isAnalyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>Analizar y Leer</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playHoloClick();
              setShowLinkSetup((v) => !v);
            }}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5 text-cyan-400" />
            <span>Vincular Móvil</span>
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
        {/* AI Executive Briefing */}
        {briefingText && (
          <div className="p-3.5 rounded-2xl bg-cyan-950/35 border border-cyan-500/35 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs font-semibold text-cyan-300">
              <span>Resumen e Importancia Real (IA)</span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={onMarkAllRead}
                  className="text-xs text-slate-300 hover:text-white underline cursor-pointer whitespace-nowrap"
                >
                  Marcar leídas
                </button>
              )}
            </div>
            <p className="text-sm text-slate-100 leading-relaxed">{briefingText}</p>
          </div>
        )}

        {/* Real Device Connection Setup (APK NotificationListenerService + Real-Time Webhook) */}
        {showLinkSetup && (
          <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-cyan-400 shrink-0" />
                <h3 className="text-sm font-bold text-white">
                  Recepción Real desde tu Teléfono
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  playHoloClick();
                  onRefreshFromServer();
                }}
                className="min-h-[36px] px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-cyan-300 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Sincronizar
              </button>
            </div>

            {hasAndroidBridge ? (
              <div className="p-3 rounded-xl bg-black/50 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5 min-w-0">
                  <p className="text-xs font-semibold text-white">
                    Servicio Nativo Android ({androidAccessGranted ? 'Autorizado y Activo' : 'Pendiente de activar en Ajustes'})
                  </p>
                  <p className="text-xs text-slate-400">
                    Lee notificaciones reales de WhatsApp, llamadas, bancos, SMS y otras apps directamente desde Android.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openNativeNotificationSettings()}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {androidAccessGranted ? 'Ajustes de Notificaciones' : 'Activar Lectura en Android'}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-black/45 border border-slate-800 space-y-2 flex flex-col justify-between">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-white">
                      Opción 1 · App Android Nativa (.apk)
                    </p>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      El paquete Android incluye el servicio nativo <span className="font-mono text-cyan-300">NotificationListenerService</span> para capturar notificaciones reales del sistema.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenApkInstaller}
                    className="min-h-[44px] w-full px-3 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    Instalar APK con Lector Real
                  </button>
                </div>

                <div className="p-3 rounded-xl bg-black/45 border border-slate-800 space-y-2">
                  <p className="text-xs font-semibold text-white">
                    Opción 2 · Reenvío en Vivo (MacroDroid / Tasker / iOS Atajos)
                  </p>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Configura un POST en tiempo real desde tu teléfono al detectar notificaciones hacia tu canal único:
                  </p>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      readOnly
                      value={webhookUrl}
                      className="flex-1 min-w-0 px-2.5 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono text-cyan-200"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        if (await copyToClipboard(webhookUrl)) {
                          setCopiedWebhook(true);
                          setTimeout(() => setCopiedWebhook(false), 1800);
                        }
                      }}
                      className="min-h-[40px] px-3 py-2 rounded-lg bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 text-cyan-300 text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedWebhook ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedWebhook ? 'Copiado' : 'URL'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (await copyToClipboard(jsonTemplate)) {
                          setCopiedJson(true);
                          setTimeout(() => setCopiedJson(false), 1800);
                        }
                      }}
                      className="min-h-[40px] px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedJson ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      JSON
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Real Feed */}
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
            Bandeja en Tiempo Real
          </h3>
          {notifications.length > 0 && (
            <button
              type="button"
              onClick={() => {
                playHoloClick();
                onClearAll();
              }}
              className="text-xs text-slate-400 hover:text-red-300 flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Limpiar todo
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="p-6 rounded-2xl border border-dashed border-slate-800 text-center space-y-2">
            <Bell className="w-8 h-8 text-slate-600 mx-auto" />
            <p className="text-sm font-semibold text-slate-200">
              Esperando notificaciones reales de tu teléfono
            </p>
            <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
              No se muestran datos simulados. En cuanto tu teléfono reciba una notificación mediante el APK Android o el enlace webhook, J.A.R.V.I.S. la analizará y leerá en voz alta al instante.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {notifications.map((item) => {
              const timeStr = new Date(item.timestamp).toLocaleTimeString('es-ES', {
                hour: '2-digit',
                minute: '2-digit',
              });
              const priorityLabel =
                item.priority === 'alta'
                  ? 'Prioridad Alta'
                  : item.priority === 'baja'
                  ? 'Prioridad Baja'
                  : 'Prioridad Media';

              return (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-2xl border transition-colors space-y-2 ${
                    item.priority === 'alta'
                      ? 'bg-red-950/20 border-red-500/35'
                      : 'bg-slate-900/75 border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-xs text-slate-400 flex-wrap">
                        <span className="font-semibold text-cyan-300">{item.appName}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={
                            item.priority === 'alta'
                              ? 'text-red-300 font-semibold'
                              : item.priority === 'baja'
                              ? 'text-slate-400'
                              : 'text-amber-300'
                          }
                        >
                          {priorityLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{timeStr}</span>
                      </div>
                      <h4 className="text-sm font-bold text-white truncate">{item.title}</h4>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          playHoloClick();
                          onReadSingle(item);
                        }}
                        className="min-w-[38px] min-h-[38px] px-2.5 rounded-xl bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 text-cyan-300 text-xs font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer"
                        title="Leer y analizar en voz alta"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Leer</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteOne(item.id)}
                        className="min-w-[38px] min-h-[38px] rounded-xl text-slate-400 hover:text-red-300 hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                        aria-label="Eliminar notificación"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {item.body && (
                    <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
                      {item.body}
                    </p>
                  )}

                  {item.aiSummary && (
                    <div className="pt-1.5 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <p className="text-cyan-200/90 flex-1 min-w-0">
                        Análisis: {item.aiSummary}
                      </p>
                      {item.suggestedReply && (
                        <button
                          type="button"
                          onClick={() => sendRealWhatsApp('', item.suggestedReply || '')}
                          className="min-h-[36px] px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 hover:text-slate-950 border border-emerald-500/35 text-emerald-300 text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          Responder Sugerencia
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
