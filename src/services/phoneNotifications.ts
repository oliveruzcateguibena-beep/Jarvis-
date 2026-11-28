import { PhoneNotificationItem } from '../types/jarvis';

const DEVICE_CHANNEL_STORAGE_KEY = 'jarvis_phone_channel_id_v1';
const NOTIFICATIONS_STORAGE_KEY = 'jarvis_phone_notifications_v1';

export interface JarvisAndroidBridgeApi {
  isNotificationAccessGranted?: () => boolean;
  openNotificationSettings?: () => void;
  saveChannelConfig?: (serverBaseUrl: string, deviceId: string) => void;
  replyToWhatsAppNotification?: (notificationKey: string, replyText: string) => boolean;
  openWhatsAppAndSend?: (phone: string, text: string) => boolean;
  toggleFlashlight?: (turnOn: boolean) => boolean;
  setDeviceVolume?: (streamType: string, percent: number) => number;
  adjustVolume?: (direction: string) => number;
  setScreenBrightness?: (percent: number) => boolean;
  openSystemSettings?: (panel: string) => boolean;
  launchInstalledApp?: (appKey: string) => boolean;
  getDeviceHardwareStatus?: () => string;
  startVoiceDictation?: () => boolean;
  minimizeApp?: () => boolean;
}

declare global {
  interface Window {
    JarvisAndroidBridge?: JarvisAndroidBridgeApi;
    __onJarvisNativeSpeech?: (transcript: string) => void;
  }
}

export function getOrCreatePhoneDeviceId(): string {
  if (typeof window === 'undefined') return 'jarvis-phone-default';
  try {
    const existing = localStorage.getItem(DEVICE_CHANNEL_STORAGE_KEY);
    if (existing && existing.trim()) return existing.trim();
    const generated = `phone-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-4)}`;
    localStorage.setItem(DEVICE_CHANNEL_STORAGE_KEY, generated);
    return generated;
  } catch {
    return 'jarvis-phone-default';
  }
}

export function loadSavedNotifications(): PhoneNotificationItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveNotificationsList(items: PhoneNotificationItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(items.slice(0, 60)));
  } catch {}
}

export function hasNativeAndroidNotificationBridge(): boolean {
  return typeof window !== 'undefined' && Boolean(window.JarvisAndroidBridge);
}

export function isNativeNotificationAccessGranted(): boolean {
  try {
    return Boolean(window.JarvisAndroidBridge?.isNotificationAccessGranted?.());
  } catch {
    return false;
  }
}

export function openNativeNotificationSettings(): boolean {
  try {
    if (window.JarvisAndroidBridge?.openNotificationSettings) {
      window.JarvisAndroidBridge.openNotificationSettings();
      return true;
    }
  } catch {}
  return false;
}

export function syncChannelToAndroidBridge(deviceId: string): void {
  try {
    if (typeof window !== 'undefined' && window.JarvisAndroidBridge?.saveChannelConfig) {
      window.JarvisAndroidBridge.saveChannelConfig(window.location.origin, deviceId);
    }
  } catch {}
}

export function subscribeRealtimeNotifications(
  deviceId: string,
  onNotification: (item: PhoneNotificationItem) => void,
  onConnectionState?: (state: 'connected' | 'reconnecting') => void
): () => void {
  if (typeof window === 'undefined') return () => {};

  syncChannelToAndroidBridge(deviceId);

  let es: EventSource | null = null;
  if (typeof EventSource !== 'undefined') {
    try {
      es = new EventSource(`/api/phone/notifications/stream?deviceId=${encodeURIComponent(deviceId)}`);
      es.addEventListener('connected', () => {
        onConnectionState?.('connected');
      });
      es.addEventListener('notification', (ev: MessageEvent) => {
        try {
          const item = JSON.parse(ev.data) as PhoneNotificationItem;
          if (item && item.id) {
            onNotification(item);
          }
        } catch {}
      });
      es.addEventListener('whatsapp_reply', (ev: MessageEvent) => {
        try {
          const cmd = JSON.parse(ev.data) as { notificationKey?: string; replyText?: string };
          if (cmd?.notificationKey && cmd?.replyText && window.JarvisAndroidBridge?.replyToWhatsAppNotification) {
            window.JarvisAndroidBridge.replyToWhatsAppNotification(cmd.notificationKey, cmd.replyText);
          }
        } catch {}
      });
      es.onerror = () => {
        onConnectionState?.('reconnecting');
      };
    } catch {}
  }

  // Instant WebView event bridge emitted by Android NotificationListenerService
  const handleNativeEvent = async (ev: Event) => {
    const detail = (ev as CustomEvent)?.detail;
    if (!detail) return;
    try {
      const resp = await fetch('/api/phone/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...detail,
          deviceId,
          source: 'android_apk',
        }),
      });
      const data = await resp.json();
      if (data?.notification) {
        onNotification(data.notification);
      }
    } catch {
      onNotification({
        id: `apk-${Date.now()}`,
        deviceId,
        appName: detail.appName || 'Teléfono',
        packageName: detail.packageName,
        title: detail.title || detail.appName || 'Notificación',
        body: detail.body || '',
        timestamp: new Date(detail.timestamp || Date.now()).toISOString(),
        read: false,
        priority: 'media',
        category: 'Sistema',
        spokenAlert: `Notificación de ${detail.appName || 'tu teléfono'}: ${detail.title || ''}. ${detail.body || ''}`,
        source: 'android_apk',
      });
    }
  };
  window.addEventListener('jarvis-native-notification', handleNativeEvent);

  // Optional Service Worker / cross-tab BroadcastChannel
  let bc: BroadcastChannel | null = null;
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      bc = new BroadcastChannel('jarvis-notifications');
      bc.onmessage = (msg) => {
        if (msg.data?.title || msg.data?.body) {
          fetch('/api/phone/notifications', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ...msg.data,
              deviceId,
              source: 'browser_push',
            }),
          }).catch(() => {});
        }
      };
    } catch {}
  }

  return () => {
    if (es) es.close();
    window.removeEventListener('jarvis-native-notification', handleNativeEvent);
    if (bc) bc.close();
  };
}

export async function analyzeNotificationsBriefing(
  deviceId: string,
  notifications: PhoneNotificationItem[],
  ownerName: string
): Promise<{ spokenSummary: string; urgentCount: number; highlights: string[] }> {
  const resp = await fetch('/api/phone/notifications/analyze', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deviceId, notifications, ownerName }),
  });
  const raw = await resp.text();
  try {
    const parsed = JSON.parse(raw);
    if (resp.ok && parsed) return parsed;
  } catch {}
  return {
    spokenSummary: `Tienes ${notifications.length} notificaciones recientes registradas.`,
    urgentCount: notifications.filter((n) => n.priority === 'alta').length,
    highlights: notifications.slice(0, 5).map((n) => `${n.appName}: ${n.title}`),
  };
}
