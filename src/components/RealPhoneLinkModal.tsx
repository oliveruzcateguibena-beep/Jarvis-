import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Smartphone,
  Download,
  Copy,
  Check,
  X,
  Share2,
  Users,
  Phone,
  MessageCircle,
  MessageSquare,
  Bell,
  Vibrate,
  MapPin,
  Plus,
  Trash2,
  ExternalLink,
  CheckCircle2,
  QrCode,
  Play,
  Radio,
  Loader2,
} from 'lucide-react';
import { ContactItem } from '../types/jarvis';
import { usePWAInstall } from '../hooks/usePWAInstall';
import {
  getRealDeviceInfo,
  dialRealPhone,
  sendRealWhatsApp,
  sendRealSMS,
  shareNativeText,
  triggerHaptic,
  getRealGPSLocation,
  openRealMapsAtCoords,
  requestRealNotificationPermission,
  downloadJarvisApk,
  shareJarvisApk,
} from '../services/nativePhoneBridge';
import { playHoloClick } from '../services/audioFx';

interface RealPhoneLinkModalProps {
  isOpen: boolean;
  onClose: () => void;
  contacts: ContactItem[];
  onImportPhoneContacts: () => Promise<string>;
  onAddManualContact: (contact: Omit<ContactItem, 'id'>) => void;
  onDeleteContact: (id: string) => void;
  batteryLevel: number;
  batteryCharging: boolean;
  backgroundModeEnabled: boolean;
  backgroundSessionActive: boolean;
  onToggleBackgroundMode: () => void;
  initialTab?: 'link' | 'contacts' | 'install';
}

export const RealPhoneLinkModal: React.FC<RealPhoneLinkModalProps> = ({
  isOpen,
  onClose,
  contacts,
  onImportPhoneContacts,
  onAddManualContact,
  onDeleteContact,
  batteryLevel,
  batteryCharging,
  backgroundModeEnabled,
  backgroundSessionActive,
  onToggleBackgroundMode,
  initialTab = 'link',
}) => {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } = usePWAInstall();
  const [activeTab, setActiveTab] = useState<'link' | 'contacts' | 'install'>(initialTab);
  const [installGuideOS, setInstallGuideOS] = useState<'android' | 'ios'>(isIOS ? 'ios' : 'android');
  const [iconImgError, setIconImgError] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission | 'unsupported'>('default');

  // Quick manual contact form
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');

  // App URL & Compiled APK Info
  const deviceInfo = getRealDeviceInfo();
  const appUrl =
    typeof window !== 'undefined'
      ? window.location.origin + window.location.pathname
      : 'https://ais-pre-v4ywzzqq5mzebbi4smygaq-82821661763.us-west2.run.app';
  const [apkInfo, setApkInfo] = useState<{
    fileName: string;
    packageId: string;
    versionName: string;
    bytes: number;
    sizeFormatted: string;
    sha256: string;
    shortCode: string;
    downloadUrl: string;
  } | null>(null);
  const [apkDownloading, setApkDownloading] = useState(false);

  const handleDownloadApk = async () => {
    if (apkDownloading) return;
    playHoloClick();
    setApkDownloading(true);
    const res = await downloadJarvisApk(apkInfo?.downloadUrl || '/api/android/jarvis-assistant.apk');
    setApkDownloading(false);
    if (res.ok) {
      setStatusNotice(
        `¡Descargado ${res.fileName} (${(res.bytes / 1024).toFixed(2)} KB)! Abre el archivo en tu Android para instalar.`
      );
    } else {
      setStatusNotice(res.error || 'No se pudo descargar el archivo APK.');
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    setInstallGuideOS(isIOS ? 'ios' : 'android');
    setNotifPermission(deviceInfo.notificationPermission);
    QRCode.toDataURL(appUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: '#020617',
        light: '#ffffff',
      },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [isOpen, appUrl, initialTab, isIOS, deviceInfo.notificationPermission]);

  useEffect(() => {
    if (!isOpen || activeTab !== 'install') return;
    fetch('/api/android/package-info')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.bytes === 'number') {
          setApkInfo(data);
        }
      })
      .catch(() => {});
  }, [isOpen, activeTab]);

  if (!isOpen) return null;

  const handleCopyUrl = async () => {
    playHoloClick();
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const handleShareLink = async () => {
    playHoloClick();
    const res = await shareNativeText('J.A.R.V.I.S. — Acceso desde Teléfono', appUrl);
    setStatusNotice(
      res === 'shared'
        ? 'Enlace enviado mediante la hoja de compartir del dispositivo.'
        : 'Enlace copiado al portapapeles.'
    );
  };

  const handleEnableNotifications = async () => {
    playHoloClick();
    const result = await requestRealNotificationPermission();
    setNotifPermission(result);
    if (result === 'granted') {
      setStatusNotice('Notificaciones reales del teléfono activadas para alertas y temporizadores.');
    } else if (result === 'denied') {
      setStatusNotice('El navegador bloqueó las notificaciones. Puedes habilitarlas en Ajustes del sitio.');
    }
  };

  const handleCheckGps = async () => {
    playHoloClick();
    try {
      const coords = await getRealGPSLocation();
      setStatusNotice(`GPS real: ${coords.lat}, ${coords.lng} (±${coords.accuracy}m). Abriendo Google Maps.`);
      openRealMapsAtCoords(coords.lat, coords.lng);
    } catch {
      setStatusNotice('Autoriza el permiso de ubicación en tu navegador para leer el GPS real.');
    }
  };

  const handleSaveContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) return;
    playHoloClick();
    onAddManualContact({
      name: newName.trim(),
      phone: newPhone.trim(),
      role: 'Contacto vinculado',
      favorite: false,
    });
    setNewName('');
    setNewPhone('');
    setStatusNotice('Contacto guardado en tu dispositivo para llamadas, WhatsApp y SMS.');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md">
      <div className="w-full max-w-2xl bg-slate-950 border border-cyan-500/35 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh] text-slate-100">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-900/90 border-b border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/35 flex items-center justify-center text-cyan-400 shrink-0">
              <Smartphone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-white truncate">
                Vincular con tu Teléfono Real
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {deviceInfo.deviceLabel} · {deviceInfo.networkLabel}
                {batteryLevel >= 0 ? ` · Batería ${batteryLevel}%${batteryCharging ? ' (cargando)' : ''}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playHoloClick();
              onClose();
            }}
            className="min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            aria-label="Cerrar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 py-2 bg-slate-900/50 border-b border-slate-800 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => {
              playHoloClick();
              setActiveTab('link');
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'link'
                ? 'bg-cyan-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" />
            Vincular Dispositivo
          </button>
          <button
            type="button"
            onClick={() => {
              playHoloClick();
              setActiveTab('contacts');
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'contacts'
                ? 'bg-cyan-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Contactos Reales ({contacts.length})
          </button>
          <button
            type="button"
            onClick={() => {
              playHoloClick();
              setActiveTab('install');
            }}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'install'
                ? 'bg-cyan-500 text-slate-950'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            Instalar App
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4 text-sm">
          {statusNotice && (
            <div className="p-3 rounded-xl bg-cyan-950/50 border border-cyan-500/35 text-xs text-cyan-200 flex items-center justify-between gap-2">
              <span>{statusNotice}</span>
              <button
                type="button"
                onClick={() => setStatusNotice(null)}
                className="text-cyan-400 hover:text-white text-xs font-semibold shrink-0 cursor-pointer"
              >
                Ocultar
              </button>
            </div>
          )}

          {activeTab === 'link' && (
            <div className="space-y-4">
              {/* Connection Summary Card */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center p-4 rounded-2xl bg-slate-900/75 border border-slate-800">
                <div className="sm:col-span-5 flex flex-col items-center justify-center">
                  {qrDataUrl ? (
                    <div className="p-2.5 bg-white rounded-xl shadow-lg">
                      <img
                        src={qrDataUrl}
                        alt="Código QR para abrir J.A.R.V.I.S. en tu teléfono"
                        className="w-40 h-40 block"
                      />
                    </div>
                  ) : (
                    <div className="w-40 h-40 rounded-xl bg-slate-800 flex items-center justify-center text-xs text-slate-400">
                      Generando QR...
                    </div>
                  )}
                  <span className="mt-2 text-[11px] text-slate-400 text-center">
                    Escanea con la cámara de tu teléfono
                  </span>
                </div>

                <div className="sm:col-span-7 space-y-3">
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      {deviceInfo.isMobile
                        ? 'Estás conectado desde tu teléfono'
                        : 'Abre J.A.R.V.I.S. en tu teléfono físico'}
                    </h3>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                      {deviceInfo.isMobile
                        ? 'Las llamadas, WhatsApp, SMS, GPS, cámara y vibración se ejecutan directamente sobre el sistema de tu teléfono.'
                        : 'Escanea el QR con tu Android o iPhone para usar el micrófono, marcador telefónico, WhatsApp, SMS, cámara y contactos reales directamente en tu móvil.'}
                    </p>
                  </div>

                  {/* URL + Copy & Share */}
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-black/60 border border-slate-800 text-xs font-mono">
                    <span className="truncate flex-1 text-cyan-200">{appUrl}</span>
                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-sans font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Copiado' : 'Copiar'}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleShareLink}
                      className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      Enviar enlace a mi teléfono
                    </button>

                    {isInstallable && !isInstalled && (
                      <button
                        type="button"
                        onClick={async () => {
                          playHoloClick();
                          await install();
                        }}
                        className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-cyan-500/40 text-cyan-300 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Instalar en este dispositivo
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Real Hardware & OS Linkage Actions */}
              <div className="space-y-2">
                <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Funciones vinculadas al hardware del teléfono
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={handleEnableNotifications}
                    className="p-3 rounded-xl bg-slate-900/75 hover:bg-slate-900 border border-slate-800 hover:border-cyan-500/40 text-left space-y-1 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-cyan-300">
                      <Bell className="w-4 h-4" />
                      <span className="text-[11px] font-mono">
                        {notifPermission === 'granted'
                          ? 'Activas'
                          : notifPermission === 'denied'
                          ? 'Bloqueadas'
                          : 'Activar'}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-white">Notificaciones del teléfono</div>
                    <p className="text-[11px] text-slate-400">Alertas de temporizadores y avisos.</p>
                  </button>

                  <button
                    type="button"
                    onClick={handleCheckGps}
                    className="p-3 rounded-xl bg-slate-900/75 hover:bg-slate-900 border border-slate-800 hover:border-cyan-500/40 text-left space-y-1 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-cyan-300">
                      <MapPin className="w-4 h-4" />
                      <span className="text-[11px] font-mono">GPS Real</span>
                    </div>
                    <div className="text-xs font-semibold text-white">Ubicación y Google Maps</div>
                    <p className="text-[11px] text-slate-400">Leer coordenadas reales del dispositivo.</p>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playHoloClick();
                      triggerHaptic([80, 40, 80]);
                      setStatusNotice(
                        deviceInfo.supportsVibrate
                          ? 'Pulso háptico enviado al motor de vibración del teléfono.'
                          : 'Este navegador/equipo no expone motor de vibración física.'
                      );
                    }}
                    className="p-3 rounded-xl bg-slate-900/75 hover:bg-slate-900 border border-slate-800 hover:border-cyan-500/40 text-left space-y-1 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-cyan-300">
                      <Vibrate className="w-4 h-4" />
                      <span className="text-[11px] font-mono">Háptica</span>
                    </div>
                    <div className="text-xs font-semibold text-white">Probar Vibración</div>
                    <p className="text-[11px] text-slate-400">Confirmación física en tu móvil.</p>
                  </button>
                </div>

                {/* Background Audio, MediaSession & Timer Continuity */}
                <div className="p-3.5 rounded-xl bg-slate-900/75 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                        backgroundModeEnabled
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : 'bg-slate-800 border-slate-700 text-slate-400'
                      }`}
                    >
                      <Radio className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-white flex items-center gap-2">
                        <span>Voz y Funciones en Segundo Plano</span>
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                            backgroundSessionActive
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : backgroundModeEnabled
                              ? 'bg-cyan-500/20 text-cyan-300'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {backgroundSessionActive
                            ? 'ACTIVO'
                            : backgroundModeEnabled
                            ? 'LISTO'
                            : 'PAUSADO'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                        Mantiene la voz de J.A.R.V.I.S., controles en pantalla de bloqueo y temporizadores exactos aunque cambies de app o apagues la pantalla.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playHoloClick();
                      onToggleBackgroundMode();
                    }}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      backgroundModeEnabled
                        ? 'bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200'
                        : 'bg-cyan-500 hover:bg-cyan-400 text-slate-950'
                    }`}
                  >
                    {backgroundModeEnabled ? 'Activado' : 'Activar 2º Plano'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'contacts' && (
            <div className="space-y-4">
              {/* Native Contact Picker (Android Chrome) */}
              <div className="p-4 rounded-2xl bg-slate-900/75 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Importar desde la agenda de tu teléfono
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {deviceInfo.supportsContactPicker
                      ? 'Compatible con tu dispositivo: elige contactos reales directamente desde tu teléfono.'
                      : 'La importación automática funciona en Android Chrome/PWA; también puedes guardar tus números reales abajo.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    playHoloClick();
                    const msg = await onImportPhoneContacts();
                    setStatusNotice(msg);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-xs whitespace-nowrap shrink-0 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Users className="w-4 h-4" />
                  Importar del Teléfono
                </button>
              </div>

              {/* Add real phone contact manually */}
              <form
                onSubmit={handleSaveContact}
                className="p-4 rounded-2xl bg-slate-900/50 border border-slate-800 space-y-3"
              >
                <h4 className="text-xs font-semibold text-cyan-300 uppercase tracking-wider">
                  Añadir contacto real para comandos de voz
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Nombre (ej. Mamá, Casa, Oficina)"
                    className="sm:col-span-5 px-3 py-2 bg-black/60 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-400"
                  />
                  <input
                    type="tel"
                    required
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="Número con código (+34, +52...)"
                    className="sm:col-span-4 px-3 py-2 bg-black/60 border border-slate-700 rounded-xl text-xs text-white font-mono focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    type="submit"
                    className="sm:col-span-3 px-3 py-2 rounded-xl bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 border border-cyan-500/35 text-cyan-300 font-semibold text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Guardar
                  </button>
                </div>
              </form>

              {/* Saved Real Contacts List */}
              {contacts.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-800 rounded-2xl">
                  No hay contactos vinculados todavía. Importa desde tu teléfono o añade un número real arriba.
                </div>
              ) : (
                <div className="space-y-2">
                  {contacts.map((c) => (
                    <div
                      key={c.id}
                      className="p-3 rounded-xl bg-slate-900/75 border border-slate-800 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">{c.name}</div>
                        <div className="text-xs font-mono text-cyan-300 tabular-nums">{c.phone}</div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            playHoloClick();
                            dialRealPhone(c.phone);
                          }}
                          className="p-2 rounded-lg bg-emerald-500/15 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border border-emerald-500/30 transition-colors cursor-pointer"
                          title="Llamar desde tu teléfono"
                        >
                          <Phone className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            playHoloClick();
                            sendRealWhatsApp(c.phone, '');
                          }}
                          className="p-2 rounded-lg bg-cyan-500/15 hover:bg-cyan-500 text-cyan-300 hover:text-slate-950 border border-cyan-500/30 transition-colors cursor-pointer"
                          title="Abrir chat de WhatsApp"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            playHoloClick();
                            sendRealSMS(c.phone, '');
                          }}
                          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors cursor-pointer"
                          title="Enviar SMS"
                        >
                          <MessageSquare className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            playHoloClick();
                            onDeleteContact(c.id);
                          }}
                          className="p-2 rounded-lg text-slate-500 hover:text-red-400 transition-colors cursor-pointer"
                          title="Eliminar contacto"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'install' && (
            <div className="space-y-4 py-2 text-left">
              {/* Native PWA Direct Install Hero */}
              <div className="p-4 rounded-2xl bg-slate-900/85 border border-cyan-500/35 space-y-3">
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-slate-950 border border-cyan-500/40 flex items-center justify-center overflow-hidden shadow-lg shrink-0">
                    {!iconImgError ? (
                      <img
                        src="/pwa-192x192.png"
                        alt="J.A.R.V.I.S."
                        className="w-full h-full object-cover"
                        onError={() => setIconImgError(true)}
                      />
                    ) : (
                      <Smartphone className="w-8 h-8 text-cyan-400" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 text-center sm:text-left">
                    <h3 className="text-base font-bold text-white">
                      Instalar J.A.R.V.I.S. en tu Dispositivo
                    </h3>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                      Instala la aplicación directamente como app independiente en pantalla completa con acceso rápido desde tu pantalla de inicio.
                    </p>
                  </div>
                </div>

                {/* Exact APK Specs */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  <div className="p-2.5 rounded-xl bg-black/60 border border-slate-800">
                    <span className="text-[10px] font-mono text-slate-400 uppercase block">Peso Exacto APK</span>
                    <span className="font-mono font-bold text-cyan-300 tabular-nums">
                      {apkInfo ? `${apkInfo.sizeFormatted} (${apkInfo.bytes.toLocaleString('es-ES')} B)` : 'Cargando...'}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-black/60 border border-slate-800">
                    <span className="text-[10px] font-mono text-slate-400 uppercase block">Código / Versión</span>
                    <span className="font-mono font-bold text-emerald-300 tabular-nums">
                      v{apkInfo?.versionName || '2.5.0'} · {apkInfo?.shortCode || 'APK'}
                    </span>
                  </div>
                  <div className="col-span-2 sm:col-span-1 p-2.5 rounded-xl bg-black/60 border border-slate-800">
                    <span className="text-[10px] font-mono text-slate-400 uppercase block">Package ID</span>
                    <span className="font-mono font-semibold text-white truncate block">
                      {apkInfo?.packageId || 'com.jarvis.assistant.mobile'}
                    </span>
                  </div>
                </div>

                {apkInfo?.sha256 && (
                  <p className="text-[10px] font-mono text-slate-400 break-all">
                    SHA-256: <span className="text-cyan-300">{apkInfo.sha256}</span>
                  </p>
                )}

                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadApk}
                    disabled={apkDownloading}
                    className="flex-1 px-5 py-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-sm inline-flex items-center justify-center gap-2 shadow-lg shadow-cyan-500/25 transition-colors cursor-pointer disabled:opacity-70"
                  >
                    {apkDownloading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Download className="w-4 h-4" />
                    )}
                    <span>
                      {apkDownloading
                        ? 'Descargando APK...'
                        : `Descargar JARVIS-Assistant.apk (${apkInfo ? apkInfo.sizeFormatted : '24.55 KB'})`}
                    </span>
                  </button>

                  {isInstalled ? (
                    <div className="px-4 py-3 rounded-xl bg-emerald-950/50 border border-emerald-500/45 flex items-center gap-2 text-emerald-200 text-xs">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>Instalada</span>
                    </div>
                  ) : isInstallable ? (
                    <button
                      type="button"
                      onClick={async () => {
                        playHoloClick();
                        const ok = await install();
                        if (ok) {
                          setStatusNotice('¡J.A.R.V.I.S. instalada correctamente en tu dispositivo!');
                        }
                      }}
                      className="px-4 py-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-cyan-500/40 text-cyan-200 font-bold text-xs inline-flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      Instalar Directo
                    </button>
                  ) : null}
                </div>

                {/* Direct Public Share Link for Friends (No Auth / No 403) */}
                <div className="p-3.5 rounded-xl bg-slate-900/90 border border-cyan-500/30 space-y-2">
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className="text-cyan-300 font-bold uppercase tracking-wider">
                      Enlace Directo Público para Amigos (Sin Error 403)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={`${typeof window !== 'undefined' ? window.location.origin : ''}/JARVIS-Assistant.apk`}
                      className="flex-1 bg-black/60 border border-slate-800 rounded-lg px-3 py-2 text-xs font-mono text-cyan-200 select-all"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        playHoloClick();
                        const url = `${typeof window !== 'undefined' ? window.location.origin : ''}/JARVIS-Assistant.apk`;
                        navigator.clipboard.writeText(url).catch(() => {});
                        setStatusNotice('¡Enlace directo copiado al portapapeles! Compártelo con quien quieras sin restricciones.');
                        setTimeout(() => setStatusNotice(null), 3500);
                      }}
                      className="px-3 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs whitespace-nowrap cursor-pointer shrink-0"
                    >
                      Copiar Enlace
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Pásale este enlace a tus amigos: podrán abrirlo y descargar el instalador APK directamente sin que el sistema pida inicio de sesión ni arroje error 403.
                  </p>
                </div>
              </div>

              {/* QR & Copy Link for Phone */}
              <div className="p-4 rounded-2xl bg-slate-900/75 border border-slate-800 flex flex-col sm:flex-row items-center gap-4">
                {qrDataUrl && (
                  <div className="p-2 bg-white rounded-xl shrink-0">
                    <img src={qrDataUrl} alt="QR J.A.R.V.I.S." className="w-28 h-28 block" />
                  </div>
                )}
                <div className="flex-1 min-w-0 space-y-2 w-full">
                  <p className="text-xs font-bold text-white">Abrir directo en tu teléfono (sin Google AI Studio)</p>
                  <div className="flex items-center gap-2 p-2 rounded-xl bg-black/60 border border-slate-700 text-xs font-mono">
                    <span className="truncate flex-1 text-cyan-200">{appUrl}</span>
                    <button
                      type="button"
                      onClick={handleCopyUrl}
                      className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-sans font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Copiado' : 'Copiar'}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleShareLink}
                      className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      Enviar enlace al teléfono
                    </button>
                    {!isInIframe && (
                      <a
                        href={appUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-200 font-semibold text-xs inline-flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Abrir en pestaña nueva
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Android & iOS Guided Installation Tabs */}
              <div className="p-4 rounded-2xl bg-slate-900/65 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold text-white">Pasos de Instalación en Móvil</span>
                  <div className="flex items-center gap-1 bg-black/50 p-1 rounded-lg border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setInstallGuideOS('android')}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                        installGuideOS === 'android' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Android / PC
                    </button>
                    <button
                      type="button"
                      onClick={() => setInstallGuideOS('ios')}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                        installGuideOS === 'ios' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      iPhone / iPad
                    </button>
                  </div>
                </div>

                {installGuideOS === 'android' ? (
                  <ol className="text-xs text-slate-300 space-y-1.5 list-decimal list-inside leading-relaxed">
                    <li>
                      Escanea el código QR o envía el enlace a <strong>Google Chrome</strong> en tu teléfono Android.
                    </li>
                    <li>
                      Toca el botón <strong>Instalar aplicación</strong> (o el menú <strong>⋮ → Instalar aplicación</strong>).
                    </li>
                    <li>
                      Confirma <strong>Instalar</strong> y aparecerá el ícono de J.A.R.V.I.S. en tu menú de aplicaciones sin barra de navegador.
                    </li>
                  </ol>
                ) : (
                  <ol className="text-xs text-slate-300 space-y-1.5 list-decimal list-inside leading-relaxed">
                    <li>
                      Abre el enlace en <strong>Safari</strong> en tu iPhone o iPad.
                    </li>
                    <li>
                      Toca el botón <strong>Compartir</strong> en la barra inferior.
                    </li>
                    <li>
                      Toca <strong>Añadir a pantalla de inicio</strong> y luego <strong>Añadir</strong>.
                    </li>
                  </ol>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
