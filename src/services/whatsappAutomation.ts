import {
  PhoneNotificationItem,
  WhatsAppAutomationConfig,
  WhatsAppAutoReplyLog,
} from '../types/jarvis';
import { sendWhatsAppReplyBridge } from './nativePhoneBridge';

const WA_CONFIG_STORAGE_KEY = 'jarvis_wa_auto_config_v1';
const WA_LOGS_STORAGE_KEY = 'jarvis_wa_logs_v1';

export const DEFAULT_WHATSAPP_CONFIG: WhatsAppAutomationConfig = {
  enabled: false,
  autoReadAloud: true,
  skipGroups: true,
  useAiClassification: true,
  busyStatusNote: 'Ahora mismo estoy ocupado, te respondo en cuanto me libere.',
  rules: [
    {
      id: 'rule-greeting',
      label: 'Saludos iniciales',
      keywords: ['hola', 'buenas', 'buenos días', 'buenos dias', 'buenas tardes', 'buenas noches', 'qué tal', 'que tal', 'hey'],
      reply: 'Hola, aquí J.A.R.V.I.S. en nombre del propietario. Recibió tu mensaje y te responderá en breve.',
      enabled: true,
    },
    {
      id: 'rule-call',
      label: 'Disponibilidad y llamadas',
      keywords: ['estás disponible', 'estas disponible', 'puedes hablar', 'te llamo', 'llámame', 'llamame', 'libre'],
      reply: 'En este momento está ocupado atendiendo otro asunto. En cuanto quede libre te devuelve la llamada o mensaje.',
      enabled: true,
    },
    {
      id: 'rule-location',
      label: 'Ubicación y llegada',
      keywords: ['dónde estás', 'donde estas', 'ya vienes', 'cuánto te falta', 'cuanto te falta', 'llegaste', 'en camino'],
      reply: 'Mensaje recibido. En unos minutos te confirma su estado y hora de llegada.',
      enabled: true,
    },
    {
      id: 'rule-confirm',
      label: 'Confirmaciones y gracias',
      keywords: ['ok', 'vale', 'gracias', 'listo', 'perfecto', 'recibido', 'de acuerdo', 'entendido'],
      reply: '¡Recibido! Gracias por avisar.',
      enabled: true,
    },
  ],
};

export function loadWhatsAppConfig(): WhatsAppAutomationConfig {
  if (typeof window === 'undefined') return DEFAULT_WHATSAPP_CONFIG;
  try {
    const raw = localStorage.getItem(WA_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_WHATSAPP_CONFIG;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_WHATSAPP_CONFIG,
      ...parsed,
      rules:
        Array.isArray(parsed?.rules) && parsed.rules.length > 0
          ? parsed.rules
          : DEFAULT_WHATSAPP_CONFIG.rules,
    };
  } catch {
    return DEFAULT_WHATSAPP_CONFIG;
  }
}

export function saveWhatsAppConfig(cfg: WhatsAppAutomationConfig): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(WA_CONFIG_STORAGE_KEY, JSON.stringify(cfg));
  } catch {}
}

export function loadWhatsAppLogs(): WhatsAppAutoReplyLog[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(WA_LOGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWhatsAppLogs(logs: WhatsAppAutoReplyLog[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(WA_LOGS_STORAGE_KEY, JSON.stringify(logs.slice(0, 50)));
  } catch {}
}

export function isWhatsAppNotification(item: PhoneNotificationItem): boolean {
  const pkg = (item.packageName || '').toLowerCase();
  const app = (item.appName || '').toLowerCase();
  return (
    pkg === 'com.whatsapp' ||
    pkg === 'com.whatsapp.w4b' ||
    app.includes('whatsapp')
  );
}

// Anti-loop cooldown per sender (2 minutes)
const recentSenderReplyAt = new Map<string, number>();
const SENDER_COOLDOWN_MS = 2 * 60 * 1000;

function detectLocalRuleMatch(
  text: string,
  config: WhatsAppAutomationConfig
): { reply: string; reason: string } | null {
  const lower = text.toLowerCase().trim();
  if (!lower) return null;

  for (const rule of config.rules) {
    if (!rule.enabled || !rule.reply.trim()) continue;
    const matched = rule.keywords.some((kw) => {
      const cleanKw = kw.trim().toLowerCase();
      return cleanKw.length > 0 && lower.includes(cleanKw);
    });
    if (matched) {
      return {
        reply: rule.reply.trim(),
        reason: `Regla básica "${rule.label}"`,
      };
    }
  }
  return null;
}

export async function evaluateAndAutoReplyWhatsApp(params: {
  notification: PhoneNotificationItem;
  config: WhatsAppAutomationConfig;
  ownerName: string;
  deviceId: string;
}): Promise<WhatsAppAutoReplyLog | null> {
  const { notification, config, ownerName, deviceId } = params;
  if (!config.enabled) return null;
  if (!isWhatsAppNotification(notification)) return null;

  const senderName = (notification.title || 'Contacto').trim();
  const incomingText = (notification.body || '').trim();
  if (!incomingText) return null;

  // Skip group chats if configured
  const looksLikeGroup =
    Boolean(notification.isGroup) ||
    /^\d+\s+mensajes/i.test(incomingText) ||
    senderName.includes(':') && /\(\d+\s+mensajes\)/i.test(senderName);

  if (config.skipGroups && looksLikeGroup) {
    return {
      id: `walog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      notificationId: notification.id,
      notificationKey: notification.notificationKey,
      senderName,
      incomingText,
      replyText: '',
      status: 'skipped_group',
      reason: 'Chat grupal omitido automáticamente.',
      timestamp: new Date().toISOString(),
    };
  }

  // Prevent auto-reply loops to the same sender within 2 minutes
  const senderKey = senderName.toLowerCase();
  const lastReplied = recentSenderReplyAt.get(senderKey) || 0;
  if (Date.now() - lastReplied < SENDER_COOLDOWN_MS) {
    return null;
  }

  // 1. Zero-cost local keyword rule check first
  let isBasic = false;
  let replyText = '';
  let reason = '';

  const localRule = detectLocalRuleMatch(incomingText, config);
  if (localRule) {
    isBasic = true;
    replyText = localRule.reply;
    reason = localRule.reason;
  } else if (config.useAiClassification) {
    try {
      const resp = await fetch('/api/whatsapp/auto-reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          senderName,
          messageText: incomingText,
          ownerName,
          busyStatusNote: config.busyStatusNote,
        }),
      });
      if (resp.ok) {
        const data = await resp.json();
        replyText = String(data?.replyText || '').trim();
        reason = String(data?.reason || 'Doble análisis neuronal (Pasos 1 y 2) completado por J.A.R.V.I.S.');
      }
    } catch {}
  }

  if (!replyText) {
    replyText = `Hola ${senderName}, ${config.busyStatusNote}`;
    reason = 'Respuesta autónoma generada tras doble análisis.';
  }

  recentSenderReplyAt.set(senderKey, Date.now());

  if (notification.notificationKey) {
    const dispatchRes = await sendWhatsAppReplyBridge(
      notification.notificationKey,
      replyText,
      deviceId
    );
    return {
      id: `walog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      notificationId: notification.id,
      notificationKey: notification.notificationKey,
      senderName,
      incomingText,
      replyText,
      status: dispatchRes === 'sent_native' ? 'sent_native' : dispatchRes === 'queued_apk' ? 'queued_apk' : 'suggested',
      reason:
        dispatchRes === 'sent_native'
          ? `${reason} · Enviado automáticamente en segundo plano.`
          : dispatchRes === 'queued_apk'
          ? `${reason} · Despachado al servicio Android.`
          : `${reason} · Sugerencia lista (requiere APK conectado para envío silencioso).`,
      timestamp: new Date().toISOString(),
    };
  }

  return {
    id: `walog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    notificationId: notification.id,
    senderName,
    incomingText,
    replyText,
    status: 'suggested',
    reason: `${reason} · Respuesta básica preparada (activa el puente APK para envío automático directo).`,
    timestamp: new Date().toISOString(),
  };
}
