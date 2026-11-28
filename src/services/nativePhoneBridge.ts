// Native Smartphone Hardware & OS Bridge for J.A.R.V.I.S.
// Connects voice/AI commands to actual physical smartphone hardware and OS intents.

import { ContactItem, ChatMessageEntry } from '../types/jarvis';

let screenWakeLock: any = null;

function triggerLinkIntent(href: string, externalTab = false) {
  if (typeof document === 'undefined') return;
  try {
    const a = document.createElement('a');
    a.href = href;
    if (externalTab) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    } else if (href.startsWith('tel:') || href.startsWith('sms:') || href.startsWith('mailto:')) {
      // Allow mobile OS Phone/SMS dialer intents to break cleanly out of embedded iframes
      a.target = '_top';
    }
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      try {
        document.body.removeChild(a);
      } catch {}
    }, 100);
  } catch (e) {
    console.warn('Intent launch skipped:', e);
  }
}

export function cleanPhoneNumber(raw: string): string {
  return raw.replace(/[^\d+]/g, '');
}

// 1. Real Phone Dialer (opens native Android/iOS Phone app on mobile)
export function dialRealPhone(phoneNumber: string) {
  const cleaned = cleanPhoneNumber(phoneNumber);
  if (!cleaned) return;
  triggerHaptic([60, 40, 60]);
  triggerLinkIntent(`tel:${cleaned}`, false);
}

// 2. Real SMS Composer
export function sendRealSMS(phoneNumber: string, body = '') {
  const cleaned = cleanPhoneNumber(phoneNumber);
  const encodedBody = encodeURIComponent(body);
  triggerHaptic([50]);
  triggerLinkIntent(`sms:${cleaned}${body ? `?body=${encodedBody}` : ''}`, false);
}

// 3. Real WhatsApp Chat Intent
export function sendRealWhatsApp(phoneNumber: string, text = '') {
  const cleaned = cleanPhoneNumber(phoneNumber).replace(/^\+/, '');
  const encodedText = encodeURIComponent(text);
  triggerHaptic([40, 30, 40]);
  const url = cleaned
    ? `https://wa.me/${cleaned}${text ? `?text=${encodedText}` : ''}`
    : `https://wa.me/?text=${encodedText}`;
  triggerLinkIntent(url, true);
}

// 4. Real Google Maps Navigation / Search
export function openRealMaps(queryOrCoords: string) {
  const q = encodeURIComponent(queryOrCoords.trim());
  triggerHaptic([40]);
  triggerLinkIntent(`https://www.google.com/maps/search/?api=1&query=${q}`, true);
}

// 5. Real YouTube / Spotify / Google Search Launchers
export function openRealMediaOrSearch(platform: 'google' | 'youtube' | 'spotify', query: string) {
  const q = encodeURIComponent(query.trim());
  triggerHaptic([35]);
  if (platform === 'youtube') {
    triggerLinkIntent(`https://www.youtube.com/results?search_query=${q}`, true);
  } else if (platform === 'spotify') {
    triggerLinkIntent(`https://open.spotify.com/search/${q}`, true);
  } else {
    triggerLinkIntent(`https://www.google.com/search?q=${q}`, true);
  }
}

// 6. Real Google Maps at GPS Coordinates
export function openRealMapsAtCoords(lat: number, lng: number) {
  triggerHaptic([40]);
  triggerLinkIntent(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`, true);
}

// 7. Real Physical Haptic Vibration
export function triggerHaptic(pattern: number | number[] = [50]) {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {}
  }
}

// 8. Real Smartphone Battery Telemetry
export interface BatteryTelemetry {
  level: number;
  charging: boolean;
  supported: boolean;
}

export async function subscribeBatteryTelemetry(
  onUpdate: (info: BatteryTelemetry) => void
): Promise<() => void> {
  if (typeof navigator === 'undefined' || typeof (navigator as any).getBattery !== 'function') {
    onUpdate({ level: -1, charging: false, supported: false });
    return () => {};
  }

  try {
    const battery = await (navigator as any).getBattery();
    const emit = () => {
      onUpdate({
        level: Math.round(battery.level * 100),
        charging: Boolean(battery.charging),
        supported: true,
      });
    };
    emit();
    battery.addEventListener('levelchange', emit);
    battery.addEventListener('chargingchange', emit);
    return () => {
      battery.removeEventListener('levelchange', emit);
      battery.removeEventListener('chargingchange', emit);
    };
  } catch {
    onUpdate({ level: -1, charging: false, supported: false });
    return () => {};
  }
}

export interface RealDeviceInfo {
  deviceLabel: string;
  isMobile: boolean;
  isAndroid: boolean;
  isIOS: boolean;
  isStandalone: boolean;
  online: boolean;
  networkLabel: string;
  supportsContactPicker: boolean;
  supportsShare: boolean;
  supportsVibrate: boolean;
  supportsNotifications: boolean;
  notificationPermission: NotificationPermission | 'unsupported';
}

export function getRealDeviceInfo(): RealDeviceInfo {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      deviceLabel: 'Dispositivo',
      isMobile: false,
      isAndroid: false,
      isIOS: false,
      isStandalone: false,
      online: true,
      networkLabel: 'Red local',
      supportsContactPicker: false,
      supportsShare: false,
      supportsVibrate: false,
      supportsNotifications: false,
      notificationPermission: 'unsupported',
    };
  }

  const ua = navigator.userAgent || '';
  const isAndroid = /Android/i.test(ua);
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isMobile = isAndroid || isIOS || /Mobile/i.test(ua);
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (navigator as any).standalone === true;

  let deviceLabel = 'Navegador Escritorio';
  if (isAndroid) deviceLabel = isStandalone ? 'Android (App Instalada)' : 'Teléfono Android';
  else if (isIOS) deviceLabel = isStandalone ? 'iPhone / iOS (App)' : 'iPhone / iPad';
  else if (/Windows/i.test(ua)) deviceLabel = 'PC Windows';
  else if (/Macintosh|Mac OS/i.test(ua)) deviceLabel = 'Mac';
  else if (/Linux/i.test(ua)) deviceLabel = 'Linux';

  const conn = (navigator as any).connection;
  const effectiveType = conn?.effectiveType ? String(conn.effectiveType).toUpperCase() : '';
  const netType = conn?.type ? String(conn.type).toUpperCase() : '';
  const networkLabel = navigator.onLine
    ? [netType, effectiveType].filter(Boolean).join(' ') || 'En línea'
    : 'Sin conexión';

  const supportsNotifications = 'Notification' in window;
  const notificationPermission: NotificationPermission | 'unsupported' = supportsNotifications
    ? Notification.permission
    : 'unsupported';

  return {
    deviceLabel,
    isMobile,
    isAndroid,
    isIOS,
    isStandalone,
    online: navigator.onLine,
    networkLabel,
    supportsContactPicker: isContactPickerSupported(),
    supportsShare: typeof navigator.share === 'function',
    supportsVibrate: 'vibrate' in navigator,
    supportsNotifications,
    notificationPermission,
  };
}

export async function requestRealNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export async function sendRealPhoneNotification(title: string, body: string) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  try {
    if ('serviceWorker' in navigator) {
      const reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 500)),
      ]);
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          tag: `jarvis-${Date.now()}`,
        });
        return;
      }
    }
  } catch {}

  try {
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
    });
  } catch {}
}

// 9. Real Geolocation GPS Coordinates
export function getRealGPSLocation(): Promise<{ lat: number; lng: number; accuracy: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('GPS no disponible en este navegador.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: Number(pos.coords.latitude.toFixed(5)),
          lng: Number(pos.coords.longitude.toFixed(5)),
          accuracy: Math.round(pos.coords.accuracy),
        });
      },
      (err) => reject(err),
      { enableHighAccuracy: true, timeout: 6000, maximumAge: 30000 }
    );
  });
}

// 10. Real Android Chrome Contact Picker API
export function isContactPickerSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    'contacts' in navigator &&
    typeof (navigator as any).contacts?.select === 'function'
  );
}

export async function importRealPhoneContacts(): Promise<ContactItem[]> {
  if (!isContactPickerSupported()) {
    throw new Error('Contact Picker API solo está disponible en navegadores móviles compatibles (Android Chrome).');
  }
  const props = ['name', 'tel'];
  const selected = await (navigator as any).contacts.select(props, { multiple: true });
  return (selected || [])
    .filter((c: any) => c.name?.length && c.tel?.length)
    .map((c: any, idx: number) => ({
      id: `real-${Date.now()}-${idx}`,
      name: c.name[0],
      phone: c.tel[0],
      role: 'Contacto del Teléfono',
      favorite: false,
    }));
}

// 11. Real Native Share Sheet & Clipboard
export async function shareNativeText(title: string, text: string): Promise<'shared' | 'copied'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text });
      return 'shared';
    } catch {}
  }
  await copyToClipboard(text);
  return 'copied';
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      triggerHaptic([30]);
      return true;
    } catch {}
  }
  return false;
}

// 12. Real Screen Wake Lock (keeps phone awake in Always-On Jarvis mode)
export async function requestScreenWakeLock(): Promise<boolean> {
  if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return false;
  try {
    if (!screenWakeLock) {
      screenWakeLock = await (navigator as any).wakeLock.request('screen');
      screenWakeLock.addEventListener?.('release', () => {
        screenWakeLock = null;
      });
    }
    return true;
  } catch {
    return false;
  }
}

export async function releaseScreenWakeLock(): Promise<void> {
  if (screenWakeLock) {
    try {
      await screenWakeLock.release();
    } catch {}
    screenWakeLock = null;
  }
}

// 13. Export Chat History Summary as .txt file
export function exportChatHistoryAsTxt(
  messages: ChatMessageEntry[],
  ownerName = 'Usuario'
): { filename: string; count: number } {
  const now = new Date();
  const dateStr = now.toLocaleDateString('es-ES', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const timeStr = now.toLocaleTimeString('es-ES', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const userMessages = messages.filter((m) => m.sender === 'Usuario');
  const jarvisMessages = messages.filter((m) => m.sender === 'J.A.R.V.I.S.');

  const header = [
    '====================================================================',
    '  STARK INDUSTRIES // J.A.R.V.I.S. OMNI-IA — REGISTRO DE CHAT',
    '====================================================================',
    `Propietario autorizado : ${ownerName}`,
    `Fecha de exportación   : ${dateStr} ${timeStr}`,
    `Total de mensajes      : ${messages.length} (${userMessages.length} órdenes / ${jarvisMessages.length} respuestas)`,
    '--------------------------------------------------------------------',
    '',
  ];

  const body =
    messages.length === 0
      ? ['[No hay interacciones registradas en la sesión actual.]', '']
      : messages.flatMap((msg) => {
          const msgTime = new Date(msg.timestamp).toLocaleTimeString('es-ES', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          });
          const modeLabel =
            msg.sender === 'J.A.R.V.I.S.' && msg.aiMode
              ? ` (${msg.aiMode.toUpperCase()})`
              : '';
          const lines = [`[${msgTime}] ${msg.sender}${modeLabel}:`, `  ${msg.text}`];
          if (msg.sources && msg.sources.length > 0) {
            lines.push('  Fuentes web:');
            msg.sources.forEach((s) => lines.push(`    - ${s.title}: ${s.uri}`));
          }
          lines.push('');
          return lines;
        });

  const footer = [
    '====================================================================',
    'Fin del informe generado por J.A.R.V.I.S. Mobile OS',
    '====================================================================',
  ];

  const fullContent = [...header, ...body, ...footer].join('\n');
  const pad = (n: number) => String(n).padStart(2, '0');
  const filename = `jarvis-historial-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
    now.getDate()
  )}-${pad(now.getHours())}${pad(now.getMinutes())}.txt`;

  if (typeof document !== 'undefined') {
    const blob = new Blob([fullContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    setTimeout(() => {
      try {
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } catch {}
    }, 250);
  }

  triggerHaptic([35]);
  return { filename, count: messages.length };
}

// 14. Background Audio Session & MediaSession Lock-Screen Keep-Alive
// Keeps Web Audio voice synthesis, alarms, and JS timers alive when switching apps or locking screen.
function createSilentWavBlobUrl(durationSeconds = 2, sampleRate = 8000): string | null {
  if (typeof Blob === 'undefined' || typeof URL === 'undefined') return null;
  const numSamples = sampleRate * durationSeconds;
  const buffer = new ArrayBuffer(44 + numSamples);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate, true);
  view.setUint16(32, 1, true);
  view.setUint16(34, 8, true); // 8-bit unsigned
  writeStr(36, 'data');
  view.setUint32(40, numSamples, true);

  // 128 = exact digital silence in unsigned 8-bit PCM
  for (let i = 0; i < numSamples; i++) {
    view.setUint8(44 + i, 128);
  }

  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
}

export interface BackgroundMediaHandlers {
  onPlay?: () => void;
  onPause?: () => void;
  onStop?: () => void;
}

class BackgroundSessionManager {
  private audioEl: HTMLAudioElement | null = null;
  private wavUrl: string | null = null;
  private active = false;
  private handlers: BackgroundMediaHandlers = {};
  private stateListeners = new Set<(active: boolean) => void>();

  public subscribe(listener: (active: boolean) => void): () => void {
    this.stateListeners.add(listener);
    listener(this.active);
    return () => {
      this.stateListeners.delete(listener);
    };
  }

  private emit() {
    for (const listener of this.stateListeners) {
      try {
        listener(this.active);
      } catch {}
    }
  }

  public isActive(): boolean {
    return this.active;
  }

  public setHandlers(handlers: BackgroundMediaHandlers) {
    this.handlers = handlers;
  }

  public updateMetadata(subtitle = 'Asistente en segundo plano activo') {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: 'J.A.R.V.I.S.',
        artist: subtitle,
        album: 'Enlace Móvil Activo',
        artwork: [
          { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png' },
        ],
      });
    } catch {}
  }

  public async enable(handlers?: BackgroundMediaHandlers): Promise<boolean> {
    if (handlers) this.handlers = handlers;
    if (typeof window === 'undefined' || typeof document === 'undefined') return false;

    try {
      if (!this.audioEl) {
        this.wavUrl = createSilentWavBlobUrl();
        if (!this.wavUrl) return false;
        const audio = document.createElement('audio');
        audio.src = this.wavUrl;
        audio.loop = true;
        audio.volume = 0.01;
        audio.setAttribute('playsinline', '');
        audio.style.display = 'none';
        document.body.appendChild(audio);
        this.audioEl = audio;
      }

      if (this.audioEl.paused) {
        await this.audioEl.play();
      }

      this.active = true;
      this.registerMediaSession();
      this.emit();
      return true;
    } catch {
      return false;
    }
  }

  public disable() {
    if (this.audioEl) {
      try {
        this.audioEl.pause();
      } catch {}
    }
    this.active = false;
    if (typeof navigator !== 'undefined' && 'mediaSession' in navigator) {
      try {
        navigator.mediaSession.playbackState = 'paused';
      } catch {}
    }
    this.emit();
  }

  private registerMediaSession() {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      this.updateMetadata('Voz y temporizadores activos en segundo plano');
      navigator.mediaSession.playbackState = 'playing';
      navigator.mediaSession.setActionHandler('play', () => {
        this.audioEl?.play().catch(() => {});
        navigator.mediaSession.playbackState = 'playing';
        this.active = true;
        this.emit();
        this.handlers.onPlay?.();
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        this.handlers.onPause?.();
      });
      navigator.mediaSession.setActionHandler('stop', () => {
        this.disable();
        this.handlers.onStop?.();
      });
    } catch {}
  }
}

export const backgroundSession = new BackgroundSessionManager();

// 15. Real Device Hardware & System Controls (Android APK Bridge + Web/PWA Fallbacks)
let torchStream: MediaStream | null = null;

export function hasNativeDeviceControlBridge(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(
      window.JarvisAndroidBridge?.toggleFlashlight ||
        window.JarvisAndroidBridge?.setDeviceVolume ||
        window.JarvisAndroidBridge?.openSystemSettings
    )
  );
}

export async function setRealFlashlight(turnOn: boolean): Promise<{
  ok: boolean;
  via: 'android_apk' | 'web_torch' | 'unsupported';
  state: boolean;
}> {
  if (typeof window !== 'undefined' && window.JarvisAndroidBridge?.toggleFlashlight) {
    try {
      const ok = window.JarvisAndroidBridge.toggleFlashlight(turnOn);
      if (ok) {
        triggerHaptic([35]);
        return { ok: true, via: 'android_apk', state: turnOn };
      }
    } catch {}
  }

  if (typeof navigator !== 'undefined' && navigator.mediaDevices?.getUserMedia) {
    try {
      if (!turnOn) {
        if (torchStream) {
          torchStream.getTracks().forEach((t) => t.stop());
          torchStream = null;
        }
        return { ok: true, via: 'web_torch', state: false };
      }

      const stream =
        torchStream ||
        (await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
        }));
      const track = stream.getVideoTracks()[0];
      if (!track) {
        stream.getTracks().forEach((t) => t.stop());
        return { ok: false, via: 'unsupported', state: false };
      }
      const caps = (track.getCapabilities?.() as any) || {};
      if (!caps.torch) {
        stream.getTracks().forEach((t) => t.stop());
        return { ok: false, via: 'unsupported', state: false };
      }
      await track.applyConstraints({ advanced: [{ torch: true } as any] });
      torchStream = stream;
      triggerHaptic([35]);
      return { ok: true, via: 'web_torch', state: true };
    } catch {
      if (torchStream) {
        torchStream.getTracks().forEach((t) => t.stop());
        torchStream = null;
      }
    }
  }

  return { ok: false, via: 'unsupported', state: false };
}

export function setRealDeviceVolume(
  percent: number,
  stream: 'music' | 'ring' | 'notification' = 'music'
): { appliedNative: boolean; percent: number } {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  if (typeof window !== 'undefined' && window.JarvisAndroidBridge?.setDeviceVolume) {
    try {
      const resPct = window.JarvisAndroidBridge.setDeviceVolume(stream, clamped);
      if (typeof resPct === 'number' && resPct >= 0) {
        triggerHaptic([25]);
        return { appliedNative: true, percent: resPct };
      }
    } catch {}
  }
  return { appliedNative: false, percent: clamped };
}

export function adjustRealDeviceVolume(direction: 'up' | 'down' | 'mute' | 'unmute'): {
  appliedNative: boolean;
  percent?: number;
} {
  if (typeof window !== 'undefined' && window.JarvisAndroidBridge?.adjustVolume) {
    try {
      const resPct = window.JarvisAndroidBridge.adjustVolume(direction);
      if (typeof resPct === 'number' && resPct >= 0) {
        triggerHaptic([25]);
        return { appliedNative: true, percent: resPct };
      }
    } catch {}
  }
  return { appliedNative: false };
}

export function setRealDeviceBrightness(percent: number): {
  appliedNative: boolean;
  percent: number;
} {
  const clamped = Math.max(15, Math.min(100, Math.round(percent)));
  if (typeof window !== 'undefined' && window.JarvisAndroidBridge?.setScreenBrightness) {
    try {
      const ok = window.JarvisAndroidBridge.setScreenBrightness(clamped);
      if (ok) {
        triggerHaptic([20]);
        return { appliedNative: true, percent: clamped };
      }
    } catch {}
  }
  return { appliedNative: false, percent: clamped };
}

export function openDeviceSettingsPanel(
  panel: 'wifi' | 'bluetooth' | 'sound' | 'display' | 'notifications' | 'settings'
): boolean {
  if (typeof window !== 'undefined' && window.JarvisAndroidBridge?.openSystemSettings) {
    try {
      if (window.JarvisAndroidBridge.openSystemSettings(panel)) {
        triggerHaptic([35]);
        return true;
      }
    } catch {}
  }
  if (typeof window !== 'undefined' && /Android/i.test(navigator.userAgent || '')) {
    const actionMap: Record<string, string> = {
      wifi: 'android.settings.WIFI_SETTINGS',
      bluetooth: 'android.settings.BLUETOOTH_SETTINGS',
      sound: 'android.settings.SOUND_SETTINGS',
      display: 'android.settings.DISPLAY_SETTINGS',
      notifications: 'android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS',
      settings: 'android.settings.SETTINGS',
    };
    const act = actionMap[panel] || 'android.settings.SETTINGS';
    triggerLinkIntent(`intent:#Intent;action=${act};end`, false);
    return true;
  }
  return false;
}

export function launchDeviceApp(
  appKey: 'whatsapp' | 'maps' | 'youtube' | 'spotify' | 'gmail' | 'camera' | 'phone'
): boolean {
  if (typeof window !== 'undefined' && window.JarvisAndroidBridge?.launchInstalledApp) {
    try {
      if (window.JarvisAndroidBridge.launchInstalledApp(appKey)) {
        triggerHaptic([35]);
        return true;
      }
    } catch {}
  }
  if (appKey === 'whatsapp') {
    triggerLinkIntent('https://wa.me/', true);
    return true;
  }
  if (appKey === 'maps') {
    openRealMaps('');
    return true;
  }
  if (appKey === 'youtube') {
    openRealMediaOrSearch('youtube', '');
    return true;
  }
  if (appKey === 'spotify') {
    openRealMediaOrSearch('spotify', '');
    return true;
  }
  if (appKey === 'gmail') {
    triggerLinkIntent('https://mail.google.com/', true);
    return true;
  }
  if (appKey === 'phone') {
    triggerLinkIntent('tel:', false);
    return true;
  }
  return false;
}

export function readNativeDeviceHardwareStatus(): Record<string, any> | null {
  if (typeof window !== 'undefined' && window.JarvisAndroidBridge?.getDeviceHardwareStatus) {
    try {
      const raw = window.JarvisAndroidBridge.getDeviceHardwareStatus();
      if (raw) return JSON.parse(raw);
    } catch {}
  }
  return null;
}

export async function sendWhatsAppReplyBridge(
  notificationKey: string | undefined,
  replyText: string,
  deviceId: string
): Promise<'sent_native' | 'queued_apk' | 'failed'> {
  const cleanText = replyText.trim();
  if (!cleanText || !notificationKey) return 'failed';

  if (typeof window !== 'undefined' && window.JarvisAndroidBridge?.replyToWhatsAppNotification) {
    try {
      const sent = window.JarvisAndroidBridge.replyToWhatsAppNotification(notificationKey, cleanText);
      if (sent) {
        triggerHaptic([30, 20, 30]);
        return 'sent_native';
      }
    } catch {}
  }

  try {
    const resp = await fetch('/api/whatsapp/dispatch-reply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ deviceId, notificationKey, replyText: cleanText }),
    });
    if (resp.ok) {
      const data = await resp.json();
      if (data?.dispatched) return 'queued_apk';
    }
  } catch {}

  return 'failed';
}

export async function downloadJarvisApk(
  preferredUrl = '/api/android/jarvis-assistant.apk'
): Promise<{ ok: boolean; bytes: number; fileName: string; error?: string }> {
  const candidates = Array.from(
    new Set([preferredUrl, '/api/android/jarvis-assistant.apk', '/JARVIS-Assistant.apk'])
  );

  for (const url of candidates) {
    try {
      const resp = await fetch(url, { cache: 'no-store' });
      if (!resp.ok) continue;
      const buf = await resp.arrayBuffer();
      const view = new Uint8Array(buf);
      // Verify real APK (ZIP PK\x03\x04) signature bytes so an HTML page is never saved as .apk
      if (buf.byteLength < 1000 || view[0] !== 0x50 || view[1] !== 0x4b) {
        continue;
      }

      const blob = new Blob([buf], { type: 'application/vnd.android.package-archive' });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = 'JARVIS-Assistant.apk';
      a.rel = 'noopener noreferrer';
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        try {
          document.body.removeChild(a);
          URL.revokeObjectURL(blobUrl);
        } catch {}
      }, 1500);

      triggerHaptic([40, 25, 40]);
      return { ok: true, bytes: buf.byteLength, fileName: 'JARVIS-Assistant.apk' };
    } catch {}
  }

  return {
    ok: false,
    bytes: 0,
    fileName: 'JARVIS-Assistant.apk',
    error: 'No se pudo iniciar la descarga directa del APK en este visor.',
  };
}

export async function shareJarvisApk(): Promise<boolean> {
  try {
    const candidates = ['/api/android/jarvis-assistant.apk', '/JARVIS-Assistant.apk'];
    let buf: ArrayBuffer | null = null;
    for (const url of candidates) {
      try {
        const resp = await fetch(url, { cache: 'no-store' });
        if (resp.ok) {
          buf = await resp.arrayBuffer();
          break;
        }
      } catch {}
    }
    if (!buf) return false;

    const file = new File([buf], 'JARVIS-Assistant.apk', { type: 'application/vnd.android.package-archive' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({
        title: 'J.A.R.V.I.S. Asistente APK',
        text: 'Instala J.A.R.V.I.S. en tu Android.',
        files: [file],
      });
      return true;
    } else if (navigator.share) {
      await navigator.share({
        title: 'J.A.R.V.I.S. Asistente',
        text: 'Instala J.A.R.V.I.S. en tu Android.',
        url: window.location.origin,
      });
      return true;
    }
  } catch {}
  return false;
}


