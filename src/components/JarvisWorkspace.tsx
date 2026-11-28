import React, { useState, useRef, useEffect } from 'react';
import {
  Mic,
  Volume2,
  VolumeX,
  ShieldCheck,
  ShieldAlert,
  Send,
  Sparkles,
  Calendar,
  FileText,
  UserX,
  Globe,
  Cpu,
  Zap,
  Brain,
  MessageCircle,
  MapPin,
  Timer,
  Share2,
  Copy,
  Check,
  ExternalLink,
  SlidersHorizontal,
  Download,
  Trash2,
  MessageSquare,
  User,
  Users,
  Smartphone,
  Phone,
  Camera,
  Fingerprint,
  Sun,
  Moon,
  Sunset,
  Minimize2,
  ArrowLeft,
  Radio,
  X,
  Loader2,
  Square,
  ScanFace,
  Columns2,
  Code2,
  Images,
  Sliders,
  Bell,
  LayoutGrid,
  ChevronUp,
  ChevronDown,
  Mail,
  Newspaper,
  RefreshCw,
  Lock,
  Search,
  Film,
  PanelLeft,
  PanelRight,
  Play,
  Menu,
} from 'lucide-react';
import { ArcReactor } from './ArcReactor';
import { JarvisAnimatedLogo } from './JarvisAnimatedLogo';
import { DynamicBackground, TimeOfDayMode } from './DynamicBackground';
import { CalendarApp } from './apps/CalendarApp';
import { CameraApp } from './apps/CameraApp';
import { BiometricsApp } from './apps/BiometricsApp';
import { NotesApp } from './apps/NotesApp';
import { NotificationsApp } from './apps/NotificationsApp';
import { GmailApp } from './apps/GmailApp';
import { WhatsAppControlApp } from './apps/WhatsAppControlApp';
import { ImageStudioApp } from './apps/ImageStudioApp';
import { SystemDiagnosticsApp } from './apps/SystemDiagnosticsApp';
import {
  VoiceprintProfile,
  BiometricMatchResult,
  FaceProfile,
  FaceVerificationResult,
  PhotoHistoryItem,
  PhoneNotificationItem,
  GmailEmailItem,
  GmailIntelligenceReport,
  PermissionGrant,
  PermissionId,
  AICoreMode,
  GroundingSource,
  ActiveTimer,
  ChatMessageEntry,
  JarvisVoiceActorId,
  AssistanceToneId,
  UserIdentityProfile,
  ContactItem,
  CalendarEventItem,
  NoteItem,
  AuditLogEntry,
  DeviceControlState,
  DeviceControlActionType,
  WhatsAppAutomationConfig,
  WhatsAppAutoReplyLog,
  LiveNewsParticle,
} from '../types/jarvis';
import { ASSISTANCE_TONES, formatUserAddress } from '../services/userProfile';
import {
  playHoloClick,
  playCoreSwitchSound,
  isSoundEnabled,
  setSoundEnabled,
} from '../services/audioFx';
import {
  shareNativeText,
  copyToClipboard,
  dialRealPhone,
  sendRealWhatsApp,
  getRealDeviceInfo,
  downloadJarvisApk,
} from '../services/nativePhoneBridge';
import { jarvisSpeech, VOICE_ACTOR_PROFILES } from '../services/jarvisSpeech';
import { usePWAInstall } from '../hooks/usePWAInstall';

export type WorkspaceTab =
  | 'assistant'
  | 'whatsapp'
  | 'notifications'
  | 'gmail'
  | 'calendar'
  | 'camera'
  | 'notes'
  | 'biometrics'
  | 'imageStudio'
  | 'diagnostics';

interface JarvisWorkspaceProps {
  activeTab: WorkspaceTab;
  onChangeTab: (tab: WorkspaceTab) => void;
  onMinimizeToOrb: () => void;
  onOpenSidebar: () => void;
  onOpenMessageOverlay: (draft?: {
    mode?: 'whatsapp' | 'sms';
    contactName?: string;
    phone?: string;
    text?: string;
    incomingNotification?: PhoneNotificationItem | null;
  }) => void;
  onActivateJarvisWakeMic: () => void;
  onToggleDirectTalkMic: () => void;
  wakeWordOnly?: boolean;
  onSetWakeWordOnly?: (val: boolean) => void;
  isListening: boolean;
  onToggleListening: () => void;
  lastTranscript: string;
  assistantResponse: string;
  isProcessing: boolean;
  status: 'IDLE' | 'LISTENING' | 'PROCESSING' | 'ALERT' | 'SPEAKING';
  liveAudioLevel: number;
  liveF0: number;
  liveSpectrum: number[];
  biometricResult: BiometricMatchResult | null;
  masterProfile: VoiceprintProfile | null;
  onSendManualCommand: (cmd: string) => void;
  onSimulateImpostorVoice: () => void;
  onRecalibrateVoice: () => void;
  biometricThreshold: number;
  onSetBiometricThreshold: (val: number) => void;
  permissions: Record<PermissionId, PermissionGrant>;
  onRequestPermission: (id: PermissionId) => void;
  contacts: ContactItem[];
  calendarEvents: CalendarEventItem[];
  onAddCalendarEvent: (event: Omit<CalendarEventItem, 'id'>) => void;
  notes: NoteItem[];
  onAddNote: (note: Omit<NoteItem, 'id' | 'createdAt'>) => void;
  onDeleteNote: (id: string) => void;
  onAnalyzeCameraSnapshot: (base64: string, prompt?: string) => Promise<string | null>;
  isCameraAnalyzing: boolean;
  aiMode: AICoreMode;
  onChangeAiMode: (mode: AICoreMode) => void;
  useLiveWeb: boolean;
  onToggleLiveWeb: () => void;
  sources: GroundingSource[];
  lastLatencyMs: number | null;
  activeTimers: ActiveTimer[];
  chatHistory: ChatMessageEntry[];
  onExportHistory: () => void;
  onClearHistory: () => void;
  voiceActor: JarvisVoiceActorId;
  onChangeVoiceActor: (actor: JarvisVoiceActorId) => void;
  userProfile: UserIdentityProfile;
  onOpenProfileModal: () => void;
  onChangeAssistanceTone: (tone: AssistanceToneId) => void;
  timeOfDayMode: TimeOfDayMode;
  onChangeTimeOfDayMode: (mode: TimeOfDayMode) => void;
  onOpenPhoneLinkModal: (tab?: 'link' | 'contacts' | 'install') => void;
  batteryLevel: number;
  batteryCharging: boolean;
  backgroundModeEnabled: boolean;
  backgroundSessionActive: boolean;
  onToggleBackgroundMode: () => void;
  onEnsureMicStream: (allowPrompt?: boolean) => Promise<MediaStream | null>;
  faceProfile: FaceProfile | null;
  faceResult: FaceVerificationResult | null;
  onOpenFaceModal: (mode: 'verify' | 'enroll') => void;
  onToggleFaceAutoScan: (enabled: boolean) => void;
  onClearFaceProfile: () => void;
  photoHistory: PhotoHistoryItem[];
  onDeletePhoto: (id: string) => void;
  onClearPhotoHistory: () => void;
  phoneDeviceId: string;
  phoneNotifications: PhoneNotificationItem[];
  autoReadNotifications: boolean;
  onToggleAutoReadNotifications: () => void;
  notificationStreamState: 'connected' | 'reconnecting';
  isAnalyzingNotifications: boolean;
  notificationBriefing: string | null;
  onAnalyzeAllNotifications: () => Promise<void>;
  onReadSingleNotification: (item: PhoneNotificationItem) => void;
  onMarkAllNotificationsRead: () => void;
  onDeleteNotification: (id: string) => void;
  onClearNotifications: () => void;
  onRefreshNotifications: () => Promise<void>;
  gmailUserEmail: string | null;
  gmailHasAccessToken: boolean;
  isGmailSigningIn: boolean;
  isGmailLoading: boolean;
  gmailEmails: GmailEmailItem[];
  gmailReport: GmailIntelligenceReport | null;
  gmailError: string | null;
  gmailSearchQuery: string;
  onGmailSearchQueryChange: (q: string) => void;
  onGmailSignIn: (email?: string) => Promise<void>;
  onGmailSignOut: () => Promise<void>;
  onGmailRefreshAndAnalyze: (query?: string) => Promise<void>;
  onSpeakText: (text: string) => void;
  deviceControlState: DeviceControlState;
  onDeviceControl: (action: DeviceControlActionType, value?: number, appName?: string) => Promise<string>;
  waConfig: WhatsAppAutomationConfig;
  waLogs: WhatsAppAutoReplyLog[];
  onUpdateWaConfig: (next: WhatsAppAutomationConfig) => void;
  onSendManualWhatsApp: (phone: string, text: string) => void;
  onReplyToIncomingWhatsApp: (item: PhoneNotificationItem, replyText: string) => Promise<void>;
  onClearWaLogs: () => void;
  tiktokOpenExternal?: boolean;
  onToggleTikTokExternal?: (open?: boolean) => void;
  sphereSplitExternal?: boolean;
  onToggleSphereSplitExternal?: (split?: boolean) => void;
}

const AI_CORES: {
  id: AICoreMode;
  label: string;
  badge: string;
  accent: string;
}[] = [
  { id: 'jarvis', label: 'JARVIS', badge: 'Stark HUD', accent: 'bg-cyan-500 text-slate-950' },
  { id: 'gemini', label: 'Gemini 4', badge: 'Hydrogen', accent: 'bg-blue-500 text-white' },
  { id: 'grok', label: 'Grok X', badge: 'Web + Witty', accent: 'bg-amber-400 text-slate-950' },
  { id: 'omni', label: 'Omni-IA', badge: 'Deep Logic', accent: 'bg-purple-500 text-white' },
];

const NAV_TABS: { id: WorkspaceTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'assistant', label: 'Asistente', icon: Sparkles },
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle },
  { id: 'notifications', label: 'Avisos', icon: Bell },
  { id: 'gmail', label: 'Correo', icon: Mail },
  { id: 'calendar', label: 'Agenda', icon: Calendar },
  { id: 'camera', label: 'Cámara', icon: Camera },
  { id: 'notes', label: 'Notas', icon: FileText },
  { id: 'biometrics', label: 'Biometría', icon: Fingerprint },
  { id: 'imageStudio', label: 'Fotos IA', icon: Images },
  { id: 'diagnostics', label: 'Ajustes IA', icon: Cpu },
];

export const JarvisWorkspace: React.FC<JarvisWorkspaceProps> = ({
  activeTab,
  onChangeTab,
  onMinimizeToOrb,
  onOpenSidebar,
  onOpenMessageOverlay,
  onActivateJarvisWakeMic,
  onToggleDirectTalkMic,
  wakeWordOnly: wakeWordOnlyProp,
  onSetWakeWordOnly,
  isListening,
  onToggleListening,
  lastTranscript,
  assistantResponse,
  isProcessing,
  status,
  liveAudioLevel,
  liveF0,
  liveSpectrum,
  biometricResult,
  masterProfile,
  onSendManualCommand,
  onSimulateImpostorVoice,
  onRecalibrateVoice,
  biometricThreshold,
  onSetBiometricThreshold,
  permissions,
  onRequestPermission,
  contacts,
  calendarEvents,
  onAddCalendarEvent,
  notes,
  onAddNote,
  onDeleteNote,
  onAnalyzeCameraSnapshot,
  isCameraAnalyzing,
  aiMode,
  onChangeAiMode,
  useLiveWeb,
  onToggleLiveWeb,
  sources,
  lastLatencyMs,
  activeTimers,
  chatHistory,
  onExportHistory,
  onClearHistory,
  voiceActor,
  onChangeVoiceActor,
  userProfile,
  onOpenProfileModal,
  onChangeAssistanceTone,
  timeOfDayMode,
  onChangeTimeOfDayMode,
  onOpenPhoneLinkModal,
  batteryLevel,
  batteryCharging,
  backgroundModeEnabled,
  backgroundSessionActive,
  onToggleBackgroundMode,
  onEnsureMicStream,
  faceProfile,
  faceResult,
  onOpenFaceModal,
  onToggleFaceAutoScan,
  onClearFaceProfile,
  photoHistory,
  onDeletePhoto,
  onClearPhotoHistory,
  phoneDeviceId,
  phoneNotifications,
  autoReadNotifications,
  onToggleAutoReadNotifications,
  notificationStreamState,
  isAnalyzingNotifications,
  notificationBriefing,
  onAnalyzeAllNotifications,
  onReadSingleNotification,
  onMarkAllNotificationsRead,
  onDeleteNotification,
  onClearNotifications,
  onRefreshNotifications,
  gmailUserEmail,
  gmailHasAccessToken,
  isGmailSigningIn,
  isGmailLoading,
  gmailEmails,
  gmailReport,
  gmailError,
  gmailSearchQuery,
  onGmailSearchQueryChange,
  onGmailSignIn,
  onGmailSignOut,
  onGmailRefreshAndAnalyze,
  onSpeakText,
  deviceControlState,
  onDeviceControl,
  waConfig,
  waLogs,
  onUpdateWaConfig,
  onSendManualWhatsApp,
  onReplyToIncomingWhatsApp,
  onClearWaLogs,
  tiktokOpenExternal,
  onToggleTikTokExternal,
  sphereSplitExternal,
  onToggleSphereSplitExternal,
}) => {
  const [inputText, setInputText] = useState('');
  const [quickDialNumber, setQuickDialNumber] = useState('');
  const [soundOn, setSoundOn] = useState(isSoundEnabled());
  const [showVoiceSettings, setShowVoiceSettings] = useState(false);
  const [wakeWordOnlyInternal, setWakeWordOnlyInternal] = useState(jarvisSpeech.getWakeWordOnly());
  const wakeWordOnly = typeof wakeWordOnlyProp === 'boolean' ? wakeWordOnlyProp : wakeWordOnlyInternal;
  const [speechRate, setSpeechRate] = useState(jarvisSpeech.getSpeechRate());
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [exportedBanner, setExportedBanner] = useState(false);
  const [mobileSphereCollapsed, setMobileSphereCollapsed] = useState(false);

  // Interactive Split Sphere State (Movie-style Global Particle Matrix, Code, Photo History, Controls)
  const [isSphereSplit, setIsSphereSplit] = useState(false);
  const [sphereSpeed, setSphereSpeed] = useState(1);
  const [sphereSplitGap, setSphereSplitGap] = useState(0.85);
  const [splitCoreTab, setSplitCoreTab] = useState<'news' | 'overview' | 'code' | 'photos' | 'more'>('news');
  const [codeSnippetTab, setCodeSnippetTab] = useState<'manifest' | 'playstore' | 'face' | 'core'>('manifest');
  const [copiedCodeSnippet, setCopiedCodeSnippet] = useState(false);
  const unreadNotifCount = phoneNotifications.filter((n) => !n.read).length;

  // Global Internet / YouTube / TikTok Particle Intelligence State (Unlocked when app is installed natively)
  const [liveNews, setLiveNews] = useState<LiveNewsParticle[]>([]);
  const [loadingNews, setLoadingNews] = useState(false);
  const [newsError, setNewsError] = useState<string | null>(null);
  const [newsSourceFilter, setNewsSourceFilter] = useState<'all' | 'web' | 'youtube' | 'tiktok'>('all');
  const [newsSearchInput, setNewsSearchInput] = useState('');
  const [selectedParticle, setSelectedParticle] = useState<LiveNewsParticle | null>(null);

  // Floating Lateral TikTok Window State (Zero overlap with sphere & voice controls)
  const [showTikTokPanel, setShowTikTokPanel] = useState(false);
  const [tiktokSide, setTiktokSide] = useState<'left' | 'right'>('left');
  const [tiktokUrlInput, setTiktokUrlInput] = useState('');
  const [tiktokVideoId, setTiktokVideoId] = useState<string>('');
  const [tiktokTopicQuery, setTiktokTopicQuery] = useState('tendencias hoy');

  // Native Blue Keyboard Microphone Dictation State (Live SpeechRecognition + Android RecognizerIntent + Safe ArrayBuffer fallback)
  const [dictateState, setDictateState] = useState<'idle' | 'listening' | 'transcribing'>('idle');
  const [micNotice, setMicNotice] = useState<{ text: string; canRetryMic?: boolean } | null>(null);
  const nativeDictationRecRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const vadFrameRef = useRef<number | null>(null);
  const vadCtxRef = useRef<AudioContext | null>(null);
  const dictateCancelledRef = useRef<boolean>(false);
  const wasContinuousListeningRef = useRef<boolean>(false);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const deviceInfo = getRealDeviceInfo();
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const isNativeInstalled = isInstalled || deviceControlState.hasNativeApkBridge;
  const [installBannerDismissed, setInstallBannerDismissed] = useState(false);
  const [apkInfo, setApkInfo] = useState<{
    fileName: string;
    bytes: number;
    sizeFormatted: string;
    versionName: string;
    shortCode: string;
    packageId: string;
    downloadUrl: string;
  } | null>(null);
  const [apkDownloadState, setApkDownloadState] = useState<'idle' | 'downloading' | 'done' | 'error'>('idle');
  const isImpostor = biometricResult?.status === 'IMPOSTOR_BLOCKED';

  useEffect(() => {
    fetch('/api/android/package-info')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.bytes === 'number') {
          setApkInfo(data);
        }
      })
      .catch(() => {});
  }, []);

  const handleDownloadApk = async () => {
    if (apkDownloadState === 'downloading') return;
    playHoloClick();
    setApkDownloadState('downloading');
    const result = await downloadJarvisApk(apkInfo?.downloadUrl || '/api/android/jarvis-assistant.apk');
    if (result.ok) {
      setApkDownloadState('done');
      setTimeout(() => setApkDownloadState('idle'), 4500);
    } else {
      setApkDownloadState('error');
      setTimeout(() => setApkDownloadState('idle'), 3500);
      onOpenPhoneLinkModal('install');
    }
  };

  useEffect(() => {
    if (typeof tiktokOpenExternal === 'boolean') {
      setShowTikTokPanel(tiktokOpenExternal);
    }
  }, [tiktokOpenExternal]);

  useEffect(() => {
    if (typeof sphereSplitExternal === 'boolean') {
      setIsSphereSplit(sphereSplitExternal);
      if (sphereSplitExternal) {
        setSplitCoreTab('news');
      }
    }
  }, [sphereSplitExternal]);

  const setTikTokVisible = (next: boolean) => {
    setShowTikTokPanel(next);
    onToggleTikTokExternal?.(next);
  };

  const toggleSphereSplit = (forceState?: boolean) => {
    setIsSphereSplit((prev) => {
      const next = typeof forceState === 'boolean' ? forceState : !prev;
      if (next) setSplitCoreTab('news');
      onToggleSphereSplitExternal?.(next);
      return next;
    });
  };

  const fetchLiveNews = async (
    forceRefresh = false,
    sourceOverride: 'all' | 'web' | 'youtube' | 'tiktok' = newsSourceFilter,
    queryOverride: string = newsSearchInput
  ) => {
    if (!isNativeInstalled) return;
    setLoadingNews(true);
    setNewsError(null);
    try {
      const params = new URLSearchParams();
      params.set('source', sourceOverride);
      if (queryOverride.trim()) params.set('q', queryOverride.trim());
      if (forceRefresh) params.set('refresh', '1');
      const resp = await fetch(`/api/news/live?${params.toString()}`);
      const data = await resp.json();
      if (Array.isArray(data?.items)) {
        setLiveNews(data.items);
      }
      if (data?.error && (!Array.isArray(data?.items) || data.items.length === 0)) {
        setNewsError(data.error);
      }
    } catch {
      setNewsError('No se pudo conectar con el canal de información global en tiempo real.');
    } finally {
      setLoadingNews(false);
    }
  };

  useEffect(() => {
    if (isNativeInstalled && liveNews.length === 0 && !loadingNews) {
      fetchLiveNews(false, 'all', '');
    }
  }, [isNativeInstalled]);

  const handleSelectNewsParticle = (particle: LiveNewsParticle) => {
    playHoloClick();
    if (!isNativeInstalled) {
      onOpenPhoneLinkModal('install');
      return;
    }
    setSelectedParticle(particle);
    const spokenExplanation = `Analizando partícula de ${particle.category} desde ${particle.sourceTitle}. ${particle.title}. ${particle.detail || particle.summary}`;
    onSpeakText(spokenExplanation);
  };

  const extractTikTokVideoId = (raw: string): string => {
    const match = raw.match(/\/video\/(\d{8,24})/i) || raw.match(/^(\d{15,24})$/);
    return match?.[1] || '';
  };

  const handleLoadTikTokInput = (e: React.FormEvent) => {
    e.preventDefault();
    playHoloClick();
    const val = tiktokUrlInput.trim();
    if (!val) return;
    const vid = extractTikTokVideoId(val);
    if (vid) {
      setTiktokVideoId(vid);
    } else {
      setTiktokTopicQuery(val);
      if (isNativeInstalled) {
        setNewsSourceFilter('tiktok');
        setNewsSearchInput(val);
        fetchLiveNews(true, 'tiktok', val);
      }
    }
  };

  useEffect(() => {
    if (activeTab === 'assistant') {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory.length, assistantResponse, isProcessing, activeTab]);

  const cleanupDictationMonitors = () => {
    if (vadFrameRef.current !== null) {
      cancelAnimationFrame(vadFrameRef.current);
      vadFrameRef.current = null;
    }
    if (vadCtxRef.current && vadCtxRef.current.state !== 'closed') {
      vadCtxRef.current.close().catch(() => {});
      vadCtxRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      cleanupDictationMonitors();
      if (nativeDictationRecRef.current) {
        try {
          nativeDictationRecRef.current.stop();
        } catch {}
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        dictateCancelledRef.current = true;
        try {
          mediaRecorderRef.current.stop();
        } catch {}
      }
    };
  }, []);

  const blobToBase64Safe = async (blob: Blob): Promise<string> => {
    const buffer = await blob.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return `data:${blob.type || 'audio/webm'};base64,${btoa(binary)}`;
  };

  const stopDictation = (cancel = false) => {
    dictateCancelledRef.current = cancel;
    cleanupDictationMonitors();
    if (nativeDictationRecRef.current) {
      try {
        nativeDictationRecRef.current.stop();
      } catch {}
      nativeDictationRecRef.current = null;
    }
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      try {
        rec.stop();
      } catch {
        setDictateState('idle');
      }
    } else {
      setDictateState('idle');
    }
  };

  const startMediaFallbackDictation = async () => {
    const stream = await onEnsureMicStream(true);
    if (!stream || typeof MediaRecorder === 'undefined') {
      setDictateState('idle');
      inputRef.current?.focus();
      setMicNotice({
        text: 'Toca el micrófono de tu teclado móvil o habilita el permiso de micrófono para dictar.',
        canRetryMic: true,
      });
      return;
    }

    try {
      const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
      const chosenMime =
        candidates.find((m) => typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(m)) || '';
      const recorder = chosenMime ? new MediaRecorder(stream, { mimeType: chosenMime }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];
      dictateCancelledRef.current = false;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };

      recorder.onstop = async () => {
        cleanupDictationMonitors();
        if (dictateCancelledRef.current) {
          audioChunksRef.current = [];
          setDictateState('idle');
          if (wasContinuousListeningRef.current) jarvisSpeech.startListening(true);
          return;
        }
        const mimeType = recorder.mimeType || chosenMime || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        audioChunksRef.current = [];
        if (blob.size < 120) {
          setDictateState('idle');
          if (wasContinuousListeningRef.current) jarvisSpeech.startListening(true);
          return;
        }
        setDictateState('transcribing');
        try {
          const audioBase64 = await blobToBase64Safe(blob);
          const res = await fetch('/api/assistant/transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ audioBase64, mimeType }),
          });
          const data = await res.json();
          const transcript = (data?.transcript || '').trim();
          if (transcript) {
            setMicNotice(null);
            setInputText((prev) => (prev ? `${prev.trim()} ${transcript}` : transcript));
            inputRef.current?.focus();
          }
        } catch {
          // Recover silently without ugly errors
        } finally {
          setDictateState('idle');
          if (wasContinuousListeningRef.current) {
            setTimeout(() => jarvisSpeech.startListening(true), 250);
          }
        }
      };

      // Simple silence stop monitor
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          const ctx = new AudioCtx();
          vadCtxRef.current = ctx;
          const src = ctx.createMediaStreamSource(stream);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 512;
          src.connect(analyser);
          const data = new Float32Array(analyser.fftSize);
          const startedAt = Date.now();
          let speechDetected = false;
          let lastLoudAt = startedAt;
          const tick = () => {
            if (recorder.state !== 'recording') return;
            analyser.getFloatTimeDomainData(data);
            let sum = 0;
            for (let i = 0; i < data.length; i += 2) sum += data[i] * data[i];
            const rms = Math.sqrt(sum / (data.length / 2));
            const now = Date.now();
            if (rms > 0.02) {
              speechDetected = true;
              lastLoudAt = now;
            }
            if ((speechDetected && now - lastLoudAt > 1300 && now - startedAt > 800) || now - startedAt > 12000) {
              stopDictation(false);
              return;
            }
            vadFrameRef.current = requestAnimationFrame(tick);
          };
          vadFrameRef.current = requestAnimationFrame(tick);
        }
      } catch {}

      recorder.start(200);
      setDictateState('listening');
    } catch {
      cleanupDictationMonitors();
      setDictateState('idle');
      inputRef.current?.focus();
    }
  };

  // Native Blue Keyboard Microphone Handler (types directly into inputText without WhatsApp recording bar)
  const startDictation = async () => {
    if (dictateState !== 'idle') {
      stopDictation(false);
      return;
    }
    playHoloClick();
    setMicNotice(null);
    jarvisSpeech.unlockAudio();
    jarvisSpeech.stopSpeaking(false);

    wasContinuousListeningRef.current = isListening;
    if (isListening) {
      jarvisSpeech.stopListening();
    }

    // 1. Native Android APK RecognizerIntent dictation (cleanest native mic UX)
    if (typeof window !== 'undefined' && (window as any).JarvisAndroidBridge?.startVoiceDictation) {
      setDictateState('listening');
      (window as any).__onJarvisNativeSpeech = (spokenText: string) => {
        setDictateState('idle');
        if (spokenText && spokenText.trim()) {
          setInputText((prev) => (prev ? `${prev.trim()} ${spokenText.trim()}` : spokenText.trim()));
          setTimeout(() => inputRef.current?.focus(), 60);
        }
        if (wasContinuousListeningRef.current) {
          setTimeout(() => jarvisSpeech.startListening(true), 250);
        }
      };
      try {
        (window as any).JarvisAndroidBridge.startVoiceDictation();
        return;
      } catch {
        setDictateState('idle');
      }
    }

    // 2. Native Browser SpeechRecognition streaming live words into inputText (just like blue keyboard mic)
    const SpeechRec =
      typeof window !== 'undefined' &&
      ((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
    if (SpeechRec) {
      try {
        const rec = new SpeechRec();
        rec.lang = 'es-ES';
        rec.interimResults = true;
        rec.continuous = false;
        nativeDictationRecRef.current = rec;
        const basePrefix = inputText.trim();
        let captured = '';

        setDictateState('listening');
        rec.onresult = (ev: any) => {
          let phrase = '';
          for (let i = 0; i < ev.results.length; i++) {
            phrase += ev.results[i][0].transcript;
          }
          captured = phrase.trim();
          if (captured) {
            setInputText(basePrefix ? `${basePrefix} ${captured}` : captured);
          }
        };
        rec.onerror = (err: any) => {
          nativeDictationRecRef.current = null;
          if (err?.error === 'not-allowed' || err?.error === 'service-not-allowed' || err?.error === 'audio-capture') {
            setDictateState('idle');
            startMediaFallbackDictation();
            return;
          }
          setDictateState('idle');
        };
        rec.onend = () => {
          nativeDictationRecRef.current = null;
          setDictateState('idle');
          inputRef.current?.focus();
          if (wasContinuousListeningRef.current) {
            setTimeout(() => jarvisSpeech.startListening(true), 220);
          }
        };
        rec.start();
        return;
      } catch {
        nativeDictationRecRef.current = null;
      }
    }

    // 3. Fallback MediaRecorder + Safe ArrayBuffer transcription (zero FileReader errors)
    await startMediaFallbackDictation();
  };

  const handleSubmitText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;
    onSendManualCommand(inputText.trim());
    setInputText('');
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setSoundEnabled(next);
    playHoloClick();
  };

  const handleToggleWakeWord = () => {
    const next = !wakeWordOnly;
    setWakeWordOnlyInternal(next);
    onSetWakeWordOnly?.(next);
    jarvisSpeech.setWakeWordOnly(next);
    playHoloClick();
  };

  const handleCycleSpeechSpeed = () => {
    const next = speechRate >= 1.12 ? 0.88 : speechRate >= 0.96 ? 1.14 : 0.98;
    setSpeechRate(next);
    jarvisSpeech.setSpeechRate(next);
    playHoloClick();
  };

  return (
    <div className="relative w-full h-[100dvh] flex flex-col bg-slate-950 text-slate-100 overflow-hidden select-none">
      {/* Ambient Dynamic Background */}
      <DynamicBackground mode={timeOfDayMode} />

      {/* Top Navigation Bar (Clean 3-Zone Contract with Sidebar & Animated Logo) */}
      <header className="relative z-20 shrink-0 bg-slate-950/85 backdrop-blur-md border-b border-cyan-500/20 px-3 lg:px-5 h-14 flex items-center justify-between gap-2 sm:gap-4">
        {/* Zone 1: Sidebar Trigger + Animated Arc Logo + Brand */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              playHoloClick();
              onOpenSidebar();
            }}
            className="p-2 rounded-xl bg-slate-900 hover:bg-cyan-500/20 border border-cyan-500/35 text-cyan-300 transition-colors cursor-pointer"
            title="Abrir Menú Avanzado de J.A.R.V.I.S."
            aria-label="Abrir Menú Lateral"
          >
            <Menu className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              playHoloClick();
              onChangeTab('assistant');
            }}
            className="flex items-center gap-1.5 text-base sm:text-lg font-extrabold tracking-wider text-cyan-300 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <JarvisAnimatedLogo size={24} active={true} />
            <span>J.A.R.V.I.S.</span>
          </button>
        </div>

        {/* Zone 2: Clean Single-Line Navigation Links */}
        <nav className="flex items-center gap-1 sm:gap-2.5 min-w-0 flex-1 sm:flex-initial overflow-x-auto no-scrollbar">
          {NAV_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            const showUnread = tab.id === 'notifications' && unreadNotifCount > 0;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  playHoloClick();
                  onChangeTab(tab.id);
                }}
                className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'text-cyan-300 border-b-2 border-cyan-400 rounded-b-none'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
                {showUnread && (
                  <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-200 font-mono text-[10px] leading-none tabular-nums">
                    {unreadNotifCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Native App Installer, Gmail & Real Phone Link */}
        <div className="flex items-center gap-2 shrink-0">
          {!gmailHasAccessToken ? (
            <button
              type="button"
              disabled={isGmailSigningIn}
              onClick={() => {
                playHoloClick();
                onGmailSignIn();
              }}
              className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white hover:bg-slate-100 text-[#1f1f1f] font-medium text-xs border border-[#747775] shadow-sm transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
              title="Conectar Gmail"
            >
              <span>{isGmailSigningIn ? 'Conectando...' : 'Sign in with Google'}</span>
            </button>
          ) : gmailUserEmail ? (
            <button
              type="button"
              onClick={() => {
                playHoloClick();
                onChangeTab('gmail');
              }}
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-mono max-w-[160px] truncate cursor-pointer"
              title={`Correo conectado: ${gmailUserEmail}`}
            >
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{gmailUserEmail}</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={handleDownloadApk}
            disabled={apkDownloadState === 'downloading'}
            className={`px-3 py-2 rounded-xl font-bold text-xs whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-70 ${
              apkDownloadState === 'done' || isNativeInstalled
                ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300'
                : 'bg-slate-800 hover:bg-slate-700 border border-cyan-500/40 text-cyan-200'
            }`}
            title="Descargar J.A.R.V.I.S. APK"
          >
            {apkDownloadState === 'downloading' ? (
              <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" />
            ) : apkDownloadState === 'done' ? (
              <Check className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Download className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="hidden sm:inline">
              {apkDownloadState === 'downloading'
                ? 'Descargando APK...'
                : apkDownloadState === 'done'
                ? 'APK Descargado'
                : isNativeInstalled
                ? 'App Instalada'
                : apkInfo
                ? `Descargar APK (${apkInfo.sizeFormatted})`
                : 'Descargar APK'}
            </span>
            <span className="sm:hidden">
              {apkDownloadState === 'downloading' ? '...' : apkDownloadState === 'done' ? 'Listo' : 'APK'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              playHoloClick();
              onOpenPhoneLinkModal('link');
            }}
            className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Smartphone className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">
              {deviceInfo.isMobile ? 'Teléfono Vinculado' : 'Vincular Teléfono'}
            </span>
            <span className="sm:hidden">Móvil</span>
          </button>
        </div>
      </header>

      {/* Main Responsive Content Container */}
      <main className="relative z-10 flex-1 min-h-0 w-full max-w-7xl mx-auto px-3 sm:px-6 py-3 sm:py-4 flex flex-col gap-2.5">
        {!isNativeInstalled && !installBannerDismissed && (
          <div className="px-3.5 py-2.5 rounded-xl bg-cyan-950/65 border border-cyan-500/35 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300 shrink-0">
                <Download className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">
                  {apkDownloadState === 'done'
                    ? '¡JARVIS-Assistant.apk descargado! Ábrelo en tu Android para instalar.'
                    : 'Descarga e instala J.A.R.V.I.S. (.APK) en 1 botón'}
                </p>
                <p className="text-[11px] font-mono text-cyan-200/90 truncate tabular-nums">
                  {apkInfo
                    ? `Peso: ${apkInfo.sizeFormatted} (${apkInfo.bytes.toLocaleString('es-ES')} B) · v${apkInfo.versionName} · Cód: ${apkInfo.shortCode} · ${apkInfo.packageId}`
                    : 'Preparando paquete JARVIS-Assistant.apk...'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleDownloadApk}
                disabled={apkDownloadState === 'downloading'}
                className="px-4 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs whitespace-nowrap transition-colors inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-70"
              >
                {apkDownloadState === 'downloading' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : apkDownloadState === 'done' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Download className="w-3.5 h-3.5" />
                )}
                <span>
                  {apkDownloadState === 'downloading'
                    ? 'Descargando APK...'
                    : apkDownloadState === 'done'
                    ? `¡APK Descargado! (${apkInfo ? apkInfo.sizeFormatted : '24.55 KB'})`
                    : `Descargar APK (${apkInfo ? apkInfo.sizeFormatted : '24.55 KB'})`}
                </span>
              </button>
              {isInstallable && (
                <button
                  type="button"
                  onClick={async () => {
                    playHoloClick();
                    await install();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-cyan-500/40 text-cyan-200 font-bold text-xs whitespace-nowrap cursor-pointer transition-colors"
                >
                  Instalar Directo
                </button>
              )}
              <button
                type="button"
                onClick={() => setInstallBannerDismissed(true)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 cursor-pointer"
                aria-label="Ocultar aviso de instalación"
                title="Ocultar"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {activeTab !== 'assistant' ? (
          /* Tool Views: Agenda, Cámara, Notas, Biometría */
          <div className="flex-1 min-h-0 flex flex-col rounded-2xl overflow-hidden border border-cyan-500/25 bg-slate-950/90 backdrop-blur-xl shadow-2xl">
            <div className="px-4 py-2 bg-slate-900/80 border-b border-slate-800 flex items-center justify-between shrink-0">
              <button
                type="button"
                onClick={() => {
                  playHoloClick();
                  onChangeTab('assistant');
                }}
                className="text-xs font-medium text-cyan-300 hover:text-white flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Volver al Asistente
              </button>
              <span className="text-xs text-slate-400 font-mono truncate">
                {deviceInfo.deviceLabel}
              </span>
            </div>

            <div className="flex-1 min-h-0 overflow-hidden">
              {activeTab === 'whatsapp' && (
                <WhatsAppControlApp
                  deviceControlState={deviceControlState}
                  onDeviceControl={onDeviceControl}
                  contacts={contacts}
                  notifications={phoneNotifications}
                  waConfig={waConfig}
                  waLogs={waLogs}
                  onUpdateWaConfig={onUpdateWaConfig}
                  onSendManualWhatsApp={onSendManualWhatsApp}
                  onReplyToIncomingWhatsApp={onReplyToIncomingWhatsApp}
                  onReadSingleNotification={onReadSingleNotification}
                  onClearWaLogs={onClearWaLogs}
                  onOpenApkInstaller={() => onOpenPhoneLinkModal('install')}
                  onOpenOverlayComposer={(draft) =>
                    onOpenMessageOverlay({
                      mode: 'whatsapp',
                      ...draft,
                    })
                  }
                />
              )}
              {activeTab === 'notifications' && (
                <NotificationsApp
                  deviceId={phoneDeviceId}
                  notifications={phoneNotifications}
                  autoReadAloud={autoReadNotifications}
                  onToggleAutoReadAloud={onToggleAutoReadNotifications}
                  streamState={notificationStreamState}
                  isAnalyzing={isAnalyzingNotifications}
                  briefingText={notificationBriefing}
                  onAnalyzeAll={onAnalyzeAllNotifications}
                  onReadSingle={onReadSingleNotification}
                  onMarkAllRead={onMarkAllNotificationsRead}
                  onDeleteOne={onDeleteNotification}
                  onClearAll={onClearNotifications}
                  onRefreshFromServer={onRefreshNotifications}
                  onOpenApkInstaller={() => onOpenPhoneLinkModal('install')}
                />
              )}
              {activeTab === 'gmail' && (
                <GmailApp
                  userEmail={gmailUserEmail}
                  hasAccessToken={gmailHasAccessToken}
                  isSigningIn={isGmailSigningIn}
                  isLoading={isGmailLoading}
                  emails={gmailEmails}
                  report={gmailReport}
                  error={gmailError}
                  searchQuery={gmailSearchQuery}
                  onSearchQueryChange={onGmailSearchQueryChange}
                  onSignIn={onGmailSignIn}
                  onSignOut={onGmailSignOut}
                  onRefreshAndAnalyze={onGmailRefreshAndAnalyze}
                  onSpeakText={onSpeakText}
                />
              )}
              {activeTab === 'calendar' && (
                <CalendarApp
                  events={calendarEvents}
                  onAddEvent={onAddCalendarEvent}
                  hasReadPermission={permissions['calendar.read']?.status === 'GRANTED'}
                  hasWritePermission={permissions['calendar.write']?.status === 'GRANTED'}
                  onRequestPermission={onRequestPermission}
                />
              )}
              {activeTab === 'camera' && (
                <CameraApp
                  hasCameraPermission={permissions['camera.capture']?.status === 'GRANTED'}
                  onRequestPermission={onRequestPermission}
                  onAnalyzeSnapshot={onAnalyzeCameraSnapshot}
                  isAnalyzing={isCameraAnalyzing}
                />
              )}
              {activeTab === 'notes' && (
                <NotesApp
                  notes={notes}
                  onAddNote={onAddNote}
                  onDeleteNote={onDeleteNote}
                  hasNotesPermission={permissions['notes.manage']?.status === 'GRANTED'}
                  onRequestPermission={onRequestPermission}
                />
              )}
              {activeTab === 'biometrics' && (
                <BiometricsApp
                  profile={masterProfile}
                  biometricResult={biometricResult}
                  liveF0={liveF0}
                  liveSpectrum={liveSpectrum}
                  onRecalibrate={onRecalibrateVoice}
                  onSimulateImpostor={onSimulateImpostorVoice}
                  threshold={biometricThreshold}
                  onSetThreshold={onSetBiometricThreshold}
                  faceProfile={faceProfile}
                  faceResult={faceResult}
                  onOpenFaceModal={onOpenFaceModal}
                  onToggleFaceAutoScan={onToggleFaceAutoScan}
                  onClearFaceProfile={onClearFaceProfile}
                />
              )}
              {activeTab === 'imageStudio' && (
                <ImageStudioApp onSpeakText={onSpeakText} />
              )}
              {activeTab === 'diagnostics' && (
                <SystemDiagnosticsApp
                  onSpeakText={onSpeakText}
                  gmailUserEmail={gmailUserEmail}
                  hasNativeBridge={deviceControlState.hasNativeApkBridge}
                />
              )}
            </div>
          </div>
        ) : (
          /* Primary Assistant Workspace: Non-overlapping Lateral TikTok + Neural Sphere + Chat/Voice */
          <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-12 gap-3 sm:gap-4 items-stretch">
            {/* Floating Lateral TikTok HUD Window (Left-docked when enabled, zero overlap with Sphere or Voice bar) */}
            {showTikTokPanel && (
              <aside
                className={`${
                  tiktokSide === 'right' ? 'lg:order-3' : 'lg:order-1'
                } lg:col-span-3 flex flex-col rounded-2xl border border-pink-500/40 bg-slate-950/90 backdrop-blur-xl overflow-hidden shrink-0 max-h-[34vh] lg:max-h-none shadow-xl shadow-pink-500/10`}
              >
                <div className="px-3 py-2 bg-slate-900/90 border-b border-pink-500/25 flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <Film className="w-4 h-4 text-pink-400 shrink-0" />
                    <span className="text-xs font-bold text-white truncate">TikTok Lateral</span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        playHoloClick();
                        setTiktokSide((s) => (s === 'left' ? 'right' : 'left'));
                      }}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
                      title={tiktokSide === 'left' ? 'Mover a la derecha' : 'Mover a la izquierda'}
                    >
                      {tiktokSide === 'left' ? (
                        <PanelRight className="w-3.5 h-3.5" />
                      ) : (
                        <PanelLeft className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playHoloClick();
                        setTikTokVisible(false);
                      }}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-red-950/70 text-slate-300 hover:text-red-300 cursor-pointer"
                      title="Cerrar TikTok lateral"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <form onSubmit={handleLoadTikTokInput} className="p-2 border-b border-slate-800 flex items-center gap-1.5 shrink-0">
                  <input
                    type="text"
                    value={tiktokUrlInput}
                    onChange={(e) => setTiktokUrlInput(e.target.value)}
                    placeholder="Enlace /video/... o tema TikTok"
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-black/60 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-pink-400"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1.5 rounded-lg bg-pink-500 hover:bg-pink-400 text-slate-950 font-bold text-xs shrink-0 cursor-pointer"
                  >
                    Ver
                  </button>
                </form>

                <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-2.5 bg-black/40">
                  {tiktokVideoId ? (
                    <div className="space-y-2">
                      <div className="relative w-full aspect-[9/16] max-h-[380px] rounded-xl overflow-hidden border border-pink-500/30 bg-black">
                        <iframe
                          src={`https://www.tiktok.com/embed/v2/${tiktokVideoId}`}
                          title="Reproductor TikTok Lateral"
                          className="w-full h-full border-0"
                          allow="encrypted-media; autoplay; fullscreen"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => setTiktokVideoId('')}
                        className="w-full py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] text-slate-300 hover:text-white cursor-pointer"
                      >
                        Cambiar de video o tema
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5 text-xs">
                      <div className="p-3 rounded-xl bg-slate-900/90 border border-pink-500/25 space-y-2">
                        <p className="text-[11px] text-slate-300 leading-relaxed">
                          Pega arriba la URL de cualquier video de TikTok (<code className="text-pink-300">/video/ID</code>) para reproducirlo aquí al lado de la esfera sin taparla, o explora temas en directo:
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {['Tendencias', 'Tecnología', 'Noticias Hoy', 'Ciencia'].map((tag) => (
                            <a
                              key={tag}
                              href={`https://www.tiktok.com/search?q=${encodeURIComponent(tag)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2.5 py-1 rounded-lg bg-pink-500/15 hover:bg-pink-500/30 border border-pink-500/35 text-pink-200 text-[11px] font-semibold inline-flex items-center gap-1"
                            >
                              <Play className="w-3 h-3" />
                              {tag}
                            </a>
                          ))}
                        </div>
                        <div className="pt-1 flex flex-wrap gap-1.5">
                          <a
                            href={`https://www.tiktok.com/search?q=${encodeURIComponent(tiktokTopicQuery)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex-1 py-2 px-3 rounded-xl bg-pink-500 hover:bg-pink-400 text-slate-950 font-bold text-xs text-center inline-flex items-center justify-center gap-1.5"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            Abrir "{tiktokTopicQuery}" en TikTok
                          </a>
                        </div>
                      </div>

                      {isNativeInstalled && liveNews.some((n) => n.category.toLowerCase().includes('tiktok') || n.sourceUrl.includes('tiktok')) && (
                        <div className="space-y-1.5">
                          <span className="text-[10px] font-mono uppercase tracking-wider text-pink-300">
                            Tendencias TikTok Detectadas
                          </span>
                          {liveNews
                            .filter((n) => n.category.toLowerCase().includes('tiktok') || n.sourceUrl.includes('tiktok'))
                            .map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                  const vid = extractTikTokVideoId(item.sourceUrl);
                                  if (vid) {
                                    setTiktokVideoId(vid);
                                  } else {
                                    handleSelectNewsParticle(item);
                                  }
                                }}
                                className="w-full p-2 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-left space-y-1 cursor-pointer"
                              >
                                <div className="text-[11px] font-bold text-white line-clamp-1">{item.title}</div>
                                <div className="text-[10px] text-slate-400 line-clamp-2">{item.summary}</div>
                              </button>
                            ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </aside>
            )}

            {/* Central Column: 3D Bidirectional Neural Core, Global Web Particles & Real Device Link */}
            <section
              className={`${showTikTokPanel ? 'lg:order-2 lg:col-span-4' : 'lg:col-span-5'} flex flex-col justify-between gap-2.5 rounded-2xl border border-cyan-500/25 bg-slate-950/80 backdrop-blur-xl p-3 sm:p-4 lg:overflow-y-auto no-scrollbar shrink-0 lg:shrink ${
                mobileSphereCollapsed ? 'max-h-14 overflow-hidden' : 'h-auto'
              }`}
            >
              {/* Mobile Compact Toggle Header (Never overlaps on small screens) */}
              <div className="flex lg:hidden items-center justify-between gap-2">
                <span className="text-xs font-semibold text-cyan-300 truncate">
                  Núcleo Neural {isSphereSplit ? '· Partículas Activas' : '· Listo'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playHoloClick();
                    setMobileSphereCollapsed((v) => !v);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-200 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {mobileSphereCollapsed ? (
                    <>
                      <ChevronDown className="w-3.5 h-3.5" />
                      <span>Mostrar Esfera</span>
                    </>
                  ) : (
                    <>
                      <ChevronUp className="w-3.5 h-3.5" />
                      <span>Ocultar Esfera</span>
                    </>
                  )}
                </button>
              </div>

              {/* Central 3D Holographic Neural Sphere */}
              <div className={`${mobileSphereCollapsed ? 'hidden lg:flex' : 'flex'} flex-col items-center justify-center pt-1 pb-2 relative`}>
                <div className="hidden sm:block">
                  <ArcReactor
                    size={isSphereSplit ? (showTikTokPanel ? 142 : 156) : showTikTokPanel ? 156 : 176}
                    audioLevel={liveAudioLevel}
                    status={isImpostor ? 'ALERT' : status}
                    showTelemetry={false}
                    isSplit={isSphereSplit}
                    splitGap={sphereSplitGap}
                    speedMultiplier={sphereSpeed}
                    newsParticles={isNativeInstalled ? liveNews : []}
                    selectedParticleId={selectedParticle?.id ?? null}
                    onSelectParticle={handleSelectNewsParticle}
                    onClick={() => {
                      playHoloClick();
                      onToggleListening();
                    }}
                    onDoubleClick={() => {
                      playCoreSwitchSound();
                      toggleSphereSplit();
                    }}
                  />
                </div>
                <div className="sm:hidden">
                  <ArcReactor
                    size={isSphereSplit ? 108 : 118}
                    audioLevel={liveAudioLevel}
                    status={isImpostor ? 'ALERT' : status}
                    showTelemetry={false}
                    isSplit={isSphereSplit}
                    splitGap={sphereSplitGap}
                    speedMultiplier={sphereSpeed}
                    newsParticles={isNativeInstalled ? liveNews : []}
                    selectedParticleId={selectedParticle?.id ?? null}
                    onSelectParticle={handleSelectNewsParticle}
                    onClick={() => {
                      playHoloClick();
                      onToggleListening();
                    }}
                    onDoubleClick={() => {
                      playCoreSwitchSound();
                      toggleSphereSplit();
                    }}
                  />
                </div>

                {/* Live Audio Spectrum Bar */}
                <div className="w-full max-w-xs mt-2.5 px-4 flex items-center justify-center gap-1 h-4">
                  {Array.from({ length: 20 }).map((_, i) => {
                    const heightFactor = Math.sin((i / 20) * Math.PI) * liveAudioLevel;
                    return (
                      <div
                        key={i}
                        className={`w-1 rounded-full transition-all duration-75 ${
                          isImpostor ? 'bg-red-500' : 'bg-cyan-400'
                        }`}
                        style={{
                          height: `${Math.max(2, heightFactor * 16)}px`,
                          opacity: 0.35 + heightFactor * 0.65,
                        }}
                      />
                    );
                  })}
                </div>

                <p className="mt-1.5 text-[11px] font-mono text-cyan-300/90 text-center">
                  {isListening
                    ? wakeWordOnly
                      ? 'Escucha activa · Di "Jarvis..."'
                      : 'Escucha continua activa · Arrastra para rotar'
                    : isNativeInstalled && isSphereSplit
                    ? 'Toca cualquier partícula para ampliar y escuchar a Jarvis'
                    : 'Arrastra la esfera para girarla · Toca para hablar'}
                </p>

                {/* Sphere Split & Particle Control Bar */}
                <div className="mt-2.5 flex items-center justify-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      playCoreSwitchSound();
                      toggleSphereSplit();
                    }}
                    className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                      isSphereSplit
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400 shadow-lg shadow-cyan-500/20'
                        : 'bg-slate-900 hover:bg-slate-800 text-cyan-300 border-cyan-500/35'
                    }`}
                  >
                    <Columns2 className="w-3.5 h-3.5" />
                    {isSphereSplit ? 'Unir Partículas' : 'Dividir en Partículas'}
                  </button>

                  {isSphereSplit && (
                    <div className="flex items-center gap-1 bg-slate-900/90 p-1 rounded-xl border border-slate-800 flex-wrap justify-center">
                      <button
                        type="button"
                        onClick={() => {
                          playHoloClick();
                          setSplitCoreTab('news');
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                          splitCoreTab === 'news'
                            ? 'bg-cyan-500 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <Newspaper className="w-3 h-3" />
                        Web / YT / TikTok
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playHoloClick();
                          setSplitCoreTab('overview');
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                          splitCoreTab === 'overview'
                            ? 'bg-cyan-500 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <LayoutGrid className="w-3 h-3" />
                        Pantallas
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playHoloClick();
                          setSplitCoreTab('code');
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                          splitCoreTab === 'code'
                            ? 'bg-cyan-500 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <Code2 className="w-3 h-3" />
                        Código
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playHoloClick();
                          setSplitCoreTab('photos');
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                          splitCoreTab === 'photos'
                            ? 'bg-cyan-500 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <Images className="w-3 h-3" />
                        Fotos ({photoHistory.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playHoloClick();
                          setSplitCoreTab('more');
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                          splitCoreTab === 'more'
                            ? 'bg-cyan-500 text-slate-950'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        <Sliders className="w-3 h-3" />
                        Más
                      </button>
                    </div>
                  )}
                </div>

                {/* Enlarged Holographic Detail Inspector Overlay when a Particle is Tapped */}
                {selectedParticle && isNativeInstalled && (
                  <div className="w-full mt-3 p-3.5 rounded-2xl bg-slate-950/95 border border-cyan-400/70 shadow-2xl shadow-cyan-500/20 space-y-2.5 text-left animate-in fade-in duration-200">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-mono text-[10px] uppercase">
                          {selectedParticle.category}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400 truncate max-w-[160px]">
                          {selectedParticle.sourceTitle}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedParticle(null)}
                        className="p-1 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white cursor-pointer shrink-0"
                        title="Cerrar detalle"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {selectedParticle.imageUrl && (
                      <div className="w-full h-36 rounded-xl overflow-hidden border border-cyan-500/30 bg-black">
                        <img
                          src={selectedParticle.imageUrl}
                          alt={selectedParticle.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

                    <h4 className="text-sm font-bold text-white leading-snug">
                      {selectedParticle.title}
                    </h4>

                    <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
                      {selectedParticle.detail || selectedParticle.summary}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-1 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onSpeakText(
                              `${selectedParticle.title}. ${selectedParticle.detail || selectedParticle.summary}`
                            )
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-[11px] flex items-center gap-1 cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          Volver a explicar
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onSendManualCommand(
                              `Explícame detenidamente con más contexto y datos sobre: ${selectedParticle.title} (${selectedParticle.sourceTitle})`
                            )
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-cyan-500/35 text-cyan-200 font-semibold text-[11px] flex items-center gap-1 cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          Profundizar IA
                        </button>
                      </div>

                      {selectedParticle.sourceUrl && (
                        <a
                          href={selectedParticle.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                          <ExternalLink className="w-3 h-3" />
                          Abrir fuente
                        </a>
                      )}
                    </div>
                  </div>
                )}

                {/* Split Sphere Exposed Particle Mini-Screens: Movie-style Global Feed, Overview Grid, Code, Photos & Controls */}
                {isSphereSplit && (
                  <div className="w-full mt-3 p-3 rounded-xl bg-slate-900/90 border border-cyan-500/35 space-y-2.5 text-left">
                    {splitCoreTab === 'news' && (
                      !isNativeInstalled ? (
                        <div className="p-3.5 rounded-xl bg-slate-950/95 border border-cyan-500/40 space-y-2.5 text-center">
                          <div className="w-10 h-10 rounded-full bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-300 mx-auto">
                            <Lock className="w-5 h-5" />
                          </div>
                          <h4 className="text-xs font-bold text-white">
                            Matriz Holográfica Global (Solo en App Nativa Instalada)
                          </h4>
                          <p className="text-[11px] text-slate-300 leading-relaxed">
                            Las partículas en vivo con noticias globales de internet, búsquedas en YouTube, tendencias de TikTok con imágenes y explicaciones por voz se activan automáticamente al instalar J.A.R.V.I.S. en tu dispositivo.
                          </p>
                          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={async () => {
                                playHoloClick();
                                if (isInstallable) {
                                  const ok = await install();
                                  if (!ok) onOpenPhoneLinkModal('install');
                                } else {
                                  onOpenPhoneLinkModal('install');
                                }
                              }}
                              className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Instalar App Nativa
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              fetchLiveNews(true, newsSourceFilter, newsSearchInput);
                            }}
                            className="flex items-center gap-1.5"
                          >
                            <div className="relative flex-1 min-w-0">
                              <Search className="w-3.5 h-3.5 text-cyan-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                              <input
                                type="text"
                                value={newsSearchInput}
                                onChange={(e) => setNewsSearchInput(e.target.value)}
                                placeholder="Buscar en Web, YouTube o TikTok..."
                                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-black/70 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                              />
                            </div>
                            <button
                              type="submit"
                              disabled={loadingNews}
                              className="px-2.5 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs cursor-pointer disabled:opacity-60 shrink-0"
                            >
                              {loadingNews ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Buscar'}
                            </button>
                            <button
                              type="button"
                              onClick={() => fetchLiveNews(true, newsSourceFilter, newsSearchInput)}
                              disabled={loadingNews}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 cursor-pointer shrink-0"
                              title="Actualizar feed en tiempo real"
                            >
                              <RefreshCw className={`w-3.5 h-3.5 ${loadingNews ? 'animate-spin' : ''}`} />
                            </button>
                          </form>

                          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                            {(
                              [
                                { id: 'all', label: 'Global (Todo)' },
                                { id: 'web', label: 'Internet' },
                                { id: 'youtube', label: 'YouTube' },
                                { id: 'tiktok', label: 'TikTok' },
                              ] as const
                            ).map((src) => (
                              <button
                                key={src.id}
                                type="button"
                                onClick={() => {
                                  playHoloClick();
                                  setNewsSourceFilter(src.id);
                                  fetchLiveNews(true, src.id, newsSearchInput);
                                }}
                                className={`px-2 py-1 rounded-md text-[10px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                                  newsSourceFilter === src.id
                                    ? 'bg-cyan-500 text-slate-950'
                                    : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-cyan-500/40'
                                }`}
                              >
                                {src.label}
                              </button>
                            ))}
                          </div>

                          {newsError && (
                            <p className="text-[11px] text-amber-300 bg-amber-950/40 border border-amber-500/30 rounded-lg px-2.5 py-1.5">
                              {newsError}
                            </p>
                          )}

                          {loadingNews && liveNews.length === 0 ? (
                            <div className="py-5 text-center text-xs text-cyan-300 flex items-center justify-center gap-2">
                              <Loader2 className="w-4 h-4 animate-spin" />
                              Extrayendo partículas globales de Internet, YouTube y TikTok...
                            </div>
                          ) : liveNews.length === 0 ? (
                            <div className="py-4 text-center text-[11px] text-slate-400">
                              Pulsa Buscar o Actualizar para cargar partículas reales.
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
                              {liveNews.map((item) => (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => handleSelectNewsParticle(item)}
                                  className={`group rounded-xl overflow-hidden border text-left transition-all cursor-pointer bg-black/80 hover:bg-slate-950 ${
                                    selectedParticle?.id === item.id
                                      ? 'border-cyan-400 ring-1 ring-cyan-400/50'
                                      : 'border-cyan-500/25 hover:border-cyan-400/60'
                                  }`}
                                >
                                  {item.imageUrl && (
                                    <div className="w-full h-20 overflow-hidden bg-slate-950 border-b border-cyan-500/20">
                                      <img
                                        src={item.imageUrl}
                                        alt={item.title}
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                      />
                                    </div>
                                  )}
                                  <div className="p-2 space-y-1">
                                    <div className="flex items-center justify-between gap-1 text-[9px] font-mono">
                                      <span className="text-cyan-300 uppercase truncate">{item.category}</span>
                                      <span className="text-slate-500 truncate max-w-[90px]">{item.sourceTitle}</span>
                                    </div>
                                    <div className="text-[11px] font-bold text-white line-clamp-2 leading-tight">
                                      {item.title}
                                    </div>
                                    <p className="text-[10px] text-slate-400 line-clamp-2">
                                      {item.summary}
                                    </p>
                                  </div>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      )
                    )}

                    {splitCoreTab === 'overview' && (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            playHoloClick();
                            setSplitCoreTab('news');
                          }}
                          className="p-2.5 rounded-xl bg-black/75 hover:bg-slate-950 border border-cyan-500/30 text-left space-y-1 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between text-[11px] font-bold text-cyan-300">
                            <span className="flex items-center gap-1">
                              <Newspaper className="w-3.5 h-3.5" />
                              Global Web / YT
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">
                              {isNativeInstalled ? `${liveNews.length} en vivo` : 'App Nativa'}
                            </span>
                          </div>
                          <p className="text-[10px] font-mono text-slate-400 truncate">
                            Internet · YouTube · TikTok
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            playHoloClick();
                            setSplitCoreTab('code');
                          }}
                          className="p-2.5 rounded-xl bg-black/75 hover:bg-slate-950 border border-cyan-500/30 text-left space-y-1 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between text-[11px] font-bold text-cyan-300">
                            <span className="flex items-center gap-1">
                              <Code2 className="w-3.5 h-3.5" />
                              Código Fuente
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">4 módulos</span>
                          </div>
                          <p className="text-[10px] font-mono text-slate-400 truncate">
                            manifest · APK · Facial · TTS
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            playHoloClick();
                            setSplitCoreTab('photos');
                          }}
                          className="p-2.5 rounded-xl bg-black/75 hover:bg-slate-950 border border-cyan-500/30 text-left space-y-1 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between text-[11px] font-bold text-cyan-300">
                            <span className="flex items-center gap-1">
                              <Images className="w-3.5 h-3.5" />
                              Fotos ({photoHistory.length})
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">Historial</span>
                          </div>
                          <p className="text-[10px] text-slate-400 truncate">
                            {photoHistory[0] ? photoHistory[0].caption : 'Capturas y escaneos'}
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            playHoloClick();
                            setSplitCoreTab('more');
                          }}
                          className="p-2.5 rounded-xl bg-black/75 hover:bg-slate-950 border border-cyan-500/30 text-left space-y-1 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between text-[11px] font-bold text-cyan-300">
                            <span className="flex items-center gap-1">
                              <Sliders className="w-3.5 h-3.5" />
                              Partículas
                            </span>
                            <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                              {sphereSpeed.toFixed(1)}x
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-400 truncate">
                            Dispersión {Math.round(sphereSplitGap * 100)}% · Ajustes
                          </p>
                        </button>
                      </div>
                    )}

                    {splitCoreTab === 'code' && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                            {(
                              [
                                { id: 'manifest', label: 'manifest.json' },
                                { id: 'playstore', label: 'Android APK' },
                                { id: 'face', label: 'Facial IA' },
                                { id: 'core', label: 'Núcleo TTS' },
                              ] as const
                            ).map((t) => (
                              <button
                                key={t.id}
                                type="button"
                                onClick={() => setCodeSnippetTab(t.id)}
                                className={`px-2 py-1 rounded text-[10px] font-mono whitespace-nowrap shrink-0 cursor-pointer ${
                                  codeSnippetTab === t.id
                                    ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/50'
                                    : 'bg-slate-950 text-slate-400 hover:text-white'
                                }`}
                              >
                                {t.label}
                              </button>
                            ))}
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              const origin = window.location.origin;
                              const codeMap: Record<typeof codeSnippetTab, string> = {
                                manifest: `{\n  "name": "J.A.R.V.I.S. Iron Man Assistant",\n  "short_name": "JARVIS",\n  "start_url": "/",\n  "display": "standalone",\n  "icons": [{ "src": "/pwa-192x192.png", "sizes": "192x192", "type": "image/png" }]\n}`,
                                playstore: `<!-- Descarga directa APK Android -->\n${origin}/api/android/jarvis-assistant.apk\n<!-- URL App Nativa -->\n${origin}/`,
                                face: `POST /api/biometrics/face-verify\n{ mode: "verify", ownerName: "${formatUserAddress(userProfile)}" }\n// Auto-saludo: ${faceProfile ? 'ACTIVO' : 'LISTO'}`,
                                core: `POST /api/assistant/stream (ThinkingLevel.LOW)\nAudio: /api/tts/stream -> 24kHz PCM Gapless\nVoz: ${VOICE_ACTOR_PROFILES[voiceActor].name} (${speechRate.toFixed(2)}x)`,
                              };
                              const ok = await copyToClipboard(codeMap[codeSnippetTab]);
                              if (ok) {
                                setCopiedCodeSnippet(true);
                                setTimeout(() => setCopiedCodeSnippet(false), 1800);
                              }
                            }}
                            className="px-2 py-1 rounded bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 text-cyan-300 text-[10px] font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {copiedCodeSnippet ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            {copiedCodeSnippet ? 'Copiado' : 'Copiar'}
                          </button>
                        </div>

                        <pre className="p-2.5 rounded-lg bg-black/80 border border-slate-800 text-[10px] font-mono text-cyan-200 overflow-x-auto max-h-36 leading-relaxed">
                          {codeSnippetTab === 'manifest' &&
                            `{\n  "name": "J.A.R.V.I.S. Iron Man Assistant",\n  "short_name": "JARVIS",\n  "start_url": "/",\n  "display": "standalone",\n  "icons": [{ "src": "/pwa-192x192.png", "sizes": "192x192", "type": "image/png" }]\n}`}
                          {codeSnippetTab === 'playstore' &&
                            `<!-- Instalador nativo Android (.apk) -->\n${typeof window !== 'undefined' ? window.location.origin : ''}/api/android/jarvis-assistant.apk\n<!-- URL App Directa -->\n${typeof window !== 'undefined' ? window.location.origin : ''}/`}
                          {codeSnippetTab === 'face' &&
                            `POST /api/biometrics/face-verify\nUsuario: ${faceProfile?.firstName || formatUserAddress(userProfile)}\nEstado: ${faceProfile ? 'Rostro registrado (' + (faceResult?.confidence ?? 95) + '%)' : 'Pendiente de escaneo'}`}
                          {codeSnippetTab === 'core' &&
                            `Modelo: ${aiMode.toUpperCase()} (ThinkingLevel.LOW)\nVoz: ${VOICE_ACTOR_PROFILES[voiceActor].name} · ${speechRate.toFixed(2)}x\nNotificaciones reales: ${phoneNotifications.length} en bandeja`}
                        </pre>
                      </div>
                    )}

                    {splitCoreTab === 'photos' && (
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-semibold text-cyan-300">
                            Historial de Fotos y Escaneos ({photoHistory.length})
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onChangeTab('camera')}
                              className="px-2.5 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Camera className="w-3 h-3" />
                              Tomar Foto
                            </button>
                            {photoHistory.length > 0 && (
                              <button
                                type="button"
                                onClick={onClearPhotoHistory}
                                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-red-950/70 text-slate-400 hover:text-red-300 text-[10px] cursor-pointer"
                                title="Limpiar historial"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        </div>

                        {photoHistory.length === 0 ? (
                          <div className="py-4 text-center text-[11px] text-slate-400 border border-dashed border-slate-800 rounded-lg">
                            Aún no hay fotos guardadas. Captura una en Cámara o usa Reconocimiento Facial.
                          </div>
                        ) : (
                          <div className="grid grid-cols-3 gap-2 max-h-40 overflow-y-auto pr-1">
                            {photoHistory.map((photo) => (
                              <div
                                key={photo.id}
                                className="group relative rounded-lg overflow-hidden border border-slate-800 bg-black"
                              >
                                <img
                                  src={photo.imageBase64}
                                  alt={photo.caption}
                                  className="w-full h-16 object-cover"
                                />
                                <button
                                  type="button"
                                  onClick={() => onDeletePhoto(photo.id)}
                                  className="absolute top-1 right-1 p-1 rounded bg-black/75 text-slate-300 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                                  title="Eliminar foto"
                                >
                                  <X className="w-2.5 h-2.5" />
                                </button>
                                <div className="px-1.5 py-1 text-[9px] text-slate-300 truncate bg-slate-950/90">
                                  {photo.source === 'facial' ? 'Facial' : 'Cámara'} ·{' '}
                                  {new Date(photo.timestamp).toLocaleTimeString('es-ES', {
                                    hour: '2-digit',
                                    minute: '2-digit',
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {splitCoreTab === 'more' && (
                      <div className="space-y-2.5 text-xs">
                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px] text-slate-300 font-mono">
                            <span>Velocidad de Rotación</span>
                            <span className="text-cyan-300">{sphereSpeed.toFixed(1)}x</span>
                          </div>
                          <input
                            type="range"
                            min="0.4"
                            max="3"
                            step="0.2"
                            value={sphereSpeed}
                            onChange={(e) => setSphereSpeed(parseFloat(e.target.value))}
                            className="w-full accent-cyan-400 cursor-pointer"
                          />
                        </div>

                        <div className="space-y-1">
                          <div className="flex justify-between text-[11px] text-slate-300 font-mono">
                            <span>Dispersión de Partículas</span>
                            <span className="text-cyan-300">{Math.round(sphereSplitGap * 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min="0.3"
                            max="1"
                            step="0.05"
                            value={sphereSplitGap}
                            onChange={(e) => setSphereSplitGap(parseFloat(e.target.value))}
                            className="w-full accent-cyan-400 cursor-pointer"
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 pt-1">
                          <button
                            type="button"
                            onClick={() => onOpenFaceModal(faceProfile ? 'verify' : 'enroll')}
                            className="px-2.5 py-2 rounded-lg bg-slate-950 hover:bg-cyan-500/20 border border-slate-800 text-cyan-300 text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <ScanFace className="w-3.5 h-3.5" />
                            Escanear Rostro
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenPhoneLinkModal('install')}
                            className="px-2.5 py-2 rounded-lg bg-slate-950 hover:bg-cyan-500/20 border border-slate-800 text-emerald-300 text-[11px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Instalar App
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* User Identity, Voice & Tone Control */}
              <div className={`${mobileSphereCollapsed ? 'hidden lg:block' : 'block'} p-3.5 rounded-xl bg-slate-900/75 border border-slate-800 space-y-2.5`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">
                      {formatUserAddress(userProfile)} · {ASSISTANCE_TONES[userProfile.assistanceTone].shortLabel}
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                      F0: {liveF0 > 0 ? `${liveF0}Hz` : `${masterProfile?.fundamentalFrequency || 140}Hz`} · Coincidencia {biometricResult?.score ?? 98}%
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        playHoloClick();
                        onOpenFaceModal(faceProfile ? 'verify' : 'enroll');
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 border border-cyan-500/35 text-cyan-300 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                      title={faceProfile ? 'Escanear rostro y saludar' : 'Registrar rostro para bienvenida automática'}
                    >
                      <ScanFace className="w-3.5 h-3.5" />
                      Rostro
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playHoloClick();
                        onOpenProfileModal();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 border border-cyan-500/35 text-cyan-300 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                    >
                      <User className="w-3.5 h-3.5" />
                      Perfil
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    {(
                      Object.values(VOICE_ACTOR_PROFILES) as typeof VOICE_ACTOR_PROFILES[JarvisVoiceActorId][]
                    ).map((actor) => {
                      const active = voiceActor === actor.id;
                      return (
                        <button
                          key={actor.id}
                          type="button"
                          onClick={() => {
                            playHoloClick();
                            onChangeVoiceActor(actor.id);
                            setSpeechRate(jarvisSpeech.getSpeechRate());
                          }}
                          title={actor.subtitle}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                              : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-cyan-500/40'
                          }`}
                        >
                          {actor.name}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      playHoloClick();
                      jarvisSpeech.testJarvisVoice();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500 text-cyan-300 hover:text-slate-950 border border-cyan-500/35 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Probar Voz
                  </button>
                </div>
              </div>

              {/* Direct Real-Phone Link & Quick Dialer/WhatsApp */}
              <div className="hidden sm:block p-3.5 rounded-xl bg-slate-900/75 border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-white flex items-center gap-1.5 truncate">
                    <Smartphone className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                    {deviceInfo.deviceLabel}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400 tabular-nums shrink-0">
                    {batteryLevel >= 0 ? `Batería ${batteryLevel}% · ` : ''}
                    {contacts.length} contactos
                  </span>
                </div>

                {/* Direct Number Dial / WhatsApp on Real Phone */}
                <div className="flex items-center gap-1.5">
                  <input
                    type="tel"
                    value={quickDialNumber}
                    onChange={(e) => setQuickDialNumber(e.target.value)}
                    placeholder="Número real (+34, +52...)"
                    className="flex-1 min-w-0 px-3 py-2 bg-black/50 border border-slate-700 rounded-lg text-xs text-white font-mono placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      playHoloClick();
                      if (quickDialNumber.trim()) {
                        dialRealPhone(quickDialNumber.trim());
                      } else {
                        onOpenPhoneLinkModal();
                      }
                    }}
                    className="px-2.5 py-2 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 text-emerald-300 hover:text-slate-950 border border-emerald-500/35 text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                    title="Llamar desde tu teléfono real"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    Llamar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playHoloClick();
                      sendRealWhatsApp(quickDialNumber.trim(), '');
                    }}
                    className="px-2.5 py-2 rounded-lg bg-cyan-500/20 hover:bg-cyan-500 text-cyan-300 hover:text-slate-950 border border-cyan-500/35 text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                    title="Abrir WhatsApp real"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Ambient Wallpaper Selector */}
                <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
                  <span className="text-slate-400">Ambiente:</span>
                  <div className="flex bg-black/50 p-0.5 rounded-lg border border-slate-800">
                    {(
                      [
                        { id: 'day', label: 'Sol', icon: Sun },
                        { id: 'sunset', label: 'Tarde', icon: Sunset },
                        { id: 'night', label: 'Noche', icon: Moon },
                        { id: 'auto', label: 'Auto', icon: null },
                      ] as const
                    ).map((opt) => {
                      const Icon = opt.icon;
                      const active = timeOfDayMode === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            playHoloClick();
                            onChangeTimeOfDayMode(opt.id);
                          }}
                          className={`px-2 py-1 rounded-md flex items-center gap-1 transition-colors cursor-pointer ${
                            active
                              ? 'bg-cyan-500 text-slate-950 font-semibold'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {Icon && <Icon className="w-3 h-3" />}
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* Right Column: Conversational Stream, AI Engine & Real Phone Actions */}
            <section
              className={`flex-1 ${
                showTikTokPanel
                  ? tiktokSide === 'right'
                    ? 'lg:order-2 lg:col-span-5'
                    : 'lg:order-3 lg:col-span-5'
                  : 'lg:col-span-7'
              } flex flex-col min-h-0 rounded-2xl border backdrop-blur-xl overflow-hidden ${
                isImpostor
                  ? 'bg-red-950/80 border-red-500/60'
                  : 'bg-slate-950/85 border-cyan-500/25'
              }`}
            >
              {/* AI Core Bar & Voice/Audio Controls (Wraps cleanly without clipping right buttons) */}
              <div className="px-3 sm:px-4 py-2 bg-slate-900/80 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-1 flex-wrap">
                  {AI_CORES.map((core) => {
                    const active = aiMode === core.id;
                    return (
                      <button
                        key={core.id}
                        type="button"
                        onClick={() => {
                          playCoreSwitchSound();
                          onChangeAiMode(core.id);
                        }}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          active
                            ? core.accent
                            : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                        }`}
                        title={core.badge}
                      >
                        {core.label}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => {
                      playHoloClick();
                      onToggleLiveWeb();
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      useLiveWeb
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-slate-950 text-slate-500 border border-slate-800'
                    }`}
                    title="Búsqueda web en tiempo real"
                  >
                    <Globe className="w-3 h-3" />
                    Web
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playHoloClick();
                      setTikTokVisible(!showTikTokPanel);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      showTikTokPanel
                        ? 'bg-pink-500 text-slate-950 border border-pink-400'
                        : 'bg-slate-950 text-pink-300 border border-pink-500/35 hover:bg-pink-500/15'
                    }`}
                    title="Abrir o cerrar ventana flotante lateral de TikTok"
                  >
                    <Film className="w-3 h-3" />
                    TikTok
                  </button>
                </div>

                <div className="flex items-center gap-1 shrink-0 ml-auto flex-wrap">
                  {/* Adjacent Dual Mini-Mics inside Workspace Header: Voz Jarvis + Hablar Tú */}
                  <div className="flex items-center gap-1 p-0.5 rounded-xl bg-slate-950 border border-cyan-500/30 mr-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        playHoloClick();
                        onActivateJarvisWakeMic();
                      }}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                        isListening && wakeWordOnly
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-amber-300 hover:bg-slate-800'
                      }`}
                      title='Mini-Micrófono 1: Activado al decir "Jarvis"'
                    >
                      <Radio className="w-3 h-3" />
                      <span>Voz Jarvis</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playHoloClick();
                        onToggleDirectTalkMic();
                      }}
                      className={`px-2 py-1 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
                        isListening && !wakeWordOnly
                          ? 'bg-cyan-400 text-slate-950'
                          : 'text-cyan-300 hover:bg-slate-800'
                      }`}
                      title="Mini-Micrófono 2: Encender tú para hablar directo con Jarvis"
                    >
                      <Mic className="w-3 h-3" />
                      <span>Hablar</span>
                    </button>
                  </div>

                  {lastLatencyMs !== null && (
                    <span className="hidden sm:inline text-[11px] font-mono text-emerald-400 tabular-nums mr-1">
                      {lastLatencyMs}ms
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      playHoloClick();
                      onToggleBackgroundMode();
                    }}
                    className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer ${
                      backgroundSessionActive
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                        : backgroundModeEnabled
                        ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                    title="Mantener voz, controles y temporizadores activos al salir de la app"
                  >
                    <Radio className="w-3.5 h-3.5 shrink-0" />
                    <span className="hidden sm:inline">2º Plano</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playHoloClick();
                      setShowVoiceSettings(!showVoiceSettings);
                    }}
                    className={`p-2 rounded-lg transition-colors cursor-pointer ${
                      showVoiceSettings ? 'bg-cyan-500 text-slate-950' : 'text-cyan-300 hover:bg-slate-800'
                    }`}
                    title="Ajustes de voz y tono"
                  >
                    <SlidersHorizontal className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={toggleSound}
                    className="p-2 rounded-lg text-cyan-300 hover:bg-slate-800 transition-colors cursor-pointer"
                    title={soundOn ? 'Silenciar efectos' : 'Activar efectos'}
                  >
                    {soundOn ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playHoloClick();
                      onMinimizeToOrb();
                    }}
                    className="p-2 rounded-lg text-cyan-300 hover:bg-slate-800 transition-colors cursor-pointer"
                    title="Minimizar a orbe flotante"
                  >
                    <Minimize2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Collapsible Voice & Tone Settings */}
              {showVoiceSettings && (
                <div className="px-4 py-2.5 bg-slate-900/95 border-b border-slate-800 space-y-2 text-xs shrink-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={handleToggleWakeWord}
                      className={`px-3 py-1.5 rounded-lg border font-semibold cursor-pointer ${
                        wakeWordOnly
                          ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                          : 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                      }`}
                    >
                      {wakeWordOnly ? 'Solo al decir "Jarvis"' : 'Escucha continua activa'}
                    </button>
                    <button
                      type="button"
                      onClick={handleCycleSpeechSpeed}
                      className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-cyan-300 font-mono font-semibold tabular-nums cursor-pointer"
                    >
                      Cadencia: {speechRate.toFixed(2)}x
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
                    <span className="text-slate-400 shrink-0">Tono:</span>
                    {(
                      Object.values(ASSISTANCE_TONES) as typeof ASSISTANCE_TONES[AssistanceToneId][]
                    ).map((tone) => {
                      const active = userProfile.assistanceTone === tone.id;
                      return (
                        <button
                          key={tone.id}
                          type="button"
                          onClick={() => {
                            playHoloClick();
                            onChangeAssistanceTone(tone.id);
                            setSpeechRate(jarvisSpeech.getSpeechRate());
                          }}
                          className={`px-2.5 py-1 rounded-lg border text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                              : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-cyan-500/40'
                          }`}
                        >
                          {tone.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Biometric Impostor Alert Strip */}
              {isImpostor && (
                <div className="px-4 py-2 bg-red-900/75 border-b border-red-500/50 text-red-100 text-xs flex items-center justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="w-4 h-4 text-red-300 shrink-0" />
                    <span className="font-bold">Alerta de seguridad: voz no autorizada (Bloqueo activo)</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      playHoloClick();
                      onOpenFaceModal('verify');
                    }}
                    className="px-3 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <ScanFace className="w-3.5 h-3.5" />
                    Desbloquear con Rostro
                  </button>
                </div>
              )}

              {/* Active Timers Strip */}
              {activeTimers.length > 0 && (
                <div className="px-4 py-1.5 bg-amber-950/40 border-b border-amber-500/30 flex items-center gap-2 overflow-x-auto text-xs text-amber-200 shrink-0">
                  <Timer className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  {activeTimers.map((t) => (
                    <span key={t.id} className="font-mono font-bold tabular-nums whitespace-nowrap">
                      {t.label}: {t.remainingSeconds}s
                    </span>
                  ))}
                </div>
              )}

              {/* Chat Header Toolbar */}
              <div className="px-4 py-2 bg-slate-950/90 border-b border-slate-800/80 flex items-center justify-between text-xs shrink-0">
                <span className="text-slate-300 flex items-center gap-1.5 font-semibold">
                  <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />
                  Conversación ({chatHistory.length})
                </span>
                <div className="flex items-center gap-2">
                  {chatHistory.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        playHoloClick();
                        onClearHistory();
                      }}
                      className="px-2 py-1 rounded-lg bg-slate-900 hover:bg-red-950/60 border border-slate-800 hover:border-red-500/40 text-slate-400 hover:text-red-300 flex items-center gap-1 transition-colors cursor-pointer"
                      title="Limpiar historial"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      playHoloClick();
                      onExportHistory();
                      setExportedBanner(true);
                      setTimeout(() => setExportedBanner(false), 2400);
                    }}
                    className={`px-2.5 py-1 rounded-lg border font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                      exportedBanner
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : 'bg-slate-900 hover:bg-cyan-500 hover:text-slate-950 border-slate-700 text-cyan-300'
                    }`}
                  >
                    {exportedBanner ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Guardado .txt</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5" />
                        <span>Exportar .txt</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Scrollable Chat Messages */}
              <div className="flex-1 min-h-0 p-3 sm:p-4 overflow-y-auto space-y-3 text-sm bg-black/35">
                {chatHistory.length === 0 ? (
                  <>
                    {lastTranscript && (
                      <div className="p-3 rounded-xl bg-cyan-950/40 border border-cyan-500/25 text-cyan-100">
                        <div className="text-[11px] font-mono text-cyan-400 mb-1">
                          {masterProfile?.ownerName || formatUserAddress(userProfile)}
                        </div>
                        <p className="italic">"{lastTranscript}"</p>
                      </div>
                    )}

                    <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/80 text-slate-100 leading-relaxed">
                      <div className="text-[11px] font-mono text-cyan-300 font-semibold mb-1">
                        J.A.R.V.I.S.
                      </div>
                      <p className="whitespace-pre-wrap">
                        {assistantResponse ||
                          ASSISTANCE_TONES[userProfile.assistanceTone].buildGreeting(
                            formatUserAddress(userProfile)
                          )}
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    {chatHistory.map((msg) => {
                      const msgTime = new Date(msg.timestamp).toLocaleTimeString('es-ES', {
                        hour: '2-digit',
                        minute: '2-digit',
                      });
                      if (msg.sender === 'Usuario') {
                        return (
                          <div
                            key={msg.id}
                            className="p-3 rounded-xl bg-cyan-950/35 border border-cyan-500/25 text-cyan-100"
                          >
                            <div className="flex items-center justify-between mb-1 text-[11px] font-mono text-cyan-400">
                              <span>{masterProfile?.ownerName || formatUserAddress(userProfile)}</span>
                              <span className="tabular-nums">{msgTime}</span>
                            </div>
                            <p className="italic">"{msg.text}"</p>
                          </div>
                        );
                      }

                      const msgMode = msg.aiMode || aiMode;
                      const modeName =
                        msgMode === 'grok'
                          ? 'Grok X'
                          : msgMode === 'gemini'
                          ? 'Gemini 4'
                          : msgMode === 'omni'
                          ? 'Omni-IA'
                          : 'J.A.R.V.I.S.';

                      return (
                        <div
                          key={msg.id}
                          className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/85 text-slate-100 leading-relaxed"
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[11px] font-mono text-cyan-300 font-semibold flex items-center gap-1.5">
                              {msgMode === 'grok' ? (
                                <Zap className="w-3.5 h-3.5 text-amber-400" />
                              ) : msgMode === 'omni' ? (
                                <Brain className="w-3.5 h-3.5 text-purple-400" />
                              ) : msgMode === 'gemini' ? (
                                <Cpu className="w-3.5 h-3.5 text-blue-400" />
                              ) : (
                                <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                              )}
                              {modeName}
                            </span>

                            <div className="flex items-center gap-1.5">
                              <span className="text-[11px] font-mono text-slate-400 tabular-nums mr-1">
                                {msgTime}
                              </span>
                              <button
                                type="button"
                                onClick={async () => {
                                  const ok = await copyToClipboard(msg.text);
                                  if (ok) {
                                    setCopiedMsgId(msg.id);
                                    setTimeout(
                                      () => setCopiedMsgId((curr) => (curr === msg.id ? null : curr)),
                                      1800
                                    );
                                  }
                                }}
                                className="p-1 rounded-lg text-slate-400 hover:text-cyan-300 cursor-pointer"
                                title="Copiar respuesta"
                              >
                                {copiedMsgId === msg.id ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => shareNativeText('J.A.R.V.I.S.', msg.text)}
                                className="p-1 rounded-lg text-slate-400 hover:text-cyan-300 cursor-pointer"
                                title="Compartir en tu teléfono"
                              >
                                <Share2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <p className="whitespace-pre-wrap">{msg.text}</p>

                          {msg.sources && msg.sources.length > 0 && (
                            <div className="mt-2.5 pt-2 border-t border-slate-800 space-y-1.5">
                              <span className="text-[11px] font-mono text-emerald-400 block">
                                Fuentes Web
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {msg.sources.map((src, i) => (
                                  <a
                                    key={i}
                                    href={src.uri}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-950/50 border border-emerald-500/30 text-xs text-emerald-300 hover:bg-emerald-900/50 max-w-full truncate"
                                  >
                                    <ExternalLink className="w-3 h-3 shrink-0" />
                                    <span className="truncate max-w-[200px]">{src.title}</span>
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {isProcessing && (
                      <div className="p-3.5 rounded-xl border border-cyan-500/40 bg-slate-900/90 text-slate-100 leading-relaxed">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-[11px] font-mono text-cyan-300 font-semibold">
                            {aiMode.toUpperCase()}
                          </span>
                          <span className="text-[11px] font-mono text-amber-300">Respondiendo...</span>
                        </div>
                        <p className="whitespace-pre-wrap">{assistantResponse || '...'}</p>
                        {sources.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {sources.map((src, i) => (
                              <a
                                key={i}
                                href={src.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-950/50 border border-emerald-500/30 text-xs text-emerald-300"
                              >
                                <ExternalLink className="w-3 h-3 shrink-0" />
                                <span className="truncate max-w-[180px]">{src.title}</span>
                              </a>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Real Phone Quick Actions Bar */}
              <div className="px-3 py-2 bg-slate-900/75 border-t border-slate-800 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    playHoloClick();
                    onChangeTab('notifications');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-cyan-500/35 text-cyan-300 text-xs font-medium whitespace-nowrap flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Avisos{unreadNotifCount > 0 ? ` (${unreadNotifCount})` : ''}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playHoloClick();
                    onChangeTab('gmail');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-cyan-500/35 text-cyan-300 text-xs font-medium whitespace-nowrap flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Correo</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSendManualCommand('Importar contactos del teléfono')}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-cyan-300 text-xs font-medium whitespace-nowrap flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5" />
                  Contactos
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playHoloClick();
                    onOpenMessageOverlay({ mode: 'whatsapp' });
                  }}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 text-emerald-200 hover:text-slate-950 border border-emerald-400/50 text-xs font-bold whitespace-nowrap flex items-center gap-1.5 shrink-0 cursor-pointer transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  Mensaje Superpuesto
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playHoloClick();
                    onChangeTab('whatsapp');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-emerald-500/40 text-emerald-300 text-xs font-medium whitespace-nowrap flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp & Control
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playHoloClick();
                    onChangeTab('diagnostics');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-cyan-500/40 text-cyan-300 text-xs font-medium whitespace-nowrap flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Cpu className="w-3.5 h-3.5" />
                  Auto-Reparar
                </button>
                <button
                  type="button"
                  onClick={() => onSendManualCommand('Dónde estoy')}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-cyan-300 text-xs font-medium whitespace-nowrap flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  GPS
                </button>
                <button
                  type="button"
                  onClick={() => onSendManualCommand('Pon un temporizador de 15 segundos')}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-amber-300 text-xs font-medium whitespace-nowrap flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Timer className="w-3.5 h-3.5" />
                  15s
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playHoloClick();
                    shareNativeText('J.A.R.V.I.S.', assistantResponse || 'J.A.R.V.I.S. en línea.');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-cyan-300 text-xs font-medium whitespace-nowrap flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  Compartir
                </button>
                <button
                  type="button"
                  onClick={() => onSendManualCommand('Agenda reunión a las 16:00')}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium whitespace-nowrap flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  Agenda
                </button>
                <button
                  type="button"
                  onClick={() => onSendManualCommand('Toma nota de prueba')}
                  className="px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-medium whitespace-nowrap flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Nota
                </button>
                <button
                  type="button"
                  onClick={onSimulateImpostorVoice}
                  className="px-3 py-1.5 rounded-lg bg-red-950/60 hover:bg-red-900/70 border border-red-500/40 text-red-300 text-xs font-medium whitespace-nowrap flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <UserX className="w-3.5 h-3.5" />
                  Impostor
                </button>
              </div>

              {/* Mic Status / Error Notice */}
              {micNotice && (
                <div className="px-3 py-1.5 bg-amber-950/60 border-t border-amber-500/40 text-amber-100 text-xs flex items-center justify-between gap-2 shrink-0 flex-wrap">
                  <span className="flex-1 min-w-0">{micNotice.text}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    {micNotice.canRetryMic && (
                      <button
                        type="button"
                        onClick={() => startDictation()}
                        className="px-2 py-0.5 rounded-md bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold text-[11px] cursor-pointer"
                      >
                        Reintentar
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setMicNotice(null)}
                      className="text-amber-300 hover:text-white shrink-0 cursor-pointer"
                      aria-label="Cerrar aviso"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Bottom Native Blue Microphone & Keyboard Input Bar (Zero WhatsApp red bar, writes live into input field) */}
              <div className="p-3 bg-slate-900/90 border-t border-slate-800 flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => startDictation()}
                  className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center shrink-0 transition-all cursor-pointer shadow-sm ${
                    dictateState === 'listening'
                      ? 'bg-sky-400 text-slate-950 ring-2 ring-cyan-300 animate-pulse'
                      : dictateState === 'transcribing'
                      ? 'bg-cyan-700 text-white'
                      : 'bg-sky-500 hover:bg-sky-400 text-slate-950'
                  }`}
                  title={
                    dictateState === 'listening'
                      ? 'Escuchando dictado nativo (toca para detener)'
                      : 'Dictar por micrófono nativo azul'
                  }
                  aria-label="Micrófono de dictado nativo"
                >
                  {dictateState === 'transcribing' ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Mic className="w-5 h-5" />
                  )}
                </button>

                <form onSubmit={handleSubmitText} className="flex-1 flex items-center gap-2 min-w-0">
                  <input
                    ref={inputRef}
                    type="text"
                    enterKeyHint="send"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder={
                      dictateState === 'listening'
                        ? 'Escuchando tu voz ahora...'
                        : dictateState === 'transcribing'
                        ? 'Convirtiendo voz a texto...'
                        : `Escribe o toca el micrófono azul para ${aiMode.toUpperCase()}...`
                    }
                    className={`flex-1 min-w-0 min-h-[44px] px-3.5 py-2 bg-black/55 border rounded-xl text-sm text-white placeholder:text-slate-500 focus:outline-none ${
                      dictateState === 'listening'
                        ? 'border-sky-400 ring-1 ring-sky-400/50'
                        : 'border-slate-700 focus:border-cyan-400'
                    }`}
                  />
                  <button
                    type="submit"
                    className="min-w-[44px] min-h-[44px] px-3.5 rounded-xl bg-cyan-950 hover:bg-cyan-500 border border-cyan-500/40 text-cyan-300 hover:text-slate-950 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                    aria-label="Enviar"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
};
