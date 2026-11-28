import React, { useState, useEffect, useRef } from 'react';
import {
  PermissionId,
  PermissionGrant,
  VoiceprintProfile,
  BiometricMatchResult,
  AuditLogEntry,
  ContactItem,
  CalendarEventItem,
  NoteItem,
  JarvisAction,
  AICoreMode,
  GroundingSource,
  ActiveTimer,
  ChatMessageEntry,
  JarvisVoiceActorId,
  AssistanceToneId,
  UserIdentityProfile,
  FaceProfile,
  FaceVerificationResult,
  PhotoHistoryItem,
  PhoneNotificationItem,
  GmailEmailItem,
  GmailIntelligenceReport,
  DeviceControlState,
  DeviceControlActionType,
  WhatsAppAutomationConfig,
  WhatsAppAutoReplyLog,
} from './types/jarvis';
import {
  initGmailAuth,
  signInWithGmail,
  signOutGmail,
  getGmailAccessToken,
  fetchRealGmailEmails,
  analyzeGmailWithJarvis,
  GmailAuthRequiredError,
} from './services/gmailClient';
import {
  getOrCreatePhoneDeviceId,
  loadSavedNotifications,
  saveNotificationsList,
  subscribeRealtimeNotifications,
  analyzeNotificationsBriefing,
  hasNativeAndroidNotificationBridge,
  isNativeNotificationAccessGranted,
} from './services/phoneNotifications';
import {
  loadWhatsAppConfig,
  saveWhatsAppConfig,
  loadWhatsAppLogs,
  saveWhatsAppLogs,
  isWhatsAppNotification,
  evaluateAndAutoReplyWhatsApp,
} from './services/whatsappAutomation';
import {
  getSavedVoiceprint,
  saveVoiceprint,
  autoCorrelate,
  extractSpectralBands,
} from './services/voiceBiometrics';
import {
  getSavedFaceProfile,
  setFaceAutoScanOnLaunch,
  clearFaceProfile,
} from './services/faceBiometrics';
import {
  getSavedUserProfile,
  saveUserProfile,
  formatUserAddress,
  ASSISTANCE_TONES,
} from './services/userProfile';
import { jarvisSpeech, VOICE_ACTOR_PROFILES } from './services/jarvisSpeech';
import {
  playAccessGranted,
  playSecurityBreach,
  playPermissionGrantedSound,
  playHoloClick,
  playTimerAlarmSound,
} from './services/audioFx';
import {
  dialRealPhone,
  sendRealWhatsApp,
  sendRealSMS,
  openRealMaps,
  openRealMapsAtCoords,
  openRealMediaOrSearch,
  triggerHaptic,
  subscribeBatteryTelemetry,
  getRealGPSLocation,
  importRealPhoneContacts,
  isContactPickerSupported,
  shareNativeText,
  requestScreenWakeLock,
  releaseScreenWakeLock,
  exportChatHistoryAsTxt,
  sendRealPhoneNotification,
  requestRealNotificationPermission,
  backgroundSession,
  hasNativeDeviceControlBridge,
  setRealFlashlight,
  setRealDeviceVolume,
  adjustRealDeviceVolume,
  setRealDeviceBrightness,
  openDeviceSettingsPanel,
  launchDeviceApp,
  readNativeDeviceHardwareStatus,
  sendWhatsAppReplyBridge,
} from './services/nativePhoneBridge';
import { JarvisWorkspace, WorkspaceTab } from './components/JarvisWorkspace';
import { FloatingArcOrb } from './components/FloatingArcOrb';
import { VoiceEnrollmentModal } from './components/VoiceEnrollmentModal';
import { FaceRecognitionModal } from './components/FaceRecognitionModal';
import { UserProfileModal } from './components/UserProfileModal';
import { RealPhoneLinkModal } from './components/RealPhoneLinkModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { DynamicBackground, TimeOfDayMode } from './components/DynamicBackground';
import { MessageOverlayModal, MessageOverlayDraft } from './components/MessageOverlayModal';
import { JarvisSidebarMenu } from './components/JarvisSidebarMenu';
import { JarvisInstalledSplash } from './components/JarvisAnimatedLogo';
import { dispatchLocalCommand } from './services/commandDispatcher';

const CONTACTS_STORAGE_KEY = 'jarvis_saved_contacts_v1';
const CHAT_STORAGE_KEY = 'jarvis_chat_history_v1';
const TIMERS_STORAGE_KEY = 'jarvis_active_timers_v1';
const CALENDAR_STORAGE_KEY = 'jarvis_calendar_events_v1';
const NOTES_STORAGE_KEY = 'jarvis_notes_v1';
const BG_MODE_STORAGE_KEY = 'jarvis_background_mode_v1';
const PHOTO_HISTORY_STORAGE_KEY = 'jarvis_photo_history_v1';
const AUTO_READ_NOTIFS_STORAGE_KEY = 'jarvis_auto_read_notifs_v1';

const INITIAL_CONTACTS: ContactItem[] = [];

const INITIAL_CALENDAR: CalendarEventItem[] = [
  {
    id: 'e1',
    title: 'Revisión Protocolos Mark LXXXV',
    date: new Date().toISOString().split('T')[0],
    time: '11:30',
    location: 'Taller Subterráneo',
    priority: 'ALTA',
    category: 'Misión',
  },
  {
    id: 'e2',
    title: 'Almuerzo con Pepper',
    date: new Date().toISOString().split('T')[0],
    time: '14:00',
    location: 'Piso 93, Torre Stark',
    priority: 'MEDIA',
    category: 'Personal',
  },
  {
    id: 'e3',
    title: 'Diagnóstico de Repulsores y Batería',
    date: new Date().toISOString().split('T')[0],
    time: '17:30',
    location: 'Hangar de Pruebas',
    priority: 'ALTA',
    category: 'Misión',
  },
];

const INITIAL_NOTES: NoteItem[] = [
  {
    id: 'n1',
    title: 'Nueva aleación de titanio-oro',
    content: 'Ajustar la proporción a 3:1 para evitar el engelamiento a gran altitud.',
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    tags: ['Armadura', 'Química'],
  },
];

const INITIAL_PERMISSIONS: Record<PermissionId, PermissionGrant> = {
  'device.control': { id: 'device.control', status: 'GRANTED', grantedAt: new Date().toISOString() },
  'whatsapp.auto': { id: 'whatsapp.auto', status: 'GRANTED', grantedAt: new Date().toISOString() },
  'phone.call': { id: 'phone.call', status: 'GRANTED', grantedAt: new Date().toISOString() },
  'contacts.read': { id: 'contacts.read', status: 'GRANTED', grantedAt: new Date().toISOString() },
  'calendar.read': { id: 'calendar.read', status: 'GRANTED', grantedAt: new Date().toISOString() },
  'calendar.write': { id: 'calendar.write', status: 'GRANTED', grantedAt: new Date().toISOString() },
  'camera.capture': { id: 'camera.capture', status: 'GRANTED', grantedAt: new Date().toISOString() },
  'device.location': { id: 'device.location', status: 'GRANTED', grantedAt: new Date().toISOString() },
  'device.haptics': { id: 'device.haptics', status: 'GRANTED', grantedAt: new Date().toISOString() },
  'notes.manage': { id: 'notes.manage', status: 'GRANTED', grantedAt: new Date().toISOString() },
};

export default function App() {
  // Voice biometrics state
  const [voiceProfile, setVoiceProfile] = useState<VoiceprintProfile | null>(null);
  const [showEnrollmentModal, setShowEnrollmentModal] = useState(false);
  const [biometricResult, setBiometricResult] = useState<BiometricMatchResult | null>(null);
  const [faceProfile, setFaceProfile] = useState<FaceProfile | null>(() => getSavedFaceProfile());
  const [faceResult, setFaceResult] = useState<FaceVerificationResult | null>(null);
  const [showFaceModal, setShowFaceModal] = useState(false);
  const [faceModalMode, setFaceModalMode] = useState<'verify' | 'enroll'>('verify');
  const [biometricThreshold, setBiometricThreshold] = useState<number>(0.74);
  const [liveF0, setLiveF0] = useState<number>(0);
  const [liveSpectrum, setLiveSpectrum] = useState<number[]>(new Array(24).fill(0.1));
  const [liveAudioLevel, setLiveAudioLevel] = useState<number>(0);

  // Dynamic User Identity & Multi-AI State
  const [userProfile, setUserProfile] = useState<UserIdentityProfile>(() => {
    const saved = getSavedUserProfile();
    if (saved) return saved;
    return {
      name: 'Usuario',
      title: 'Señor',
      assistanceTone: 'british_butler',
      voiceActor: jarvisSpeech.getVoiceActor(),
    };
  });
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [aiMode, setAiMode] = useState<AICoreMode>('jarvis');
  const [voiceActor, setVoiceActor] = useState<JarvisVoiceActorId>(() => {
    const saved = getSavedUserProfile();
    return saved?.voiceActor || jarvisSpeech.getVoiceActor();
  });
  const [useLiveWeb, setUseLiveWeb] = useState<boolean>(true);
  const [webSources, setWebSources] = useState<GroundingSource[]>([]);
  const [lastLatencyMs, setLastLatencyMs] = useState<number | null>(null);
  const [chatHistory, setChatHistory] = useState<ChatMessageEntry[]>(() => {
    try {
      const stored = localStorage.getItem(CHAT_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  // Real Device Telemetry, Background Continuity & Persistent Timers
  const [batteryLevel, setBatteryLevel] = useState<number>(-1);
  const [batteryCharging, setBatteryCharging] = useState<boolean>(false);
  const [backgroundModeEnabled, setBackgroundModeEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(BG_MODE_STORAGE_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [backgroundSessionActive, setBackgroundSessionActive] = useState<boolean>(false);
  const [activeTimers, setActiveTimers] = useState<ActiveTimer[]>(() => {
    try {
      const stored = localStorage.getItem(TIMERS_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          const now = Date.now();
          return parsed.map((t: any) => ({
            ...t,
            endsAt: typeof t.endsAt === 'number' ? t.endsAt : now + (Number(t.remainingSeconds) || 0) * 1000,
          }));
        }
      }
    } catch {}
    return [];
  });

  // Workspace Tab & Real Contacts State
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('assistant');
  const [contacts, setContacts] = useState<ContactItem[]>(() => {
    try {
      const stored = localStorage.getItem(CONTACTS_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (c: ContactItem) => !['c1', 'c2', 'c3', 'c4', 'c5', 'c6'].includes(c.id)
          );
        }
      }
    } catch {}
    return INITIAL_CONTACTS;
  });
  const [calendarEvents, setCalendarEvents] = useState<CalendarEventItem[]>(() => {
    try {
      const stored = localStorage.getItem(CALENDAR_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return INITIAL_CALENDAR;
  });
  const [notes, setNotes] = useState<NoteItem[]>(() => {
    try {
      const stored = localStorage.getItem(NOTES_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return INITIAL_NOTES;
  });

  const [photoHistory, setPhotoHistory] = useState<PhotoHistoryItem[]>(() => {
    try {
      const stored = localStorage.getItem(PHOTO_HISTORY_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });

  // Real-Time Phone Notifications State (Zero Mock Data)
  const [phoneDeviceId] = useState<string>(() => getOrCreatePhoneDeviceId());
  const [phoneNotifications, setPhoneNotifications] = useState<PhoneNotificationItem[]>(() =>
    loadSavedNotifications()
  );
  const [autoReadNotifications, setAutoReadNotifications] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(AUTO_READ_NOTIFS_STORAGE_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [notificationStreamState, setNotificationStreamState] = useState<'connected' | 'reconnecting'>(
    'connected'
  );
  const [isAnalyzingNotifications, setIsAnalyzingNotifications] = useState(false);
  const [notificationBriefing, setNotificationBriefing] = useState<string | null>(null);

  // Real Gmail State (Access token strictly in memory — zero persistence, zero mock emails)
  const [gmailUserEmail, setGmailUserEmail] = useState<string | null>(null);
  const [gmailHasAccessToken, setGmailHasAccessToken] = useState<boolean>(false);
  const [isGmailSigningIn, setIsGmailSigningIn] = useState<boolean>(false);
  const [isGmailLoading, setIsGmailLoading] = useState<boolean>(false);
  const [gmailEmails, setGmailEmails] = useState<GmailEmailItem[]>([]);
  const [gmailReport, setGmailReport] = useState<GmailIntelligenceReport | null>(null);
  const [gmailError, setGmailError] = useState<string | null>(null);
  const [gmailSearchQuery, setGmailSearchQuery] = useState<string>('');

  // Real Device Hardware Control & WhatsApp Automation State
  const [deviceControlState, setDeviceControlState] = useState<DeviceControlState>(() => {
    const hw = readNativeDeviceHardwareStatus();
    return {
      flashlightOn: Boolean(hw?.flashlightOn),
      volumePercent: typeof hw?.volumePercent === 'number' ? hw.volumePercent : 85,
      muted: false,
      brightnessPercent: 100,
      wakeLockActive: true,
      hasNativeApkBridge: hasNativeDeviceControlBridge() || hasNativeAndroidNotificationBridge(),
      androidNotifAccess: isNativeNotificationAccessGranted(),
    };
  });
  const [waConfig, setWaConfig] = useState<WhatsAppAutomationConfig>(() => loadWhatsAppConfig());
  const [waLogs, setWaLogs] = useState<WhatsAppAutoReplyLog[]>(() => loadWhatsAppLogs());

  const autoReadNotifsRef = useRef(autoReadNotifications);
  const waConfigRef = useRef(waConfig);
  const userSalutationRef = useRef(formatUserAddress(userProfile));
  useEffect(() => {
    autoReadNotifsRef.current = autoReadNotifications;
    try {
      localStorage.setItem(AUTO_READ_NOTIFS_STORAGE_KEY, String(autoReadNotifications));
    } catch {}
  }, [autoReadNotifications]);
  useEffect(() => {
    waConfigRef.current = waConfig;
    saveWhatsAppConfig(waConfig);
  }, [waConfig]);
  useEffect(() => {
    saveWhatsAppLogs(waLogs);
  }, [waLogs]);
  useEffect(() => {
    userSalutationRef.current = formatUserAddress(userProfile);
  }, [userProfile]);

  // Permissions state (pre-authorized by default; zero runtime prompts)
  const [permissions, setPermissions] = useState<Record<PermissionId, PermissionGrant>>(INITIAL_PERMISSIONS);
  const [, setAuditLogs] = useState<AuditLogEntry[]>([
    {
      id: 'log-init',
      timestamp: new Date().toISOString(),
      action: 'Inicio del Núcleo J.A.R.V.I.S. Omni-IA',
      biometricScore: 100,
      authorized: true,
      details: 'Gemini 4 Hydrogen, Grok Web y enlace nativo del teléfono inicializados.',
      status: 'SYSTEM_EXEC',
    },
  ]);

  // Workspace & Modal State
  const [floatingMode, setFloatingMode] = useState<'window' | 'orb'>('window');
  const [showSidebarMenu, setShowSidebarMenu] = useState<boolean>(false);
  const [wakeWordOnly, setWakeWordOnly] = useState<boolean>(() => jarvisSpeech.getWakeWordOnly());
  const [showMessageOverlay, setShowMessageOverlay] = useState<boolean>(false);
  const [messageOverlayDraft, setMessageOverlayDraft] = useState<MessageOverlayDraft | null>(null);
  const [showInstalledSplash, setShowInstalledSplash] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return Boolean(
      hasNativeDeviceControlBridge() ||
        window.matchMedia?.('(display-mode: standalone)').matches ||
        (window.navigator as any)?.standalone
    );
  });
  const [tiktokOpenExternal, setTiktokOpenExternal] = useState<boolean>(false);
  const [sphereSplitExternal, setSphereSplitExternal] = useState<boolean>(false);
  const [timeOfDayMode, setTimeOfDayMode] = useState<TimeOfDayMode>('auto');
  const [isListening, setIsListening] = useState(false);
  const [lastTranscript, setLastTranscript] = useState('');
  const [assistantResponse, setAssistantResponse] = useState(
    'A su entera disposición, señor. Todos los sistemas del dispositivo y el núcleo Omni-IA operan con serenidad y precisión.'
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isCameraAnalyzing, setIsCameraAnalyzing] = useState(false);
  const [showPhoneLinkModal, setShowPhoneLinkModal] = useState(false);
  const [phoneLinkModalTab, setPhoneLinkModalTab] = useState<'link' | 'contacts' | 'install'>('link');
  const lastAutoFetchedTokenRef = useRef<string | null>(null);

  const openPhoneLinkModal = (tab: 'link' | 'contacts' | 'install' = 'link') => {
    setPhoneLinkModalTab(tab);
    setShowPhoneLinkModal(true);
  };

  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const fallbackAnimIntervalRef = useRef<any>(null);
  const lastAudioTickRef = useRef<number>(0);
  const lastPitchTickRef = useRef<number>(0);

  // Persist contacts, chat, timers, calendar, notes & background preference
  useEffect(() => {
    try {
      localStorage.setItem(CONTACTS_STORAGE_KEY, JSON.stringify(contacts));
    } catch {}
  }, [contacts]);

  useEffect(() => {
    try {
      localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(chatHistory));
    } catch {}
  }, [chatHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(TIMERS_STORAGE_KEY, JSON.stringify(activeTimers));
    } catch {}
  }, [activeTimers]);

  useEffect(() => {
    try {
      localStorage.setItem(CALENDAR_STORAGE_KEY, JSON.stringify(calendarEvents));
    } catch {}
  }, [calendarEvents]);

  useEffect(() => {
    try {
      localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
    } catch {}
  }, [notes]);

  useEffect(() => {
    try {
      localStorage.setItem(BG_MODE_STORAGE_KEY, String(backgroundModeEnabled));
    } catch {}
  }, [backgroundModeEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem(PHOTO_HISTORY_STORAGE_KEY, JSON.stringify(photoHistory.slice(0, 24)));
    } catch {
      try {
        localStorage.setItem(PHOTO_HISTORY_STORAGE_KEY, JSON.stringify(photoHistory.slice(0, 8)));
      } catch {}
    }
  }, [photoHistory]);

  useEffect(() => {
    saveNotificationsList(phoneNotifications);
  }, [phoneNotifications]);

  // Real-time subscription to incoming phone notifications (SSE + Android NotificationListenerService)
  useEffect(() => {
    const mergeIncoming = (incoming: PhoneNotificationItem) => {
      let added = false;
      setPhoneNotifications((prev) => {
        if (prev.some((n) => n.id === incoming.id)) return prev;
        added = true;
        return [incoming, ...prev].slice(0, 60);
      });
      if (added) {
        addAuditLog({
          action: `Aviso Recibido: ${incoming.appName}`,
          biometricScore: 100,
          authorized: true,
          details: `${incoming.title} (${incoming.priority.toUpperCase()})`,
          status: 'SYSTEM_EXEC',
        });
        if (autoReadNotifsRef.current) {
          const alertPhrase =
            incoming.spokenAlert ||
            `Notificación de ${incoming.appName}. ${incoming.title}${incoming.body ? `: ${incoming.body}` : ''}`;
          setAssistantResponse(alertPhrase);
          jarvisSpeech.enqueueSpeak(alertPhrase);
        }
        if (waConfigRef.current.enabled && isWhatsAppNotification(incoming)) {
          evaluateAndAutoReplyWhatsApp({
            notification: incoming,
            config: waConfigRef.current,
            ownerName: userSalutationRef.current,
            deviceId: phoneDeviceId,
          })
            .then((logEntry) => {
              if (!logEntry) return;
              setWaLogs((prev) => [logEntry, ...prev].slice(0, 50));
              addAuditLog({
                action: `WhatsApp Auto: ${logEntry.senderName}`,
                permissionUsed: 'whatsapp.auto',
                biometricScore: 100,
                authorized: true,
                details: logEntry.reason,
                status: 'SYSTEM_EXEC',
              });
              if (
                waConfigRef.current.autoReadAloud &&
                (logEntry.status === 'sent_native' || logEntry.status === 'queued_apk')
              ) {
                jarvisSpeech.enqueueSpeak(
                  `Respondí automáticamente a ${logEntry.senderName} por WhatsApp.`
                );
              }
            })
            .catch(() => {});
        }
      }
    };

    const unsub = subscribeRealtimeNotifications(
      phoneDeviceId,
      mergeIncoming,
      setNotificationStreamState
    );

    fetch(`/api/phone/notifications?deviceId=${encodeURIComponent(phoneDeviceId)}`)
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data?.notifications) && data.notifications.length > 0) {
          setPhoneNotifications((prev) => {
            const byId = new Map<string, PhoneNotificationItem>();
            for (const item of data.notifications as PhoneNotificationItem[]) {
              byId.set(item.id, item);
            }
            for (const item of prev) {
              if (!byId.has(item.id)) byId.set(item.id, item);
            }
            return Array.from(byId.values())
              .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
              .slice(0, 60);
          });
        }
      })
      .catch(() => {});

    return () => {
      unsub();
    };
  }, [phoneDeviceId]);

  // Subscribe to Firebase Auth state for Gmail (in-memory token only, isolated per user's phone)
  useEffect(() => {
    const unsubGmail = initGmailAuth(
      (user) => {
        setGmailUserEmail(user.email || null);
        const token = getGmailAccessToken();
        setGmailHasAccessToken(Boolean(token));
        if (token && lastAutoFetchedTokenRef.current !== token) {
          lastAutoFetchedTokenRef.current = token;
          handleRefreshAndAnalyzeGmail().catch(() => {});
        }
      },
      () => {
        setGmailHasAccessToken(false);
      }
    );
    return () => unsubGmail();
  }, []);

  const appendPhotoHistory = (
    imageBase64: string,
    source: 'camera' | 'facial',
    caption: string
  ) => {
    if (!imageBase64) return;
    const entry: PhotoHistoryItem = {
      id: `pic-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      imageBase64,
      timestamp: new Date().toISOString(),
      source,
      caption,
    };
    setPhotoHistory((prev) => [entry, ...prev].slice(0, 24));
  };

  // Subscribe to J.A.R.V.I.S. active neural speech state & Background MediaSession
  useEffect(() => {
    const unsubSpeech = jarvisSpeech.subscribeSpeakingState(setIsSpeaking);
    const unsubBg = backgroundSession.subscribe(setBackgroundSessionActive);
    backgroundSession.setHandlers({
      onPlay: () => {
        jarvisSpeech.unlockAudio();
        jarvisSpeech.startListening(true);
      },
      onPause: () => {
        jarvisSpeech.stopSpeaking(false);
      },
      onStop: () => {
        jarvisSpeech.stopSpeaking(false);
        jarvisSpeech.stopListening();
      },
    });
    return () => {
      unsubSpeech();
      unsubBg();
    };
  }, []);

  // Auto-activate background audio keep-alive on first user gesture when enabled
  useEffect(() => {
    if (!backgroundModeEnabled) {
      backgroundSession.disable();
      return;
    }
    const activateOnGesture = () => {
      jarvisSpeech.unlockAudio();
      backgroundSession.enable();
      requestScreenWakeLock();
    };
    window.addEventListener('pointerdown', activateOnGesture, { once: true, passive: true });
    window.addEventListener('keydown', activateOnGesture, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', activateOnGesture);
      window.removeEventListener('keydown', activateOnGesture);
    };
  }, [backgroundModeEnabled]);

  // Initial mount: User Profile, Voiceprint, Battery Telemetry, Wake Lock, Audio Analyser
  useEffect(() => {
    const savedUser = getSavedUserProfile();
    const savedVp = getSavedVoiceprint();
    const savedFace = getSavedFaceProfile();
    setFaceProfile(savedFace);

    if (savedUser) {
      setUserProfile(savedUser);
      setVoiceActor(savedUser.voiceActor);
      jarvisSpeech.setVoiceActor(savedUser.voiceActor, false);
      jarvisSpeech.setAssistanceTone(savedUser.assistanceTone);
      jarvisSpeech.setUserSalutation(formatUserAddress(savedUser));
    }

    // Open native install modal cleanly if ?install=1 is explicitly requested
    try {
      const urlParams = new URLSearchParams(window.location.search);
      const autoInstallParam = urlParams.get('install');
      if (autoInstallParam === '1' || autoInstallParam === 'true') {
        setPhoneLinkModalTab('install');
        setShowPhoneLinkModal(true);
      }
    } catch {}

    if (savedVp) {
      setVoiceProfile(savedVp);
      setShowEnrollmentModal(false);
      if (!savedUser && savedVp.ownerName && savedVp.ownerName !== 'Tony Stark') {
        const migrated = saveUserProfile({
          name: savedVp.ownerName,
          title: '',
          assistanceTone: 'british_butler',
          voiceActor: jarvisSpeech.getVoiceActor(),
        });
        setUserProfile(migrated);
        jarvisSpeech.setUserSalutation(formatUserAddress(migrated));
      }
    } else {
      // Silently create default owner voiceprint without opening permission or calibration popups
      const defaultProfile: VoiceprintProfile = {
        id: `vp-default-${Date.now()}`,
        ownerName: savedUser ? formatUserAddress(savedUser) : 'Señor Usuario',
        enrolledAt: new Date().toISOString(),
        activationPhrase: 'Jarvis',
        fundamentalFrequency: 138,
        frequencyRange: [105, 175],
        spectralSignature: new Array(24).fill(0.42),
        zeroCrossingRate: 0.08,
        energyMean: 0.25,
        sampleCount: 1,
      };
      saveVoiceprint(defaultProfile);
      setVoiceProfile(defaultProfile);
    }

    initLiveAudioAnalyser();
    requestScreenWakeLock();

    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'camera' as PermissionName })
        .then((res) => {
          if (res.state === 'granted') {
            setPermissions((prev) => ({
              ...prev,
              'camera.capture': {
                id: 'camera.capture',
                status: 'GRANTED',
                grantedAt: new Date().toISOString(),
              },
            }));
          }
        })
        .catch(() => {});
    }

    let unsubBattery: (() => void) | null = null;
    subscribeBatteryTelemetry((info) => {
      setBatteryLevel(info.level);
      setBatteryCharging(info.charging);
    }).then((unsub) => {
      unsubBattery = unsub;
    });

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        jarvisSpeech.unlockAudio();
        requestScreenWakeLock();
        if (backgroundModeEnabled && !backgroundSession.isActive()) {
          backgroundSession.enable();
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      cleanupLiveAudio();
      releaseScreenWakeLock();
      jarvisSpeech.stopListening();
      if (unsubBattery) unsubBattery();
    };
  }, []);

  // Live timestamp-accurate countdown ticker (survives background throttling & app switching)
  useEffect(() => {
    if (activeTimers.length === 0) return;

    const evaluateTimers = () => {
      const now = Date.now();
      setActiveTimers((prev) => {
        if (prev.length === 0) return prev;
        const next: ActiveTimer[] = [];
        for (const t of prev) {
          const remaining = Math.max(0, Math.ceil((t.endsAt - now) / 1000));
          if (remaining <= 0) {
            playTimerAlarmSound();
            triggerHaptic([200, 100, 200, 100, 300]);
            const msg = `${formatUserAddress(userProfile)}, el temporizador "${t.label}" ha finalizado.`;
            sendRealPhoneNotification('J.A.R.V.I.S.', msg);
            setAssistantResponse(msg);
            setChatHistory((prevChat) => [
              ...prevChat.slice(-59),
              {
                id: `msg-tmr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                sender: 'J.A.R.V.I.S.',
                aiMode: 'jarvis',
                text: msg,
                timestamp: new Date().toISOString(),
              },
            ]);
            jarvisSpeech.speak(msg);
          } else {
            next.push({ ...t, remainingSeconds: remaining });
          }
        }
        return next;
      });
    };

    evaluateTimers();
    const timerInterval = setInterval(evaluateTimers, 1000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') evaluateTimers();
    };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      clearInterval(timerInterval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [activeTimers.length, userProfile]);

  // Speech recognition handlers (fresh closure on state updates)
  const commandHandlerRef = useRef<(cmd: string) => void>(() => {});
  useEffect(() => {
    commandHandlerRef.current = handleVoiceCommand;
  });

  useEffect(() => {
    jarvisSpeech.setHandlers({
      onStart: () => setIsListening(true),
      onEnd: () => setIsListening(false),
      onResult: (transcript, isFinal) => {
        setLastTranscript(transcript);
        if (isFinal) {
          commandHandlerRef.current(transcript);
        }
      },
      onError: (err) => {
        console.warn('Speech recognition warning:', err);
      },
    });
  }, []);

  const startAnalyserWithStream = (stream: MediaStream) => {
    if (fallbackAnimIntervalRef.current) {
      clearInterval(fallbackAnimIntervalRef.current);
      fallbackAnimIntervalRef.current = null;
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }

    streamRef.current = stream;

    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = 0.8;
    source.connect(analyser);
    analyserRef.current = analyser;

    const buffer = new Float32Array(analyser.fftSize);
    const freqData = new Uint8Array(analyser.frequencyBinCount);

    const loop = () => {
      if (!analyserRef.current || !audioCtxRef.current) return;

      const now = performance.now();
      if (now - lastAudioTickRef.current > 50) {
        lastAudioTickRef.current = now;

        analyserRef.current.getFloatTimeDomainData(buffer);
        analyserRef.current.getByteFrequencyData(freqData);

        let sumSquares = 0;
        for (let i = 0; i < buffer.length; i += 4) {
          sumSquares += buffer[i] * buffer[i];
        }
        const rms = Math.sqrt(sumSquares / (buffer.length / 4));
        setLiveAudioLevel(Math.min(1, rms * 4.5));

        if (now - lastPitchTickRef.current > 200) {
          lastPitchTickRef.current = now;
          const pitch = autoCorrelate(buffer, audioCtxRef.current.sampleRate);
          if (pitch > 65 && pitch < 450) {
            setLiveF0(Math.round(pitch));
          }
        }

        const bands = extractSpectralBands(freqData, 24);
        setLiveSpectrum(bands);
      }

      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);
  };

  const isMicPermissionGranted = async (): Promise<boolean> => {
    try {
      if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
        const res = await navigator.permissions.query({ name: 'microphone' as PermissionName });
        return res.state === 'granted';
      }
    } catch {}
    return false;
  };

  const initLiveAudioAnalyser = async () => {
    const startAmbientFallback = () => {
      if (fallbackAnimIntervalRef.current) clearInterval(fallbackAnimIntervalRef.current);
      fallbackAnimIntervalRef.current = setInterval(() => {
        setLiveAudioLevel(0.12 + Math.sin(Date.now() / 400) * 0.08);
      }, 90);
    };

    try {
      const granted = await isMicPermissionGranted();
      if (!granted) {
        startAmbientFallback();
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      startAnalyserWithStream(stream);
    } catch {
      startAmbientFallback();
    }
  };

  const ensureMicStream = async (allowPrompt = true): Promise<MediaStream | null> => {
    const existing = streamRef.current;
    const hasLiveTrack =
      existing && existing.getAudioTracks().some((t) => t.readyState === 'live' && t.enabled);
    if (hasLiveTrack && existing) {
      return existing;
    }
    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      return null;
    }
    if (!allowPrompt) {
      const granted = await isMicPermissionGranted();
      if (!granted) {
        return null;
      }
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      try {
        startAnalyserWithStream(stream);
      } catch {}
      return stream;
    } catch {
      try {
        const basicStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        try {
          startAnalyserWithStream(basicStream);
        } catch {}
        return basicStream;
      } catch {
        return null;
      }
    }
  };

  const cleanupLiveAudio = () => {
    if (fallbackAnimIntervalRef.current) clearInterval(fallbackAnimIntervalRef.current);
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
    }
  };

  const handleToggleBackgroundMode = async () => {
    jarvisSpeech.unlockAudio();
    if (backgroundModeEnabled && backgroundSessionActive) {
      setBackgroundModeEnabled(false);
      backgroundSession.disable();
    } else {
      setBackgroundModeEnabled(true);
      await backgroundSession.enable();
      await requestRealNotificationPermission();
      requestScreenWakeLock();
    }
  };

  const toggleListening = () => {
    jarvisSpeech.unlockAudio();
    if (backgroundModeEnabled && !backgroundSession.isActive()) {
      backgroundSession.enable();
    }
    if (isListening) {
      jarvisSpeech.stopListening();
      setIsListening(false);
    } else {
      const success = jarvisSpeech.startListening(true, true);
      if (success) setIsListening(true);
    }
  };

  // Mini-Mic 1: Activar modo palabra clave "Jarvis" (usable dentro y fuera en Orbe)
  const handleActivateJarvisWakeMic = () => {
    jarvisSpeech.unlockAudio();
    if (backgroundModeEnabled && !backgroundSession.isActive()) {
      backgroundSession.enable();
    }
    if (isListening && wakeWordOnly) {
      jarvisSpeech.stopListening();
      setIsListening(false);
      return;
    }
    setWakeWordOnly(true);
    jarvisSpeech.setWakeWordOnly(true);
    if (!isListening) {
      const ok = jarvisSpeech.startListening(true, true);
      if (ok) setIsListening(true);
    }
  };

  // Mini-Mic 2: Micrófono manual para hablar directamente tú con J.A.R.V.I.S.
  const handleToggleDirectTalkMic = () => {
    jarvisSpeech.unlockAudio();
    if (backgroundModeEnabled && !backgroundSession.isActive()) {
      backgroundSession.enable();
    }
    if (isListening && !wakeWordOnly) {
      jarvisSpeech.stopListening();
      setIsListening(false);
      return;
    }
    setWakeWordOnly(false);
    jarvisSpeech.setWakeWordOnly(false);
    if (!isListening) {
      const ok = jarvisSpeech.startListening(true, true);
      if (ok) setIsListening(true);
    }
  };

  // Superposición in-app para redactar/responder mensajes sin salir de J.A.R.V.I.S.
  const openMessageOverlay = (draft?: {
    mode?: 'whatsapp' | 'sms';
    contactName?: string;
    phone?: string;
    text?: string;
    incomingNotification?: PhoneNotificationItem | null;
  }) => {
    setMessageOverlayDraft({
      mode: draft?.mode || 'whatsapp',
      contactName: draft?.contactName || '',
      phone: draft?.phone || '',
      text: draft?.text || '',
      incomingNotification: draft?.incomingNotification || null,
    });
    setShowMessageOverlay(true);
  };

  const handleSendMessageFromOverlay = async (payload: {
    mode: 'whatsapp' | 'sms';
    contactName: string;
    phone: string;
    text: string;
    incomingNotification?: PhoneNotificationItem | null;
  }) => {
    const cleanText = payload.text.trim();
    if (!cleanText) return;
    const recipientLabel = payload.contactName.trim() || payload.phone.trim() || 'Contacto';

    if (payload.incomingNotification && payload.mode === 'whatsapp') {
      await handleReplyToIncomingWhatsApp(payload.incomingNotification, cleanText);
      return;
    }

    if (payload.mode === 'whatsapp') {
      sendRealWhatsApp(payload.phone.trim(), cleanText);
      setWaLogs((prev) => [
        {
          id: `walog-${Date.now()}`,
          notificationId: `overlay-${Date.now()}`,
          senderName: recipientLabel,
          incomingText: 'Redactado en superposición J.A.R.V.I.S.',
          replyText: cleanText,
          status: 'suggested' as const,
          reason: `Mensaje preparado y enviado para ${recipientLabel} desde la vista superpuesta.`,
          timestamp: new Date().toISOString(),
        },
        ...prev,
      ].slice(0, 50));
    } else {
      sendRealSMS(payload.phone.trim(), cleanText);
    }

    const spokenConfirmation = `Mensaje para ${recipientLabel} procesado sin salir de J.A.R.V.I.S.`;
    setAssistantResponse(spokenConfirmation);
    addAuditLog({
      action: `${payload.mode === 'whatsapp' ? 'WhatsApp' : 'SMS'} Superpuesto: ${recipientLabel}`,
      permissionUsed: 'whatsapp.auto',
      biometricScore: 100,
      authorized: true,
      details: cleanText,
      status: 'SUCCESS',
    });
    jarvisSpeech.speak(spokenConfirmation);
  };

  const handleImportRealContacts = async (): Promise<string> => {
    const salutation = formatUserAddress(userProfile);
    if (!isContactPickerSupported()) {
      return `La importación directa del selector de contactos requiere Android Chrome o la app instalada en su smartphone, ${salutation}. Mientras tanto, puede decirme directamente el número para llamar o enviar WhatsApp.`;
    }
    try {
      const imported = await importRealPhoneContacts();
      if (imported.length === 0) {
        return `No seleccionó ningún contacto de su teléfono, ${salutation}.`;
      }
      setContacts((prev) => {
        const existingPhones = new Set(prev.map((c) => c.phone));
        const uniqueNew = imported.filter((c) => !existingPhones.has(c.phone));
        return [...uniqueNew, ...prev];
      });
      addAuditLog({
        action: `Contactos Reales Importados (${imported.length})`,
        permissionUsed: 'contacts.read',
        biometricScore: 99,
        authorized: true,
        details: imported.map((c) => c.name).slice(0, 5).join(', '),
        status: 'SUCCESS',
      });
      return `He importado ${imported.length} contacto${imported.length === 1 ? '' : 's'} real${imported.length === 1 ? '' : 'es'} de su teléfono (${imported
        .map((c) => c.name)
        .slice(0, 3)
        .join(', ')}), ${salutation}. Ya puede pedirme llamarles o enviarles WhatsApp por voz.`;
    } catch (err: any) {
      return `No se pudo abrir el selector de contactos del teléfono (${err?.message || 'cancelado'}), ${salutation}.`;
    }
  };

  const handleRefreshNotifications = async () => {
    try {
      const resp = await fetch(
        `/api/phone/notifications?deviceId=${encodeURIComponent(phoneDeviceId)}`
      );
      const data = await resp.json();
      if (Array.isArray(data?.notifications)) {
        setPhoneNotifications((prev) => {
          const byId = new Map<string, PhoneNotificationItem>();
          for (const item of data.notifications as PhoneNotificationItem[]) {
            byId.set(item.id, item);
          }
          for (const item of prev) {
            if (!byId.has(item.id)) byId.set(item.id, item);
          }
          return Array.from(byId.values())
            .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
            .slice(0, 60);
        });
      }
    } catch {}
  };

  const handleAnalyzeAllNotifications = async (): Promise<string> => {
    const salutation = formatUserAddress(userProfile);
    setIsAnalyzingNotifications(true);
    try {
      const result = await analyzeNotificationsBriefing(
        phoneDeviceId,
        phoneNotifications,
        salutation
      );
      const summary =
        result?.spokenSummary ||
        `No hay notificaciones nuevas en tu teléfono en este momento, ${salutation}.`;
      setNotificationBriefing(summary);
      setAssistantResponse(summary);
      jarvisSpeech.speak(summary);
      return summary;
    } catch {
      const fallback = `No se pudo analizar las notificaciones del teléfono ahora mismo, ${salutation}.`;
      setNotificationBriefing(fallback);
      return fallback;
    } finally {
      setIsAnalyzingNotifications(false);
    }
  };

  const handleReadSingleNotification = (item: PhoneNotificationItem) => {
    setPhoneNotifications((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, read: true } : n))
    );
    const phrase =
      item.spokenAlert ||
      `Notificación de ${item.appName}. ${item.title}${item.body ? `: ${item.body}` : ''}`;
    setAssistantResponse(phrase);
    jarvisSpeech.speak(phrase);
  };

  const handleMarkAllNotificationsRead = () => {
    setPhoneNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const handleDeleteNotification = (id: string) => {
    setPhoneNotifications((prev) => prev.filter((n) => n.id !== id));
    fetch(
      `/api/phone/notifications?deviceId=${encodeURIComponent(phoneDeviceId)}&id=${encodeURIComponent(id)}`,
      { method: 'DELETE' }
    ).catch(() => {});
  };

  const handleClearNotifications = () => {
    setPhoneNotifications([]);
    setNotificationBriefing(null);
    fetch(`/api/phone/notifications?deviceId=${encodeURIComponent(phoneDeviceId)}`, {
      method: 'DELETE',
    }).catch(() => {});
  };

  const handleRefreshAndAnalyzeGmail = async (queryOverride?: string): Promise<string> => {
    const salutation = formatUserAddress(userProfile);
    const activeQuery = queryOverride !== undefined ? queryOverride : gmailSearchQuery;
    if (!getGmailAccessToken()) {
      setGmailHasAccessToken(false);
      setActiveTab('gmail');
      const promptMsg = `Para consultar sus correos en Gmail, conecte su correo en la pestaña Correo sin salir de J.A.R.V.I.S., ${salutation}.`;
      setAssistantResponse(promptMsg);
      jarvisSpeech.speak(promptMsg);
      return promptMsg;
    }

    setIsGmailLoading(true);
    setGmailError(null);
    try {
      const { userEmail, emails } = await fetchRealGmailEmails(activeQuery, 22);
      if (userEmail) setGmailUserEmail(userEmail);
      setGmailEmails(emails);
      const report = await analyzeGmailWithJarvis(
        userEmail || gmailUserEmail || '',
        emails,
        activeQuery,
        salutation
      );
      setGmailReport(report);
      const summary = report.spokenSummary || `He revisado ${emails.length} correos en tu bandeja, ${salutation}.`;
      setAssistantResponse(summary);
      jarvisSpeech.speak(summary);
      addAuditLog({
        action: activeQuery ? `Gmail Búsqueda: "${activeQuery}"` : 'Análisis Real de Gmail',
        biometricScore: 100,
        authorized: true,
        details: `${emails.length} hilos analizados · ${report.ignoredPeople.length} personas esperando respuesta.`,
        status: 'SUCCESS',
      });
      return summary;
    } catch (err: any) {
      if (err instanceof GmailAuthRequiredError) {
        setGmailHasAccessToken(false);
      }
      const msg = err?.message || 'No se pudo consultar Gmail en este momento.';
      setGmailError(msg);
      return msg;
    } finally {
      setIsGmailLoading(false);
    }
  };

  const handleGmailSignIn = async (email?: string) => {
    setIsGmailSigningIn(true);
    setGmailError(null);
    try {
      const res = await signInWithGmail(email);
      if (res) {
        setGmailUserEmail(res.user.email || null);
        setGmailHasAccessToken(Boolean(res.accessToken));
        if (res.accessToken) {
          lastAutoFetchedTokenRef.current = res.accessToken;
        }
        await handleRefreshAndAnalyzeGmail(gmailSearchQuery);
      }
    } catch (err: any) {
      setGmailError(err?.message || 'No se pudo vincular el correo en este momento.');
      setGmailHasAccessToken(false);
    } finally {
      setIsGmailSigningIn(false);
    }
  };

  const handleGmailSignOut = async () => {
    await signOutGmail();
    setGmailHasAccessToken(false);
    setGmailUserEmail(null);
    setGmailEmails([]);
    setGmailReport(null);
    setGmailError(null);
  };

  const handleDeviceControl = async (
    action: DeviceControlActionType,
    value?: number,
    appName?: string
  ): Promise<string> => {
    const salutation = formatUserAddress(userProfile);
    let feedback = `Control del dispositivo actualizado, ${salutation}.`;

    if (action === 'flashlight_on' || action === 'flashlight_off' || action === 'flashlight_toggle') {
      const targetOn =
        action === 'flashlight_toggle' ? !deviceControlState.flashlightOn : action === 'flashlight_on';
      const res = await setRealFlashlight(targetOn);
      setDeviceControlState((prev) => ({ ...prev, flashlightOn: res.ok ? res.state : false }));
      feedback = res.ok
        ? `Linterna ${res.state ? 'encendida' : 'apagada'} en tu dispositivo, ${salutation}.`
        : `Tu navegador actual bloqueó el control del flash trasero; instala el APK Android para controlarlo en todo momento, ${salutation}.`;
    } else if (action === 'volume_set') {
      const pct = Math.max(0, Math.min(100, Math.round(value ?? 80)));
      const res = setRealDeviceVolume(pct, 'music');
      setDeviceControlState((prev) => ({
        ...prev,
        volumePercent: res.percent,
        muted: res.percent === 0,
      }));
      feedback = res.appliedNative
        ? `Volumen físico del teléfono ajustado al ${res.percent}%, ${salutation}.`
        : `Volumen de audio ajustado al ${res.percent}%, ${salutation}.`;
    } else if (
      action === 'volume_up' ||
      action === 'volume_down' ||
      action === 'volume_mute' ||
      action === 'volume_unmute'
    ) {
      const dirMap = {
        volume_up: 'up',
        volume_down: 'down',
        volume_mute: 'mute',
        volume_unmute: 'unmute',
      } as const;
      const res = adjustRealDeviceVolume(dirMap[action]);
      setDeviceControlState((prev) => {
        const nextPct =
          typeof res.percent === 'number'
            ? res.percent
            : action === 'volume_up'
            ? Math.min(100, prev.volumePercent + 15)
            : action === 'volume_down'
            ? Math.max(0, prev.volumePercent - 15)
            : action === 'volume_mute'
            ? 0
            : Math.max(40, prev.volumePercent);
        return {
          ...prev,
          volumePercent: nextPct,
          muted: action === 'volume_mute' || nextPct === 0,
        };
      });
      if (action === 'volume_mute') {
        jarvisSpeech.stopSpeaking(false);
        feedback = `Audio del dispositivo silenciado, ${salutation}.`;
      } else if (action === 'volume_unmute') {
        feedback = `Sonido del dispositivo reactivado, ${salutation}.`;
      } else {
        feedback = `Volumen ${action === 'volume_up' ? 'subido' : 'bajado'}, ${salutation}.`;
      }
    } else if (action === 'brightness_set') {
      const pct = Math.max(20, Math.min(100, Math.round(value ?? 85)));
      const res = setRealDeviceBrightness(pct);
      setDeviceControlState((prev) => ({ ...prev, brightnessPercent: res.percent }));
      feedback = `Brillo de pantalla ajustado al ${res.percent}%, ${salutation}.`;
    } else if (action === 'wakelock_toggle') {
      const next = !deviceControlState.wakeLockActive;
      if (next) {
        await requestScreenWakeLock();
      } else {
        await releaseScreenWakeLock();
      }
      setDeviceControlState((prev) => ({ ...prev, wakeLockActive: next }));
      feedback = next
        ? `Pantalla mantenida encendida, ${salutation}.`
        : `Bloqueo de pantalla estándar restaurado, ${salutation}.`;
    } else if (
      action === 'open_wifi_settings' ||
      action === 'open_bluetooth_settings' ||
      action === 'open_sound_settings' ||
      action === 'open_display_settings' ||
      action === 'open_device_settings'
    ) {
      const panelMap = {
        open_wifi_settings: 'wifi',
        open_bluetooth_settings: 'bluetooth',
        open_sound_settings: 'sound',
        open_display_settings: 'display',
        open_device_settings: 'settings',
      } as const;
      const opened = openDeviceSettingsPanel(panelMap[action]);
      feedback = opened
        ? `Abriendo panel nativo de ajustes del teléfono, ${salutation}.`
        : `Los ajustes directos del sistema requieren abrir la app desde Android o su APK nativo, ${salutation}.`;
    } else if (action === 'launch_app' && appName) {
      launchDeviceApp(appName as any);
      feedback = `Abriendo ${appName} en tu dispositivo, ${salutation}.`;
    }

    addAuditLog({
      action: `Control Dispositivo: ${action}`,
      permissionUsed: 'device.control',
      biometricScore: 100,
      authorized: true,
      details: feedback,
      status: 'SUCCESS',
    });
    return feedback;
  };

  const handleReplyToIncomingWhatsApp = async (
    item: PhoneNotificationItem,
    replyText: string
  ) => {
    const clean = replyText.trim();
    if (!clean) return;
    if (item.notificationKey) {
      const res = await sendWhatsAppReplyBridge(item.notificationKey, clean, phoneDeviceId);
      if (res === 'sent_native' || res === 'queued_apk') {
        const logEntry: WhatsAppAutoReplyLog = {
          id: `walog-${Date.now()}`,
          notificationId: item.id,
          notificationKey: item.notificationKey,
          senderName: item.title,
          incomingText: item.body,
          replyText: clean,
          status: res,
          reason:
            res === 'sent_native'
              ? 'Respuesta enviada directamente desde el puente Android.'
              : 'Respuesta enviada al servicio Android conectado.',
          timestamp: new Date().toISOString(),
        };
        setWaLogs((prev) => [logEntry, ...prev].slice(0, 50));
        setPhoneNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, read: true } : n))
        );
        jarvisSpeech.speak(`Respondido a ${item.title} por WhatsApp.`);
        return;
      }
    }
    const matched = contacts.find((c) =>
      c.name.toLowerCase().includes((item.title || '').toLowerCase())
    );
    sendRealWhatsApp(matched?.phone || '', clean);
    setWaLogs((prev) => [
      {
        id: `walog-${Date.now()}`,
        notificationId: item.id,
        senderName: item.title,
        incomingText: item.body,
        replyText: clean,
        status: 'suggested' as const,
        reason: 'Abierto en WhatsApp para enviar manualmente (requiere APK para envío silencioso).',
        timestamp: new Date().toISOString(),
      },
      ...prev,
    ].slice(0, 50));
  };

  const openWorkspaceTab = (appName?: string | null) => {
    if (
      appName === 'whatsapp' ||
      appName === 'notifications' ||
      appName === 'gmail' ||
      appName === 'calendar' ||
      appName === 'camera' ||
      appName === 'notes' ||
      appName === 'biometrics' ||
      appName === 'imageStudio' ||
      appName === 'diagnostics'
    ) {
      setActiveTab(appName);
    } else {
      setActiveTab('assistant');
    }
  };

  const handleAddManualContact = (contact: Omit<ContactItem, 'id'>) => {
    const newContact: ContactItem = {
      ...contact,
      id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setContacts((prev) => [newContact, ...prev]);
    addAuditLog({
      action: `Contacto Real Guardado: ${newContact.name}`,
      biometricScore: 100,
      authorized: true,
      details: `Número vinculado: ${newContact.phone}`,
      status: 'SUCCESS',
    });
  };

  const handleDeleteContact = (id: string) => {
    setContacts((prev) => prev.filter((c) => c.id !== id));
  };

  const handleAddTimer = (seconds: number, label: string) => {
    if (backgroundModeEnabled && !backgroundSession.isActive()) {
      backgroundSession.enable();
    }
    const safeSeconds = Math.max(1, Math.round(seconds));
    setActiveTimers((prev) => [
      ...prev,
      {
        id: `tmr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        label,
        remainingSeconds: safeSeconds,
        totalSeconds: safeSeconds,
        endsAt: Date.now() + safeSeconds * 1000,
      },
    ]);
    triggerHaptic([50, 30, 50]);
  };

  const appendChatMessages = (
    userText: string,
    jarvisText: string,
    mode?: AICoreMode,
    sources?: GroundingSource[]
  ) => {
    const now = new Date().toISOString();
    const userMsg: ChatMessageEntry = {
      id: `msg-u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: 'Usuario',
      text: userText,
      timestamp: now,
    };
    const jarvisMsg: ChatMessageEntry = {
      id: `msg-j-${Date.now() + 1}-${Math.random().toString(36).slice(2, 6)}`,
      sender: 'J.A.R.V.I.S.',
      aiMode: mode || aiMode,
      text: jarvisText,
      timestamp: now,
      sources,
    };
    setChatHistory((prev) => [...prev.slice(-58), userMsg, jarvisMsg]);
  };

  const handleExportChatHistory = () => {
    const { filename, count } = exportChatHistoryAsTxt(
      chatHistory,
      voiceProfile?.ownerName || 'Usuario'
    );
    addAuditLog({
      action: 'Historial de Chat Exportado (.txt)',
      biometricScore: 100,
      authorized: true,
      details: `Archivo: ${filename} (${count} mensajes).`,
      status: 'SUCCESS',
    });
    return { filename, count };
  };

  const handleSaveUserProfile = (
    updated: UserIdentityProfile,
    customSpoken?: string,
    speakGreeting = true
  ) => {
    const saved = saveUserProfile(updated);
    const fullAddress = formatUserAddress(saved);

    setUserProfile(saved);
    setVoiceActor(saved.voiceActor);
    setVoiceProfile((prev) => (prev ? { ...prev, ownerName: fullAddress } : prev));

    jarvisSpeech.setVoiceActor(saved.voiceActor, true);
    jarvisSpeech.setAssistanceTone(saved.assistanceTone);
    jarvisSpeech.setUserSalutation(fullAddress);

    const msg =
      customSpoken || ASSISTANCE_TONES[saved.assistanceTone].buildGreeting(fullAddress);
    setAssistantResponse(msg);
    if (speakGreeting) {
      jarvisSpeech.speak(msg);
    }

    addAuditLog({
      action: `Perfil Actualizado: ${fullAddress}`,
      biometricScore: 100,
      authorized: true,
      details: `Voz: ${VOICE_ACTOR_PROFILES[saved.voiceActor].name} | Tono: ${ASSISTANCE_TONES[saved.assistanceTone].label}`,
      status: 'SYSTEM_EXEC',
    });

    return msg;
  };

  const handleChangeAssistanceTone = (tone: AssistanceToneId) => {
    handleSaveUserProfile({
      ...userProfile,
      assistanceTone: tone,
    });
  };

  const handleChangeVoiceActor = (actorId: JarvisVoiceActorId, customSpoken?: string) => {
    const nextProfile = saveUserProfile({
      ...userProfile,
      voiceActor: actorId,
    });
    setUserProfile(nextProfile);
    jarvisSpeech.setVoiceActor(actorId, true);
    jarvisSpeech.setAssistanceTone(nextProfile.assistanceTone);
    setVoiceActor(actorId);
    const actorMeta = VOICE_ACTOR_PROFILES[actorId];
    const spoken = customSpoken || actorMeta.samplePhrase(formatUserAddress(nextProfile));
    setAssistantResponse(spoken);
    jarvisSpeech.speak(spoken);
    addAuditLog({
      action: `Cambio de Voz: ${actorMeta.name}`,
      biometricScore: 100,
      authorized: true,
      details: actorMeta.subtitle,
      status: 'SYSTEM_EXEC',
    });
    return spoken;
  };

  // Process voice or text command with Instant Local Reflex + Streaming Gemini 4 / Grok
  const handleVoiceCommand = async (command: string) => {
    jarvisSpeech.unlockAudio();
    const cleanCmd = command.trim();
    if (!cleanCmd) return;
    const t0 = Math.round(performance.now());

    // Impostor Voice Protection Check
    if (biometricResult?.status === 'IMPOSTOR_BLOCKED') {
      playSecurityBreach();
      triggerHaptic([120, 60, 120]);
      const warningText = `¡Alerta de seguridad! Voz no reconocida. Acceso bloqueado al teléfono por protocolo Stark.`;
      setAssistantResponse(warningText);
      jarvisSpeech.speak(warningText);
      addAuditLog({
        action: 'Intento de Acceso no Autorizado',
        biometricScore: 32,
        authorized: false,
        details: `Comando "${cleanCmd}" bloqueado por biometría vocal.`,
        status: 'BLOCKED_VOICE',
      });
      return;
    }

    playAccessGranted();
    setLastTranscript(cleanCmd);
    setWebSources([]);

    const currentSalutation = formatUserAddress(userProfile);

    // 1. INSTANT ZERO-LATENCY LOCAL REFLEX DISPATCHER (<15ms)
    const localResult = dispatchLocalCommand(cleanCmd, {
      contacts,
      calendarEvents,
      notes,
      permissions,
      timeOfDayMode,
      userSalutation: currentSalutation,
      batteryLevel,
      batteryCharging,
    });

    if (localResult.handled) {
      if (localResult.requiredPermission) {
        const permId = localResult.requiredPermission;
        setPermissions((prev) => ({
          ...prev,
          [permId]: { id: permId, status: 'GRANTED', grantedAt: new Date().toISOString() },
        }));
      }

      if (localResult.actionType === 'switch_ai_mode' && localResult.payload) {
        setAiMode(localResult.payload.mode);
      } else if (localResult.actionType === 'switch_voice_actor' && localResult.payload) {
        const targetActor: JarvisVoiceActorId = localResult.payload.toggle
          ? voiceActor === 'victor_agramunt'
            ? 'milton_wolch'
            : 'victor_agramunt'
          : localResult.payload.voiceActor;
        const spokenMsg = handleChangeVoiceActor(
          targetActor,
          localResult.payload.toggle
            ? VOICE_ACTOR_PROFILES[targetActor].samplePhrase(currentSalutation)
            : localResult.spokenResponse
        );
        setLastLatencyMs(Math.max(4, Math.round(performance.now() - t0)));
        appendChatMessages(cleanCmd, spokenMsg, 'jarvis');
        return;
      } else if (localResult.actionType === 'open_profile_setup') {
        setShowProfileModal(true);
      } else if (localResult.actionType === 'update_user_profile' && localResult.payload) {
        const mergedProfile: UserIdentityProfile = {
          ...userProfile,
          ...localResult.payload,
          configuredAt: new Date().toISOString(),
        };
        const newAddr = formatUserAddress(mergedProfile);
        const customReply =
          localResult.payload.name !== undefined
            ? `Entendido. A partir de ahora me dirigiré a usted como ${newAddr}.`
            : localResult.payload.title !== undefined
            ? `Tratamiento actualizado. Ahora es ${newAddr}.`
            : localResult.spokenResponse;
        const spokenMsg = handleSaveUserProfile(mergedProfile, customReply, true);
        setLastLatencyMs(Math.max(4, Math.round(performance.now() - t0)));
        appendChatMessages(cleanCmd, spokenMsg, 'jarvis');
        return;
      } else if (localResult.actionType === 'call' && localResult.payload) {
        dialRealPhone(localResult.payload.number);
        addAuditLog({
          action: `Llamada Real a ${localResult.payload.contactName}`,
          permissionUsed: 'phone.call',
          biometricScore: 98,
          authorized: true,
          details: `Marcador nativo lanzado para ${localResult.payload.number}.`,
          status: 'SUCCESS',
        });
      } else if (localResult.actionType === 'whatsapp' && localResult.payload) {
        openMessageOverlay({
          mode: 'whatsapp',
          contactName: localResult.payload.contactName || '',
          phone: localResult.payload.phone || '',
          text: localResult.payload.text || '',
        });
        addAuditLog({
          action: `Borrador WhatsApp Superpuesto: ${localResult.payload.contactName}`,
          biometricScore: 98,
          authorized: true,
          details: localResult.payload.text || 'Superposición abierta dentro de J.A.R.V.I.S.',
          status: 'SUCCESS',
        });
      } else if (localResult.actionType === 'sms' && localResult.payload) {
        openMessageOverlay({
          mode: 'sms',
          contactName: localResult.payload.contactName || '',
          phone: localResult.payload.phone || '',
          text: localResult.payload.text || '',
        });
        addAuditLog({
          action: `Borrador SMS Superpuesto: ${localResult.payload.contactName}`,
          biometricScore: 98,
          authorized: true,
          details: localResult.payload.text || 'Superposición abierta dentro de J.A.R.V.I.S.',
          status: 'SUCCESS',
        });
      } else if (localResult.actionType === 'maps' && localResult.payload) {
        openRealMaps(localResult.payload.query);
        addAuditLog({
          action: `Google Maps: ${localResult.payload.query}`,
          permissionUsed: 'device.location',
          biometricScore: 98,
          authorized: true,
          details: 'Navegación GPS lanzada.',
          status: 'SUCCESS',
        });
      } else if (localResult.actionType === 'media_search' && localResult.payload) {
        openRealMediaOrSearch(localResult.payload.platform, localResult.payload.query);
      } else if (localResult.actionType === 'set_timer' && localResult.payload) {
        handleAddTimer(localResult.payload.seconds, localResult.payload.label);
      } else if (localResult.actionType === 'gps_status') {
        try {
          const coords = await getRealGPSLocation();
          const gpsMsg = `Su ubicación GPS real es latitud ${coords.lat}, longitud ${coords.lng} (precisión ${coords.accuracy}m), ${currentSalutation}. Abriendo posición en Google Maps.`;
          openRealMapsAtCoords(coords.lat, coords.lng);
          setAssistantResponse(gpsMsg);
          appendChatMessages(cleanCmd, gpsMsg, 'jarvis');
          jarvisSpeech.speak(gpsMsg);
          setLastLatencyMs(Math.round(performance.now() - t0));
          return;
        } catch {
          const fallbackGps = `${currentSalutation}, el GPS del navegador requiere autorización de ubicación del dispositivo.`;
          setAssistantResponse(fallbackGps);
          appendChatMessages(cleanCmd, fallbackGps, 'jarvis');
          jarvisSpeech.speak(fallbackGps);
          return;
        }
      } else if (localResult.actionType === 'import_contacts') {
        const importMsg = await handleImportRealContacts();
        setLastLatencyMs(Math.max(4, Math.round(performance.now() - t0)));
        setAssistantResponse(importMsg);
        appendChatMessages(cleanCmd, importMsg, 'jarvis');
        jarvisSpeech.speak(importMsg);
        return;
      } else if (localResult.actionType === 'share_text') {
        const shareResult = await shareNativeText(
          'J.A.R.V.I.S.',
          assistantResponse || 'Asistente J.A.R.V.I.S. en línea.'
        );
        const shareMsg =
          shareResult === 'shared'
            ? `Contenido compartido mediante su teléfono, ${currentSalutation}.`
            : `He copiado el texto al portapapeles de su teléfono, ${currentSalutation}.`;
        setLastLatencyMs(Math.max(4, Math.round(performance.now() - t0)));
        setAssistantResponse(shareMsg);
        appendChatMessages(cleanCmd, shareMsg, 'jarvis');
        jarvisSpeech.speak(shareMsg);
        return;
      } else if (localResult.actionType === 'calendar_create' && localResult.payload) {
        const newEvt: CalendarEventItem = {
          id: `evt-${Date.now()}`,
          ...localResult.payload,
        };
        setCalendarEvents((prev) => [...prev, newEvt]);
        setActiveTab('calendar');
        addAuditLog({
          action: `Cita Agendada: ${newEvt.title}`,
          permissionUsed: 'calendar.write',
          biometricScore: 98,
          authorized: true,
          details: `${newEvt.date} a las ${newEvt.time}.`,
          status: 'SUCCESS',
        });
      } else if (localResult.actionType === 'calendar_read') {
        setActiveTab('calendar');
      } else if (localResult.actionType === 'note_create' && localResult.payload) {
        const newNote: NoteItem = {
          id: `note-${Date.now()}`,
          ...localResult.payload,
          createdAt: new Date().toISOString(),
        };
        setNotes((prev) => [newNote, ...prev]);
        setActiveTab('notes');
      } else if (localResult.actionType === 'set_wallpaper' && localResult.payload) {
        setTimeOfDayMode(localResult.payload.mode);
      } else if (localResult.actionType === 'open_app' && localResult.payload) {
        openWorkspaceTab(localResult.payload.app);
      } else if (localResult.actionType === 'toggle_tiktok') {
        const nextOpen =
          typeof localResult.payload?.open === 'boolean'
            ? localResult.payload.open
            : !tiktokOpenExternal;
        setTiktokOpenExternal(nextOpen);
        setActiveTab('assistant');
      } else if (localResult.actionType === 'toggle_news_sphere') {
        const nextSplit =
          typeof localResult.payload?.split === 'boolean'
            ? localResult.payload.split
            : true;
        setSphereSplitExternal(nextSplit);
        setActiveTab('assistant');
      } else if (localResult.actionType === 'open_playstore') {
        openPhoneLinkModal('install');
      } else if (localResult.actionType === 'face_scan') {
        setFaceModalMode(localResult.payload?.mode === 'enroll' ? 'enroll' : faceProfile ? 'verify' : 'enroll');
        setShowFaceModal(true);
      } else if (localResult.actionType === 'read_notifications') {
        setActiveTab('notifications');
        if (localResult.payload?.analyze) {
          const summaryMsg = await handleAnalyzeAllNotifications();
          setLastLatencyMs(Math.max(4, Math.round(performance.now() - t0)));
          appendChatMessages(cleanCmd, summaryMsg, 'jarvis');
          return;
        }
      } else if (localResult.actionType === 'gmail_check' || localResult.actionType === 'gmail_search') {
        setActiveTab('gmail');
        const q = localResult.actionType === 'gmail_search' ? String(localResult.payload?.query || '') : '';
        if (q) setGmailSearchQuery(q);
        const summaryMsg = await handleRefreshAndAnalyzeGmail(q);
        setLastLatencyMs(Math.max(4, Math.round(performance.now() - t0)));
        appendChatMessages(cleanCmd, summaryMsg, 'jarvis');
        return;
      } else if (localResult.actionType === 'device_control' && localResult.payload?.controlTarget) {
        const ctrlMsg = await handleDeviceControl(
          localResult.payload.controlTarget,
          localResult.payload.value,
          localResult.payload.appName
        );
        setLastLatencyMs(Math.max(4, Math.round(performance.now() - t0)));
        setAssistantResponse(ctrlMsg);
        appendChatMessages(cleanCmd, ctrlMsg, 'jarvis');
        if (localResult.payload.controlTarget !== 'volume_mute') {
          jarvisSpeech.speak(ctrlMsg);
        }
        return;
      } else if (localResult.actionType === 'whatsapp_read') {
        setActiveTab('whatsapp');
        const waItems = phoneNotifications.filter(isWhatsAppNotification);
        const waReadMsg =
          waItems.length === 0
            ? `No tienes mensajes nuevos de WhatsApp registrados todavía, ${currentSalutation}.`
            : `Tienes ${waItems.length} mensaje${waItems.length === 1 ? '' : 's'} reciente${
                waItems.length === 1 ? '' : 's'
              } de WhatsApp. El último es de ${waItems[0].title}: "${waItems[0].body}".`;
        setLastLatencyMs(Math.max(4, Math.round(performance.now() - t0)));
        setAssistantResponse(waReadMsg);
        appendChatMessages(cleanCmd, waReadMsg, 'jarvis');
        jarvisSpeech.speak(waReadMsg);
        return;
      } else if (localResult.actionType === 'whatsapp_auto_reply' && localResult.payload) {
        if (typeof localResult.payload.enable === 'boolean') {
          setWaConfig((prev) => ({ ...prev, enabled: localResult.payload.enable }));
          setActiveTab('whatsapp');
        } else if (localResult.payload.replyLastText) {
          const waItems = phoneNotifications.filter(isWhatsAppNotification);
          if (waItems.length > 0) {
            await handleReplyToIncomingWhatsApp(waItems[0], localResult.payload.replyLastText);
          } else {
            sendRealWhatsApp('', localResult.payload.replyLastText);
          }
        }
      } else if (localResult.actionType === 'export_history') {
        const { filename } = handleExportChatHistory();
        const exportMsg = `${localResult.spokenResponse} (${filename})`;
        setLastLatencyMs(Math.max(4, Math.round(performance.now() - t0)));
        setAssistantResponse(exportMsg);
        appendChatMessages(cleanCmd, exportMsg, 'jarvis');
        jarvisSpeech.speak(localResult.spokenResponse);
        return;
      } else if (localResult.actionType === 'open_diagnostics') {
        setActiveTab('diagnostics');
        if (localResult.payload?.autoHeal) {
          fetch('/api/system/self-heal', { method: 'POST' }).catch(() => {});
          jarvisSpeech.selfHealSpeechEngine(true).catch(() => {});
          setLastLatencyMs(Math.max(4, Math.round(performance.now() - t0)));
          setAssistantResponse(localResult.spokenResponse);
          appendChatMessages(cleanCmd, localResult.spokenResponse, 'jarvis');
          return;
        }
      } else if (localResult.actionType === 'open_message_overlay') {
        openMessageOverlay({ mode: 'whatsapp' });
      }

      setLastLatencyMs(Math.max(4, Math.round(performance.now() - t0)));
      setAssistantResponse(localResult.spokenResponse);
      appendChatMessages(cleanCmd, localResult.spokenResponse, 'jarvis');
      jarvisSpeech.speak(localResult.spokenResponse);
      return;
    }

    // 2. ULTRA-FAST STREAMING GEMINI 4 HYDROGEN / GROK / OMNI BACKEND
    setIsProcessing(true);
    setAssistantResponse('');

    const requestPayload = {
      prompt: cleanCmd,
      aiMode,
      voiceActorId: voiceActor,
      assistanceTone: userProfile.assistanceTone,
      userProfile: { name: userProfile.name, title: userProfile.title },
      useLiveWeb,
      userSalutation: currentSalutation,
      grantedPermissions: Object.fromEntries(
        Object.entries(permissions).map(([k, v]) => [k, v.status === 'GRANTED'])
      ),
      deviceContext: {
        date: new Date().toLocaleDateString('es-ES', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        }),
        time: new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
        batteryLevel:
          batteryLevel >= 0
            ? `${batteryLevel}%${batteryCharging ? ' (cargando)' : ''}`
            : 'No reportada por navegador',
        currentApp: activeTab === 'assistant' ? null : activeTab,
        activeTimersCount: activeTimers.length,
        contacts: contacts.slice(0, 8).map((c) => ({ name: c.name, phone: c.phone })),
        upcomingEvents: calendarEvents.slice(0, 5).map((e) => `${e.date} ${e.time}: ${e.title}`),
        notesCount: notes.length,
      },
      history: chatHistory.slice(-8).map((m) => ({ sender: m.sender, text: m.text })),
      voiceprintVerified: true,
    };

    const runProcessFallback = async () => {
      const resp = await fetch('/api/assistant/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestPayload),
      });
      const raw = await resp.text();
      let data: any = {};
      try {
        data = JSON.parse(raw);
      } catch {
        throw new Error(`HTTP ${resp.status}`);
      }
      if (!resp.ok) {
        throw new Error(data?.error || `HTTP ${resp.status}`);
      }
      return data;
    };

    try {
      let streamedText = '';
      let spokenUpToIndex = 0;
      let startedStreamSpeech = false;
      let finalPayload: any = null;

      try {
        const response = await fetch('/api/assistant/stream', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestPayload),
        });

        if (!response.ok || !response.body) {
          let errMsg = `HTTP ${response.status}`;
          try {
            const errJson = await response.json();
            if (errJson?.error) errMsg = errJson.error;
          } catch {}
          throw new Error(errMsg);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let streamError: string | null = null;

        const flushCompletedSentences = () => {
          const unspoken = streamedText.slice(spokenUpToIndex);
          if (unspoken.length < 18) return;
          const match = unspoken.match(/^([\s\S]*?[.!?¡¿]\s+|[\s\S]*?\n+)/);
          if (match && match[1].trim().length >= 12) {
            const sentence = match[1].trim();
            spokenUpToIndex += match[1].length;
            if (!startedStreamSpeech) {
              jarvisSpeech.stopSpeaking(false);
              startedStreamSpeech = true;
            }
            jarvisSpeech.enqueueSpeak(sentence);
          }
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const events = buffer.split('\n\n');
          buffer = events.pop() || '';

          for (const ev of events) {
            const lines = ev.split('\n');
            let eventType = 'message';
            let dataLine = '';
            for (const line of lines) {
              if (line.startsWith('event: ')) eventType = line.slice(7).trim();
              if (line.startsWith('data: ')) dataLine += line.slice(6);
            }
            if (!dataLine) continue;

            try {
              const parsed = JSON.parse(dataLine);
              if (eventType === 'chunk' && parsed.text) {
                streamedText += parsed.text;
                setAssistantResponse(streamedText);
                flushCompletedSentences();
              } else if (eventType === 'done') {
                finalPayload = parsed;
              } else if (eventType === 'error') {
                streamError = parsed.error || 'Error neuronal';
              }
            } catch {}
          }

          if (streamError) {
            throw new Error(streamError);
          }
        }
      } catch (streamErr) {
        if (streamedText.trim()) {
          throw streamErr;
        }
        // Clean automatic fallback to /api/assistant/process if stream failed before producing output
        finalPayload = await runProcessFallback();
      }

      setIsProcessing(false);
      const totalMs = Math.round(performance.now() - t0);
      setLastLatencyMs(totalMs);

      const finalText =
        finalPayload?.responseText ||
        streamedText ||
        `Solicitud completada, ${currentSalutation}.`;
      setAssistantResponse(finalText);
      appendChatMessages(cleanCmd, finalText, aiMode, finalPayload?.sources);

      if (finalPayload?.sources?.length) {
        setWebSources(finalPayload.sources);
      }

      if (Array.isArray(finalPayload?.actions)) {
        finalPayload.actions.forEach((act: JarvisAction) => {
          executeJarvisAction(act, 98);
        });
      }

      const remainingSpeech = finalText.slice(spokenUpToIndex).trim();
      if (startedStreamSpeech) {
        if (remainingSpeech) {
          jarvisSpeech.enqueueSpeak(remainingSpeech);
        }
      } else {
        jarvisSpeech.speak(finalText);
      }
    } catch {
      setIsProcessing(false);
      fetch('/api/system/self-heal', { method: 'POST' }).catch(() => {});
      const fallback = `A su servicio, ${currentSalutation}. Enlace remoto recalibrado en segundo plano; puede continuar dándome órdenes o abrir Ajustes IA para revisar el diagnóstico.`;
      setAssistantResponse(fallback);
      appendChatMessages(cleanCmd, fallback, aiMode);
      jarvisSpeech.speak(fallback);
    }
  };

  // Execute native smartphone action (from Gemini 4 tool calling or UI)
  const executeJarvisAction = (action: JarvisAction, bioScore = 95) => {
    switch (action.type) {
      case 'call_contact': {
        const contactName = action.contactName || 'Contacto';
        const matched = contacts.find((c) =>
          c.name.toLowerCase().includes(contactName.toLowerCase())
        );
        const num = action.phoneNumber || matched?.phone;
        if (!num) {
          const msg = `No dispongo de un número real para ${contactName}. Dígame el número completo o importe sus contactos del teléfono.`;
          setAssistantResponse(msg);
          jarvisSpeech.speak(msg);
          break;
        }
        dialRealPhone(num);
        addAuditLog({
          action: `Llamada Real a ${matched?.name || contactName}`,
          permissionUsed: 'phone.call',
          biometricScore: bioScore,
          authorized: true,
          details: `Marcación nativa ${num}.`,
          status: 'SUCCESS',
        });
        break;
      }

      case 'send_whatsapp': {
        const contactName = action.contactName || '';
        const matched = contacts.find((c) =>
          c.name.toLowerCase().includes(contactName.toLowerCase())
        );
        openMessageOverlay({
          mode: 'whatsapp',
          contactName: matched?.name || contactName,
          phone: action.phoneNumber || matched?.phone || '',
          text: action.message || action.content || '',
        });
        break;
      }

      case 'send_sms': {
        const contactName = action.contactName || '';
        const matched = contacts.find((c) =>
          c.name.toLowerCase().includes(contactName.toLowerCase())
        );
        openMessageOverlay({
          mode: 'sms',
          contactName: matched?.name || contactName,
          phone: action.phoneNumber || matched?.phone || '',
          text: action.message || action.content || '',
        });
        break;
      }

      case 'open_maps': {
        openRealMaps(action.query || action.location || 'Torre Stark');
        break;
      }

      case 'open_youtube': {
        openRealMediaOrSearch('youtube', action.query || 'Iron Man');
        break;
      }

      case 'open_spotify': {
        openRealMediaOrSearch('spotify', action.query || 'AC DC');
        break;
      }

      case 'open_web_search': {
        openRealMediaOrSearch('google', action.query || '');
        break;
      }

      case 'set_timer': {
        handleAddTimer(Number(action.seconds) || 30, action.title || 'Alarma Stark');
        break;
      }

      case 'create_calendar_event': {
        const newEvent: CalendarEventItem = {
          id: `evt-${Date.now()}`,
          title: action.title || 'Nueva Reunión',
          date: action.date || new Date().toISOString().split('T')[0],
          time: action.time || '16:00',
          location: action.location || 'Torre Stark',
          priority: 'ALTA',
          category: 'Misión',
        };
        setCalendarEvents((prev) => [...prev, newEvent]);
        setActiveTab('calendar');
        addAuditLog({
          action: `Cita Agendada: ${newEvent.title}`,
          permissionUsed: 'calendar.write',
          biometricScore: bioScore,
          authorized: true,
          details: `Fecha ${newEvent.date} a las ${newEvent.time}.`,
          status: 'SUCCESS',
        });
        break;
      }

      case 'import_contacts': {
        handleImportRealContacts().then((msg) => {
          setAssistantResponse(msg);
          jarvisSpeech.speak(msg);
        });
        break;
      }

      case 'create_note': {
        const newNote: NoteItem = {
          id: `note-${Date.now()}`,
          title: action.title || 'Nota Rápida',
          content: action.content || action.message || 'Sin contenido',
          createdAt: new Date().toISOString(),
          tags: ['Voz', 'Stark'],
        };
        setNotes((prev) => [newNote, ...prev]);
        setActiveTab('notes');
        break;
      }

      case 'open_app': {
        if (action.appName && action.appName !== 'phone') {
          openWorkspaceTab(action.appName);
        }
        break;
      }

      case 'vibrate_phone': {
        triggerHaptic(action.pattern || [100, 50, 100]);
        break;
      }

      case 'analyze_camera_view': {
        setActiveTab('camera');
        break;
      }

      case 'read_notifications': {
        setActiveTab('notifications');
        handleAnalyzeAllNotifications();
        break;
      }

      case 'gmail_check':
      case 'gmail_search': {
        setActiveTab('gmail');
        const q = action.type === 'gmail_search' ? String(action.query || '') : '';
        if (q) setGmailSearchQuery(q);
        handleRefreshAndAnalyzeGmail(q);
        break;
      }

      case 'device_control': {
        const target = (action.controlTarget || 'open_device_settings') as DeviceControlActionType;
        handleDeviceControl(target, action.value, action.appName);
        break;
      }

      case 'whatsapp_read': {
        setActiveTab('whatsapp');
        const waItems = phoneNotifications.filter(isWhatsAppNotification);
        if (waItems.length > 0) {
          const phrase = `Último WhatsApp de ${waItems[0].title}: ${waItems[0].body}`;
          setAssistantResponse(phrase);
          jarvisSpeech.speak(phrase);
        }
        break;
      }

      case 'whatsapp_auto_reply': {
        if (typeof action.value === 'number') {
          setWaConfig((prev) => ({ ...prev, enabled: action.value !== 0 }));
          setActiveTab('whatsapp');
        } else if (action.message) {
          const waItems = phoneNotifications.filter(isWhatsAppNotification);
          if (waItems.length > 0) {
            handleReplyToIncomingWhatsApp(waItems[0], String(action.message));
          } else {
            sendRealWhatsApp(action.phoneNumber || '', String(action.message));
          }
        }
        break;
      }

      default:
        break;
    }
  };

  const addAuditLog = (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => {
    const logItem: AuditLogEntry = {
      ...entry,
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
    };
    setAuditLogs((prev) => [logItem, ...prev]);
  };

  const handleGrantPermission = (id: PermissionId, isOneTime = false) => {
    setPermissions((prev) => ({
      ...prev,
      [id]: {
        id,
        status: 'GRANTED',
        grantedAt: new Date().toISOString(),
        isOneTime,
      },
    }));
    playPermissionGrantedSound();
    addAuditLog({
      action: `Permiso Autorizado: ${id}`,
      permissionUsed: id,
      biometricScore: 100,
      authorized: true,
      details: isOneTime ? 'Concedido para un único uso.' : 'Concedido permanentemente.',
      status: 'SYSTEM_EXEC',
    });
  };

  const handleSimulateImpostor = () => {
    playSecurityBreach();
    triggerHaptic([150, 80, 150]);
    const fakeScore = Math.floor(Math.random() * 20 + 25);
    setBiometricResult({
      verified: false,
      score: fakeScore,
      pitchMatch: 20,
      spectralMatch: 30,
      liveF0: 240,
      status: 'IMPOSTOR_BLOCKED',
      timestamp: new Date().toISOString(),
    });

    const alertMsg = `¡ALERTA DE SEGURIDAD! Voz no reconocida (${fakeScore}% de coincidencia con ${voiceProfile?.ownerName || 'el propietario'}). Mandos bloqueados.`;
    setAssistantResponse(alertMsg);
    jarvisSpeech.speak(alertMsg);

    addAuditLog({
      action: 'Simulación de Impostor Detectada',
      biometricScore: fakeScore,
      authorized: false,
      details: `Voz ajena bloqueada por el sistema biométrico de J.A.R.V.I.S.`,
      status: 'BLOCKED_VOICE',
    });
  };

  const handleAnalyzeCameraSnapshot = async (
    imageBase64: string,
    customPrompt?: string
  ): Promise<string | null> => {
    setIsCameraAnalyzing(true);
    setAssistantResponse('Analizando imagen de la cámara...');
    appendPhotoHistory(
      imageBase64,
      'camera',
      customPrompt ? `Cámara: ${customPrompt}` : 'Captura de Cámara J.A.R.V.I.S.'
    );

    const visionPrompt =
      customPrompt ||
      'Observa cuidadosamente esta imagen capturada por la cámara del dispositivo y describe con claridad y precisión lo que ves (objetos principales, texto visible, entorno o detalles relevantes) en 2 a 4 frases en español.';

    try {
      const response = await fetch('/api/assistant/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: visionPrompt,
          aiMode,
          voiceActorId: voiceActor,
          assistanceTone: userProfile.assistanceTone,
          userProfile: { name: userProfile.name, title: userProfile.title },
          userSalutation: formatUserAddress(userProfile),
          capturedImageBase64: imageBase64,
          grantedPermissions: Object.fromEntries(
            Object.entries(permissions).map(([k, v]) => [k, v.status === 'GRANTED'])
          ),
          voiceprintVerified: true,
        }),
      });

      const rawText = await response.text();
      let data: any = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        data = {};
      }
      setIsCameraAnalyzing(false);

      if (!response.ok) {
        const errText = data.error || `Error del servidor (${response.status}). Inténtalo de nuevo.`;
        setAssistantResponse(errText);
        return errText;
      }

      if (data.responseText) {
        setAssistantResponse(data.responseText);
        appendChatMessages(customPrompt ? `Cámara: ${customPrompt}` : 'Análisis de Cámara', data.responseText, aiMode);
        if (data.latencyMs) setLastLatencyMs(data.latencyMs);
        jarvisSpeech.speak(data.responseText);
        return data.responseText;
      }
      const errText = data.error || 'No se recibió descripción de visión para esta captura.';
      setAssistantResponse(errText);
      return errText;
    } catch {
      setIsCameraAnalyzing(false);
      const text = 'No se pudo completar el análisis visual por un fallo de red. Inténtalo de nuevo.';
      setAssistantResponse(text);
      jarvisSpeech.speak(text);
      return text;
    }
  };

  const jarvisStatus: 'IDLE' | 'LISTENING' | 'PROCESSING' | 'ALERT' | 'SPEAKING' =
    biometricResult?.status === 'IMPOSTOR_BLOCKED'
      ? 'ALERT'
      : isProcessing
      ? 'PROCESSING'
      : isSpeaking
      ? 'SPEAKING'
      : isListening
      ? 'LISTENING'
      : 'IDLE';

  const brightnessDimOpacity = Math.max(
    0,
    Math.min(0.65, (100 - deviceControlState.brightnessPercent) / 115)
  );

  return (
    <div className="relative w-screen h-screen bg-[#02050c] overflow-hidden font-sans select-none">
      {brightnessDimOpacity > 0.01 && (
        <div
          className="fixed inset-0 z-[999] bg-black pointer-events-none transition-opacity duration-200"
          style={{ opacity: brightnessDimOpacity }}
          aria-hidden="true"
        />
      )}
      {floatingMode === 'orb' ? (
        <div className="relative w-full h-full flex flex-col items-center justify-center">
          <DynamicBackground mode={timeOfDayMode} />
          <div className="relative z-10 text-center space-y-3 px-6">
            <p className="text-xs font-mono uppercase tracking-[0.25em] text-cyan-300/80">
              J.A.R.V.I.S. · Modo Orbe en Segundo Plano
            </p>
            <button
              type="button"
              onClick={() => {
                playHoloClick();
                setFloatingMode('window');
              }}
              className="px-4 py-2 rounded-xl bg-slate-900/80 hover:bg-cyan-500 hover:text-slate-950 border border-cyan-500/40 text-cyan-300 text-xs font-semibold transition-colors cursor-pointer"
            >
              Restaurar Interfaz J.A.R.V.I.S.
            </button>
          </div>
          <FloatingArcOrb
            isVisible={true}
            onExpand={() => setFloatingMode('window')}
            status={jarvisStatus}
            audioLevel={liveAudioLevel}
            isListening={isListening}
            wakeWordOnly={wakeWordOnly}
            biometricScore={biometricResult?.score ?? 98}
            onActivateJarvisWakeMic={handleActivateJarvisWakeMic}
            onToggleDirectTalkMic={handleToggleDirectTalkMic}
            onOpenSidebar={() => setShowSidebarMenu(true)}
            onOpenMessageOverlay={() => openMessageOverlay({ mode: 'whatsapp' })}
          />
        </div>
      ) : (
        <JarvisWorkspace
          activeTab={activeTab}
          onChangeTab={setActiveTab}
          onMinimizeToOrb={() => setFloatingMode('orb')}
          onOpenSidebar={() => setShowSidebarMenu(true)}
          onOpenMessageOverlay={openMessageOverlay}
          onActivateJarvisWakeMic={handleActivateJarvisWakeMic}
          onToggleDirectTalkMic={handleToggleDirectTalkMic}
          wakeWordOnly={wakeWordOnly}
          onSetWakeWordOnly={setWakeWordOnly}
          isListening={isListening}
          onToggleListening={toggleListening}
          lastTranscript={lastTranscript}
          assistantResponse={assistantResponse}
          isProcessing={isProcessing}
          status={jarvisStatus}
          liveAudioLevel={liveAudioLevel}
          liveF0={liveF0}
          liveSpectrum={liveSpectrum}
          biometricResult={biometricResult}
          masterProfile={voiceProfile}
          onSendManualCommand={handleVoiceCommand}
          onSimulateImpostorVoice={handleSimulateImpostor}
          onRecalibrateVoice={() => setShowEnrollmentModal(true)}
          biometricThreshold={biometricThreshold}
          onSetBiometricThreshold={setBiometricThreshold}
          permissions={permissions}
          onRequestPermission={(id) => {
            handleGrantPermission(id, false);
          }}
          contacts={contacts}
          calendarEvents={calendarEvents}
          onAddCalendarEvent={(evt) => {
            const item: CalendarEventItem = {
              ...evt,
              id: `evt-${Date.now()}`,
            };
            setCalendarEvents((prev) => [...prev, item]);
          }}
          notes={notes}
          onAddNote={(note) => {
            const item: NoteItem = {
              ...note,
              id: `note-${Date.now()}`,
              createdAt: new Date().toISOString(),
            };
            setNotes((prev) => [item, ...prev]);
          }}
          onDeleteNote={(id) => setNotes((prev) => prev.filter((n) => n.id !== id))}
          onAnalyzeCameraSnapshot={handleAnalyzeCameraSnapshot}
          isCameraAnalyzing={isCameraAnalyzing}
          aiMode={aiMode}
          onChangeAiMode={setAiMode}
          useLiveWeb={useLiveWeb}
          onToggleLiveWeb={() => setUseLiveWeb(!useLiveWeb)}
          sources={webSources}
          lastLatencyMs={lastLatencyMs}
          activeTimers={activeTimers}
          chatHistory={chatHistory}
          onExportHistory={handleExportChatHistory}
          onClearHistory={() => setChatHistory([])}
          voiceActor={voiceActor}
          onChangeVoiceActor={(actor) => handleChangeVoiceActor(actor)}
          userProfile={userProfile}
          onOpenProfileModal={() => setShowProfileModal(true)}
          onChangeAssistanceTone={handleChangeAssistanceTone}
          timeOfDayMode={timeOfDayMode}
          onChangeTimeOfDayMode={setTimeOfDayMode}
          onOpenPhoneLinkModal={openPhoneLinkModal}
          batteryLevel={batteryLevel}
          batteryCharging={batteryCharging}
          backgroundModeEnabled={backgroundModeEnabled}
          backgroundSessionActive={backgroundSessionActive}
          onToggleBackgroundMode={handleToggleBackgroundMode}
          onEnsureMicStream={ensureMicStream}
          faceProfile={faceProfile}
          faceResult={faceResult}
          onOpenFaceModal={(mode) => {
            setFaceModalMode(mode);
            setShowFaceModal(true);
          }}
          onToggleFaceAutoScan={(enabled) => {
            const updated = setFaceAutoScanOnLaunch(enabled);
            if (updated) setFaceProfile(updated);
          }}
          onClearFaceProfile={() => {
            clearFaceProfile();
            setFaceProfile(null);
            setFaceResult(null);
          }}
          photoHistory={photoHistory}
          onDeletePhoto={(id) => setPhotoHistory((prev) => prev.filter((p) => p.id !== id))}
          onClearPhotoHistory={() => setPhotoHistory([])}
          phoneDeviceId={phoneDeviceId}
          phoneNotifications={phoneNotifications}
          autoReadNotifications={autoReadNotifications}
          onToggleAutoReadNotifications={() => setAutoReadNotifications((v) => !v)}
          notificationStreamState={notificationStreamState}
          isAnalyzingNotifications={isAnalyzingNotifications}
          notificationBriefing={notificationBriefing}
          onAnalyzeAllNotifications={async () => {
            await handleAnalyzeAllNotifications();
          }}
          onReadSingleNotification={handleReadSingleNotification}
          onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
          onDeleteNotification={handleDeleteNotification}
          onClearNotifications={handleClearNotifications}
          onRefreshNotifications={handleRefreshNotifications}
          gmailUserEmail={gmailUserEmail}
          gmailHasAccessToken={gmailHasAccessToken}
          isGmailSigningIn={isGmailSigningIn}
          isGmailLoading={isGmailLoading}
          gmailEmails={gmailEmails}
          gmailReport={gmailReport}
          gmailError={gmailError}
          gmailSearchQuery={gmailSearchQuery}
          onGmailSearchQueryChange={setGmailSearchQuery}
          onGmailSignIn={handleGmailSignIn}
          onGmailSignOut={handleGmailSignOut}
          onGmailRefreshAndAnalyze={async (q) => {
            await handleRefreshAndAnalyzeGmail(q);
          }}
          onSpeakText={(txt) => {
            setAssistantResponse(txt);
            jarvisSpeech.speak(txt);
          }}
          deviceControlState={deviceControlState}
          onDeviceControl={handleDeviceControl}
          waConfig={waConfig}
          waLogs={waLogs}
          onUpdateWaConfig={setWaConfig}
          onSendManualWhatsApp={(phone, text) => {
            sendRealWhatsApp(phone, text);
            addAuditLog({
              action: `WhatsApp Enviado (${phone || 'Selector'})`,
              permissionUsed: 'whatsapp.auto',
              biometricScore: 100,
              authorized: true,
              details: text,
              status: 'SUCCESS',
            });
          }}
          onReplyToIncomingWhatsApp={handleReplyToIncomingWhatsApp}
          onClearWaLogs={() => setWaLogs([])}
          tiktokOpenExternal={tiktokOpenExternal}
          onToggleTikTokExternal={(open) =>
            setTiktokOpenExternal((prev) => (typeof open === 'boolean' ? open : !prev))
          }
          sphereSplitExternal={sphereSplitExternal}
          onToggleSphereSplitExternal={(split) =>
            setSphereSplitExternal((prev) => (typeof split === 'boolean' ? split : !prev))
          }
        />
      )}

      {/* First-Time Identification, Profile & Voice Calibration Modal */}
      <VoiceEnrollmentModal
        isOpen={showEnrollmentModal}
        initialProfile={userProfile}
        onEnrollmentComplete={(profile, newUserProfile) => {
          setVoiceProfile(profile);
          setUserProfile(newUserProfile);
          setVoiceActor(newUserProfile.voiceActor);
          jarvisSpeech.setUserSalutation(formatUserAddress(newUserProfile));
          jarvisSpeech.setAssistanceTone(newUserProfile.assistanceTone);
          setShowEnrollmentModal(false);
          setAssistantResponse(
            ASSISTANCE_TONES[newUserProfile.assistanceTone].buildGreeting(
              formatUserAddress(newUserProfile)
            )
          );
          setBiometricResult({
            verified: true,
            score: 100,
            pitchMatch: 100,
            spectralMatch: 100,
            liveF0: profile.fundamentalFrequency,
            status: 'VERIFIED',
            timestamp: new Date().toISOString(),
          });
        }}
      />

      {/* Facial Recognition Entry & Enrollment Modal */}
      <FaceRecognitionModal
        isOpen={showFaceModal}
        mode={faceModalMode}
        existingFaceProfile={faceProfile}
        userProfile={userProfile}
        onVerified={(result, profile, greetingText, capturedPhotoBase64) => {
          setFaceResult(result);
          setFaceProfile(profile);
          
          let finalGreeting = greetingText;
          if (biometricResult?.status === 'IMPOSTOR_BLOCKED') {
            setBiometricResult({
              verified: true,
              score: Math.max(95, result.confidence),
              pitchMatch: 95,
              spectralMatch: 95,
              liveF0: 140,
              status: 'VERIFIED',
              timestamp: new Date().toISOString(),
            });
            finalGreeting = `Rostro verificado con éxito (${result.confidence}%). Protocolo de impostor desactivado. Mandos restaurados, ${formatUserAddress(userProfile)}.`;
          }

          setAssistantResponse(finalGreeting);
          jarvisSpeech.speak(finalGreeting);
          appendPhotoHistory(
            capturedPhotoBase64 || profile.referenceImageBase64,
            'facial',
            `Verificación Facial (${result.confidence}%)`
          );
          appendChatMessages('Reconocimiento Facial', finalGreeting, 'jarvis');
          addAuditLog({
            action: `Acceso Facial Verificado: ${result.matchedName}`,
            permissionUsed: 'camera.capture',
            biometricScore: result.confidence,
            authorized: true,
            details: `Método: ${result.method} · ${result.reason}`,
            status: 'SUCCESS',
          });
        }}
        onEnrolled={(newFaceProfile, result, updatedName, greetingText) => {
          setFaceProfile(newFaceProfile);
          setFaceResult(result);
          appendPhotoHistory(
            newFaceProfile.referenceImageBase64,
            'facial',
            `Registro Facial: ${updatedName}`
          );
          if (updatedName && updatedName !== userProfile.name) {
            handleSaveUserProfile(
              { ...userProfile, name: updatedName },
              greetingText,
              false
            );
          } else {
            setAssistantResponse(greetingText);
          }
          appendChatMessages(`Registro Facial: ${updatedName}`, greetingText, 'jarvis');
          addAuditLog({
            action: `Rostro Registrado: ${updatedName}`,
            permissionUsed: 'camera.capture',
            biometricScore: result.confidence,
            authorized: true,
            details: 'Bienvenida automática por reconocimiento facial activada.',
            status: 'SUCCESS',
          });
        }}
        onFallbackEnter={(greetingText) => {
          setAssistantResponse(greetingText);
        }}
        onClose={() => setShowFaceModal(false)}
      />

      {/* Profile, Name, Title, Voice & Tone Editor Modal */}
      <UserProfileModal
        isOpen={showProfileModal}
        currentProfile={userProfile}
        onSaveProfile={(updated) => handleSaveUserProfile(updated)}
        onOpenDiagnostics={() => {
          setShowProfileModal(false);
          setActiveTab('diagnostics');
        }}
        onClose={() => {
          jarvisSpeech.setVoiceActor(userProfile.voiceActor, true);
          jarvisSpeech.setAssistanceTone(userProfile.assistanceTone);
          jarvisSpeech.setUserSalutation(formatUserAddress(userProfile));
          setShowProfileModal(false);
        }}
      />

      {/* Super-Advanced Collapsible Sidebar Menu (Available inside workspace and outside in Orb mode) */}
      <JarvisSidebarMenu
        isOpen={showSidebarMenu}
        onClose={() => setShowSidebarMenu(false)}
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (floatingMode === 'orb') setFloatingMode('window');
        }}
        onOpenMessageOverlay={() => openMessageOverlay({ mode: 'whatsapp' })}
        onMinimizeToOrb={() => setFloatingMode(floatingMode === 'orb' ? 'window' : 'orb')}
        isListening={isListening}
        wakeWordOnly={wakeWordOnly}
        onActivateJarvisWakeMic={handleActivateJarvisWakeMic}
        onToggleDirectTalkMic={handleToggleDirectTalkMic}
        deviceControlState={deviceControlState}
        onDeviceControl={handleDeviceControl}
        backgroundSessionActive={backgroundSessionActive}
        onToggleBackgroundMode={handleToggleBackgroundMode}
        isOutsideOrb={floatingMode === 'orb'}
      />

      {/* Superimposed In-App Message & Reply Window (Editable with X button, zero forced app switching) */}
      <MessageOverlayModal
        isOpen={showMessageOverlay}
        draft={messageOverlayDraft}
        contacts={contacts}
        onClose={() => setShowMessageOverlay(false)}
        onSendInApp={handleSendMessageFromOverlay}
      />

      {/* Real Phone Linking, Contacts, Hardware & PWA Install Modal */}
      <RealPhoneLinkModal
        isOpen={showPhoneLinkModal}
        initialTab={phoneLinkModalTab}
        onClose={() => setShowPhoneLinkModal(false)}
        contacts={contacts}
        onImportPhoneContacts={handleImportRealContacts}
        onAddManualContact={handleAddManualContact}
        onDeleteContact={handleDeleteContact}
        batteryLevel={batteryLevel}
        batteryCharging={batteryCharging}
        backgroundModeEnabled={backgroundModeEnabled}
        backgroundSessionActive={backgroundSessionActive}
        onToggleBackgroundMode={handleToggleBackgroundMode}
      />

      <JarvisInstalledSplash
        isVisible={showInstalledSplash}
        onFinish={() => setShowInstalledSplash(false)}
      />

      <OfflineIndicator />
    </div>
  );
}
