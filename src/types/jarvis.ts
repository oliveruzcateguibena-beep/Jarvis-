export type PermissionId =
  | 'phone.call'
  | 'contacts.read'
  | 'calendar.read'
  | 'calendar.write'
  | 'camera.capture'
  | 'device.location'
  | 'device.haptics'
  | 'notes.manage'
  | 'device.control'
  | 'whatsapp.auto';

export type PermissionRisk = 'Bajo' | 'Medio' | 'Alto' | 'Crítico';

export type AICoreMode = 'jarvis' | 'gemini' | 'grok' | 'omni';

export type JarvisVoiceActorId = 'victor_agramunt' | 'milton_wolch';

export type AssistanceToneId =
  | 'british_butler'
  | 'executive_tactical'
  | 'warm_companion'
  | 'witty_stark';

export interface UserIdentityProfile {
  name: string;
  title: string;
  assistanceTone: AssistanceToneId;
  voiceActor: JarvisVoiceActorId;
  configuredAt?: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface LiveNewsParticle {
  id: string;
  title: string;
  summary: string;
  detail: string;
  category: string;
  sourceTitle: string;
  sourceUrl: string;
  imageUrl?: string;
  publishedAt?: string;
}

export interface ActiveTimer {
  id: string;
  label: string;
  remainingSeconds: number;
  totalSeconds: number;
  endsAt: number;
}

export interface ChatMessageEntry {
  id: string;
  sender: 'Usuario' | 'J.A.R.V.I.S.';
  aiMode?: AICoreMode;
  text: string;
  timestamp: string;
  sources?: GroundingSource[];
}

export interface PermissionDefinition {
  id: PermissionId;
  name: string;
  codename: string;
  description: string;
  starkProtocol: string;
  risk: PermissionRisk;
  category: 'Comunicaciones' | 'Privacidad' | 'Sensores' | 'Sistema';
  icon: string;
}

export type PermissionStatus = 'GRANTED' | 'DENIED' | 'PROMPT_PENDING';

export interface PermissionGrant {
  id: PermissionId;
  status: PermissionStatus;
  grantedAt?: string;
  isOneTime?: boolean;
}

export interface VoiceprintProfile {
  id: string;
  ownerName: string;
  enrolledAt: string;
  activationPhrase: string;
  fundamentalFrequency: number; // F0 (Pitch base in Hz)
  frequencyRange: [number, number];
  spectralSignature: number[]; // 32 normalized FFT bins
  zeroCrossingRate: number;
  energyMean: number;
  sampleCount: number;
}

export interface BiometricMatchResult {
  verified: boolean;
  score: number; // 0 to 100%
  pitchMatch: number;
  spectralMatch: number;
  liveF0: number;
  status: 'VERIFIED' | 'IMPOSTOR_BLOCKED' | 'CALIBRATING' | 'STANDBY';
  timestamp: string;
}

export interface FaceProfile {
  id: string;
  ownerName: string;
  firstName: string;
  enrolledAt: string;
  referenceImageBase64: string;
  descriptorSummary?: string;
  lumaSignature: number[];
  autoScanOnLaunch: boolean;
}

export interface FaceVerificationResult {
  verified: boolean;
  matchedName: string;
  confidence: number; // 0 to 100
  reason: string;
  method: 'gemini_vision' | 'local_canvas' | 'enrolled';
  timestamp: string;
}

export interface PhotoHistoryItem {
  id: string;
  imageBase64: string;
  timestamp: string;
  source: 'camera' | 'facial';
  caption: string;
}

export type NotificationPriority = 'alta' | 'media' | 'baja';

export interface PhoneNotificationItem {
  id: string;
  deviceId: string;
  appName: string;
  packageName?: string;
  title: string;
  body: string;
  timestamp: string;
  read: boolean;
  priority: NotificationPriority;
  category: string;
  aiSummary?: string;
  suggestedReply?: string;
  spokenAlert?: string;
  source: 'android_apk' | 'webhook' | 'browser_push' | 'manual_test';
  notificationKey?: string;
  canAutoReply?: boolean;
  isGroup?: boolean;
}

export interface WhatsAppBasicRule {
  id: string;
  label: string;
  keywords: string[];
  reply: string;
  enabled: boolean;
}

export interface WhatsAppAutomationConfig {
  enabled: boolean;
  autoReadAloud: boolean;
  skipGroups: boolean;
  useAiClassification: boolean;
  busyStatusNote: string;
  rules: WhatsAppBasicRule[];
}

export interface WhatsAppAutoReplyLog {
  id: string;
  notificationId: string;
  notificationKey?: string;
  senderName: string;
  incomingText: string;
  replyText: string;
  status: 'sent_native' | 'queued_apk' | 'suggested' | 'skipped_complex' | 'skipped_group';
  reason: string;
  timestamp: string;
}

export interface DeviceControlState {
  flashlightOn: boolean;
  volumePercent: number;
  muted: boolean;
  brightnessPercent: number;
  wakeLockActive: boolean;
  hasNativeApkBridge: boolean;
  androidNotifAccess: boolean;
}

export type DeviceControlActionType =
  | 'flashlight_on'
  | 'flashlight_off'
  | 'flashlight_toggle'
  | 'volume_up'
  | 'volume_down'
  | 'volume_mute'
  | 'volume_unmute'
  | 'volume_set'
  | 'brightness_set'
  | 'wakelock_toggle'
  | 'open_wifi_settings'
  | 'open_bluetooth_settings'
  | 'open_sound_settings'
  | 'open_display_settings'
  | 'open_device_settings'
  | 'launch_app';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: string;
  permissionUsed?: PermissionId;
  biometricScore: number;
  authorized: boolean;
  details: string;
  status: 'SUCCESS' | 'BLOCKED_PERMISSION' | 'BLOCKED_VOICE' | 'SYSTEM_EXEC';
}

export interface ContactItem {
  id: string;
  name: string;
  phone: string;
  role: string;
  avatar?: string;
  favorite?: boolean;
}

export interface CalendarEventItem {
  id: string;
  title: string;
  date: string;
  time: string;
  location: string;
  priority: 'ALTA' | 'MEDIA' | 'ESTÁNDAR';
  category: 'Misión' | 'Reunión' | 'Personal';
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  tags: string[];
}

export interface GmailEmailItem {
  id: string;
  threadId: string;
  fromName: string;
  fromEmail: string;
  subject: string;
  snippet: string;
  bodyText?: string;
  dateIso: string;
  unread: boolean;
  importantByGmail: boolean;
  lastSenderEmail: string;
  isAwaitingUserReply: boolean;
  waitingHours: number;
  aiImportant?: boolean;
  aiReason?: string;
}

export interface GmailIgnoredPerson {
  name: string;
  email: string;
  subject: string;
  waitingLabel: string;
  waitingHours: number;
  threadId: string;
  reason: string;
}

export interface GmailIntelligenceReport {
  spokenSummary: string;
  importantIds: string[];
  importanceReasons: Record<string, string>;
  ignoredPeople: GmailIgnoredPerson[];
  searchSummary?: string;
}

export interface JarvisAction {
  type:
    | 'call_contact'
    | 'create_calendar_event'
    | 'read_calendar'
    | 'read_contacts'
    | 'import_contacts'
    | 'create_note'
    | 'vibrate_phone'
    | 'open_app'
    | 'analyze_camera_view'
    | 'send_whatsapp'
    | 'send_sms'
    | 'open_maps'
    | 'open_web_search'
    | 'open_youtube'
    | 'open_spotify'
    | 'set_timer'
    | 'share_text'
    | 'copy_text'
    | 'read_notifications'
    | 'gmail_check'
    | 'gmail_search'
    | 'device_control'
    | 'whatsapp_auto_reply'
    | 'whatsapp_read';
  [key: string]: any;
}

export interface JarvisResponsePayload {
  responseText: string;
  actions: JarvisAction[];
  permissionRequest: {
    permission: PermissionId;
    reason: string;
    riskLevel: PermissionRisk;
  } | null;
  mood: 'neutral' | 'helpful' | 'alert' | 'executing';
  sources?: GroundingSource[];
  modelUsed?: string;
  latencyMs?: number;
}
