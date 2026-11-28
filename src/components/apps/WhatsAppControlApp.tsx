import React, { useState } from 'react';
import {
  MessageCircle,
  Send,
  Flashlight,
  Volume2,
  VolumeX,
  Sun,
  Wifi,
  Bluetooth,
  Settings,
  Smartphone,
  Bot,
  Volume1,
  Vibrate,
  ShieldCheck,
  Download,
  Check,
  XCircle,
  Clock,
  Sparkles,
  ExternalLink,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  ContactItem,
  DeviceControlActionType,
  DeviceControlState,
  PhoneNotificationItem,
  WhatsAppAutomationConfig,
  WhatsAppAutoReplyLog,
} from '../../types/jarvis';
import { isWhatsAppNotification } from '../../services/whatsappAutomation';
import { playHoloClick } from '../../services/audioFx';

interface WhatsAppControlAppProps {
  deviceControlState: DeviceControlState;
  onDeviceControl: (action: DeviceControlActionType, value?: number, appName?: string) => Promise<string>;
  contacts: ContactItem[];
  notifications: PhoneNotificationItem[];
  waConfig: WhatsAppAutomationConfig;
  waLogs: WhatsAppAutoReplyLog[];
  onUpdateWaConfig: (next: WhatsAppAutomationConfig) => void;
  onSendManualWhatsApp: (phone: string, text: string) => void;
  onReplyToIncomingWhatsApp: (item: PhoneNotificationItem, replyText: string) => Promise<void>;
  onReadSingleNotification: (item: PhoneNotificationItem) => void;
  onClearWaLogs: () => void;
  onOpenApkInstaller: () => void;
  onOpenOverlayComposer?: (draft?: { contactName?: string; phone?: string; text?: string; incomingNotification?: PhoneNotificationItem }) => void;
}

export const WhatsAppControlApp: React.FC<WhatsAppControlAppProps> = ({
  deviceControlState,
  onDeviceControl,
  contacts,
  notifications,
  waConfig,
  waLogs,
  onUpdateWaConfig,
  onSendManualWhatsApp,
  onReplyToIncomingWhatsApp,
  onReadSingleNotification,
  onClearWaLogs,
  onOpenApkInstaller,
  onOpenOverlayComposer,
}) => {
  const [section, setSection] = useState<'whatsapp' | 'device' | 'rules'>('whatsapp');
  const [selectedPhone, setSelectedPhone] = useState('');
  const [customPhone, setCustomPhone] = useState('');
  const [composerText, setComposerText] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyBusyId, setReplyBusyId] = useState<string | null>(null);
  const [hardwareStatusMsg, setHardwareStatusMsg] = useState<string | null>(null);
  const [newRuleKeywords, setNewRuleKeywords] = useState('');
  const [newRuleReply, setNewRuleReply] = useState('');

  const whatsappMessages = notifications.filter(isWhatsAppNotification);

  const handleControlClick = async (
    action: DeviceControlActionType,
    value?: number,
    appName?: string
  ) => {
    playHoloClick();
    const feedback = await onDeviceControl(action, value, appName);
    setHardwareStatusMsg(feedback);
  };

  const handleComposeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetPhone = customPhone.trim() || selectedPhone.trim();
    if (!composerText.trim()) return;
    playHoloClick();
    onSendManualWhatsApp(targetPhone, composerText.trim());
    setComposerText('');
  };

  const handleQuickReply = async (item: PhoneNotificationItem) => {
    const draft = (replyDrafts[item.id] ?? item.suggestedReply ?? '').trim();
    if (!draft) return;
    setReplyBusyId(item.id);
    try {
      await onReplyToIncomingWhatsApp(item, draft);
      setReplyDrafts((prev) => ({ ...prev, [item.id]: '' }));
    } finally {
      setReplyBusyId(null);
    }
  };

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    const kws = newRuleKeywords
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    if (kws.length === 0 || !newRuleReply.trim()) return;
    playHoloClick();
    onUpdateWaConfig({
      ...waConfig,
      rules: [
        {
          id: `rule-${Date.now()}`,
          label: kws.slice(0, 2).join(' / '),
          keywords: kws,
          reply: newRuleReply.trim(),
          enabled: true,
        },
        ...waConfig.rules,
      ],
    });
    setNewRuleKeywords('');
    setNewRuleReply('');
  };

  return (
    <div className="h-full flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      {/* Top Bar */}
      <div className="px-4 py-3 bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>WhatsApp Automático y Control del Dispositivo</span>
          </h2>
          <p className="text-xs text-slate-400 truncate mt-0.5">
            {deviceControlState.hasNativeApkBridge
              ? 'Puente APK Android activo · Control físico y respuesta en segundo plano listos'
              : 'Modo Web/PWA · Instala el APK Android para responder WhatsApp silenciosamente en 2º plano'}
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {onOpenOverlayComposer && (
            <button
              type="button"
              onClick={() => {
                playHoloClick();
                onOpenOverlayComposer();
              }}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Redactar en Superposición</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              playHoloClick();
              onUpdateWaConfig({ ...waConfig, enabled: !waConfig.enabled });
            }}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border cursor-pointer transition-colors ${
              waConfig.enabled
                ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>Auto-Respuesta: {waConfig.enabled ? 'ON' : 'OFF'}</span>
          </button>

          {!deviceControlState.hasNativeApkBridge && (
            <button
              type="button"
              onClick={() => {
                playHoloClick();
                onOpenApkInstaller();
              }}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-500/40 text-cyan-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>APK Nativo</span>
            </button>
          )}
        </div>
      </div>

      {/* Section Switcher */}
      <div className="px-4 py-2 bg-slate-900/50 border-b border-slate-800 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
        <button
          type="button"
          onClick={() => {
            playHoloClick();
            setSection('whatsapp');
          }}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
            section === 'whatsapp'
              ? 'bg-emerald-500 text-slate-950'
              : 'bg-slate-900 text-slate-300 border border-slate-800 hover:text-white'
          }`}
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>WhatsApp Real ({whatsappMessages.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            playHoloClick();
            setSection('device');
          }}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
            section === 'device'
              ? 'bg-cyan-500 text-slate-950'
              : 'bg-slate-900 text-slate-300 border border-slate-800 hover:text-white'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>Control del Teléfono</span>
        </button>

        <button
          type="button"
          onClick={() => {
            playHoloClick();
            setSection('rules');
          }}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
            section === 'rules'
              ? 'bg-cyan-500 text-slate-950'
              : 'bg-slate-900 text-slate-300 border border-slate-800 hover:text-white'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Reglas Básicas ({waConfig.rules.length})</span>
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
        {section === 'device' && (
          <div className="space-y-4 max-w-3xl">
            {hardwareStatusMsg && (
              <div className="p-3 rounded-xl bg-cyan-950/50 border border-cyan-500/35 text-xs text-cyan-100">
                {hardwareStatusMsg}
              </div>
            )}

            {/* Quick Hardware Controls */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={() => handleControlClick('flashlight_toggle')}
                className={`p-3.5 rounded-2xl border text-left space-y-1.5 cursor-pointer transition-colors ${
                  deviceControlState.flashlightOn
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-200'
                }`}
              >
                <Flashlight className="w-5 h-5" />
                <div className="text-xs font-bold">
                  Linterna {deviceControlState.flashlightOn ? 'Encendida' : 'Apagada'}
                </div>
              </button>

              <button
                type="button"
                onClick={() =>
                  handleControlClick(deviceControlState.muted ? 'volume_unmute' : 'volume_mute')
                }
                className={`p-3.5 rounded-2xl border text-left space-y-1.5 cursor-pointer transition-colors ${
                  deviceControlState.muted
                    ? 'bg-red-500/20 border-red-400 text-red-200'
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-200'
                }`}
              >
                {deviceControlState.muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5 text-cyan-400" />}
                <div className="text-xs font-bold">
                  {deviceControlState.muted ? 'Silenciado' : 'Audio Activo'}
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleControlClick('wakelock_toggle')}
                className={`p-3.5 rounded-2xl border text-left space-y-1.5 cursor-pointer transition-colors ${
                  deviceControlState.wakeLockActive
                    ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-200'
                }`}
              >
                <Smartphone className="w-5 h-5" />
                <div className="text-xs font-bold">
                  Pantalla Activa: {deviceControlState.wakeLockActive ? 'ON' : 'OFF'}
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
                    navigator.vibrate([80, 40, 80]);
                  }
                  setHardwareStatusMsg('Pulso háptico enviado al motor de vibración.');
                }}
                className="p-3.5 rounded-2xl border bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-200 text-left space-y-1.5 cursor-pointer"
              >
                <Vibrate className="w-5 h-5 text-cyan-400" />
                <div className="text-xs font-bold">Probar Vibración</div>
              </button>
            </div>

            {/* Volume & Brightness Sliders */}
            <div className="p-4 rounded-2xl bg-slate-900/75 border border-slate-800 space-y-4">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                    <Volume1 className="w-4 h-4 text-cyan-400" />
                    Volumen del Teléfono / Voz Jarvis
                  </span>
                  <span className="font-mono text-cyan-300 tabular-nums">
                    {deviceControlState.muted ? '0%' : `${deviceControlState.volumePercent}%`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={deviceControlState.muted ? 0 : deviceControlState.volumePercent}
                  onChange={(e) => handleControlClick('volume_set', Number(e.target.value))}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200 flex items-center gap-1.5">
                    <Sun className="w-4 h-4 text-amber-400" />
                    Brillo de Pantalla
                  </span>
                  <span className="font-mono text-amber-300 tabular-nums">
                    {deviceControlState.brightnessPercent}%
                  </span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={100}
                  value={deviceControlState.brightnessPercent}
                  onChange={(e) => handleControlClick('brightness_set', Number(e.target.value))}
                  className="w-full accent-amber-400 cursor-pointer"
                />
              </div>
            </div>

            {/* System Settings & Installed Apps Launchers */}
            <div className="p-4 rounded-2xl bg-slate-900/75 border border-slate-800 space-y-3">
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                Paneles del Sistema y Aplicaciones del Teléfono
              </h3>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleControlClick('open_wifi_settings')}
                  className="px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs text-cyan-300 flex items-center gap-1.5 cursor-pointer"
                >
                  <Wifi className="w-3.5 h-3.5" />
                  Wi-Fi
                </button>
                <button
                  type="button"
                  onClick={() => handleControlClick('open_bluetooth_settings')}
                  className="px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs text-cyan-300 flex items-center gap-1.5 cursor-pointer"
                >
                  <Bluetooth className="w-3.5 h-3.5" />
                  Bluetooth
                </button>
                <button
                  type="button"
                  onClick={() => handleControlClick('open_sound_settings')}
                  className="px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Sonido
                </button>
                <button
                  type="button"
                  onClick={() => handleControlClick('open_display_settings')}
                  className="px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <Sun className="w-3.5 h-3.5" />
                  Pantalla
                </button>
                <button
                  type="button"
                  onClick={() => handleControlClick('open_device_settings')}
                  className="px-3 py-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5" />
                  Ajustes Android
                </button>
                <button
                  type="button"
                  onClick={() => handleControlClick('launch_app', undefined, 'whatsapp')}
                  className="px-3 py-2 rounded-xl bg-emerald-950/60 hover:bg-emerald-900/60 border border-emerald-500/40 text-xs text-emerald-300 flex items-center gap-1.5 cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Abrir WhatsApp
                </button>
              </div>
            </div>
          </div>
        )}

        {section === 'whatsapp' && (
          <div className="space-y-4">
            {/* Send Real WhatsApp Form */}
            <form
              onSubmit={handleComposeSubmit}
              className="p-4 rounded-2xl bg-slate-900/80 border border-emerald-500/30 space-y-3"
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h3 className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                  <Send className="w-3.5 h-3.5" />
                  Enviar WhatsApp Real
                </h3>
                <span className="text-[11px] text-slate-400">
                  Usa contacto importado o número con prefijo internacional
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  value={selectedPhone}
                  onChange={(e) => setSelectedPhone(e.target.value)}
                  className="min-h-[40px] px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-emerald-400"
                >
                  <option value="">-- Elegir contacto ({contacts.length}) --</option>
                  {contacts.map((c) => (
                    <option key={c.id} value={c.phone}>
                      {c.name} ({c.phone})
                    </option>
                  ))}
                </select>
                <input
                  type="tel"
                  value={customPhone}
                  onChange={(e) => setCustomPhone(e.target.value)}
                  placeholder="O escribe número (ej. +34600112233)"
                  className="min-h-[40px] px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={composerText}
                  onChange={(e) => setComposerText(e.target.value)}
                  placeholder="Escribe el mensaje real a enviar por WhatsApp..."
                  className="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                />
                <button
                  type="submit"
                  className="min-h-[40px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Enviar</span>
                </button>
              </div>
            </form>

            {/* Real Incoming WhatsApp Messages Feed */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Mensajes Entrantes Reales de WhatsApp
                </h3>
                <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={waConfig.skipGroups}
                    onChange={(e) =>
                      onUpdateWaConfig({ ...waConfig, skipGroups: e.target.checked })
                    }
                    className="accent-emerald-400"
                  />
                  Omitir grupos en auto-respuesta
                </label>
              </div>

              {whatsappMessages.length === 0 ? (
                <div className="p-6 rounded-2xl border border-dashed border-slate-800 text-center space-y-2">
                  <MessageCircle className="w-7 h-7 text-slate-600 mx-auto" />
                  <p className="text-sm font-semibold text-slate-200">
                    Sin mensajes reales de WhatsApp recibidos todavía
                  </p>
                  <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                    Cuando llegue un WhatsApp real a tu teléfono con el puente Android activo, aparecerá aquí y J.A.R.V.I.S. lo leerá y responderá automáticamente si es básico.
                  </p>
                </div>
              ) : (
                whatsappMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className="p-3.5 rounded-2xl bg-slate-900/75 border border-slate-800 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs text-emerald-300 font-semibold flex-wrap">
                          <span>{msg.title}</span>
                          {msg.isGroup && <span className="text-slate-400">· Grupo</span>}
                          {msg.canAutoReply && (
                            <span className="text-cyan-300 font-mono">· Respuesta rápida lista</span>
                          )}
                        </div>
                        <p className="text-sm text-slate-100 mt-1">{msg.body}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onReadSingleNotification(msg)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 text-cyan-300 text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        Leer
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={replyDrafts[msg.id] ?? msg.suggestedReply ?? ''}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({ ...prev, [msg.id]: e.target.value }))
                        }
                        placeholder="Responder a este chat de WhatsApp..."
                        className="flex-1 min-w-0 min-h-[36px] px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                      />
                      {onOpenOverlayComposer && (
                        <button
                          type="button"
                          onClick={() => {
                            playHoloClick();
                            onOpenOverlayComposer({
                              contactName: msg.title,
                              text: (replyDrafts[msg.id] ?? msg.suggestedReply ?? '').trim(),
                              incomingNotification: msg,
                            });
                          }}
                          className="min-h-[36px] px-2.5 rounded-xl bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 text-cyan-300 border border-cyan-500/35 text-xs font-semibold whitespace-nowrap cursor-pointer"
                          title="Abrir en superposición"
                        >
                          Superponer
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={replyBusyId === msg.id}
                        onClick={() => handleQuickReply(msg)}
                        className="min-h-[36px] px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs whitespace-nowrap cursor-pointer disabled:opacity-50"
                      >
                        {replyBusyId === msg.id ? 'Enviando...' : 'Responder'}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Auto-Reply Activity Log */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                  Historial de Respuestas Automáticas ({waLogs.length})
                </h3>
                {waLogs.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearWaLogs}
                    className="text-xs text-slate-400 hover:text-red-300 flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Limpiar
                  </button>
                )}
              </div>
              {waLogs.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Aún no hay respuestas automáticas ejecutadas en esta sesión.
                </p>
              ) : (
                <div className="space-y-2">
                  {waLogs.slice(0, 12).map((log) => (
                    <div
                      key={log.id}
                      className="p-3 rounded-xl bg-slate-900/60 border border-slate-800 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-white flex items-center gap-1.5">
                          {log.status === 'sent_native' || log.status === 'queued_apk' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : log.status === 'skipped_complex' || log.status === 'skipped_group' ? (
                            <XCircle className="w-3.5 h-3.5 text-amber-400" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 text-cyan-400" />
                          )}
                          {log.senderName}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                          {new Date(log.timestamp).toLocaleTimeString('es-ES', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="text-slate-400">Recibido: "{log.incomingText}"</p>
                      {log.replyText && (
                        <p className="text-emerald-300 font-medium">Respuesta: "{log.replyText}"</p>
                      )}
                      <p className="text-[11px] text-slate-500">{log.reason}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {section === 'rules' && (
          <div className="space-y-4 max-w-3xl">
            <div className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  Configuración de Respuestas Básicas
                </span>
                <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={waConfig.useAiClassification}
                    onChange={(e) =>
                      onUpdateWaConfig({ ...waConfig, useAiClassification: e.target.checked })
                    }
                    className="accent-cyan-400"
                  />
                  Usar IA gratuita para mensajes no listados
                </label>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-slate-400 block">
                  Nota cuando estés ocupado (usada por la IA si no coincide una regla exacta):
                </label>
                <input
                  type="text"
                  value={waConfig.busyStatusNote}
                  onChange={(e) =>
                    onUpdateWaConfig({ ...waConfig, busyStatusNote: e.target.value })
                  }
                  className="w-full min-h-[38px] px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <form
              onSubmit={handleAddRule}
              className="p-4 rounded-2xl bg-slate-900/80 border border-cyan-500/25 space-y-2.5"
            >
              <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                <Plus className="w-3.5 h-3.5 text-cyan-400" />
                Añadir Regla Rápida Sin Coste de IA
              </h4>
              <input
                type="text"
                value={newRuleKeywords}
                onChange={(e) => setNewRuleKeywords(e.target.value)}
                placeholder="Palabras clave separadas por coma (ej. precio, horario, dirección)"
                className="w-full min-h-[38px] px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
              />
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={newRuleReply}
                  onChange={(e) => setNewRuleReply(e.target.value)}
                  placeholder="Respuesta automática exacta..."
                  className="flex-1 min-w-0 min-h-[38px] px-3 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                />
                <button
                  type="submit"
                  className="min-h-[38px] px-4 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold whitespace-nowrap cursor-pointer"
                >
                  Guardar
                </button>
              </div>
            </form>

            <div className="space-y-2">
              {waConfig.rules.map((rule) => (
                <div
                  key={rule.id}
                  className="p-3.5 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-white">{rule.label}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateWaConfig({
                            ...waConfig,
                            rules: waConfig.rules.map((r) =>
                              r.id === rule.id ? { ...r, enabled: !r.enabled } : r
                            ),
                          })
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                          rule.enabled
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {rule.enabled ? 'Activa' : 'Pausada'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateWaConfig({
                            ...waConfig,
                            rules: waConfig.rules.filter((r) => r.id !== rule.id),
                          })
                        }
                        className="p-1 text-slate-400 hover:text-red-400 cursor-pointer"
                        aria-label="Eliminar regla"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  <p className="text-[11px] text-cyan-300 font-mono">
                    Disparadores: {rule.keywords.join(', ')}
                  </p>
                  <p className="text-xs text-slate-300">Responderá: "{rule.reply}"</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
