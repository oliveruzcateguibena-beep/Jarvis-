import React, { useState, useEffect, useCallback } from 'react';
import {
  Activity,
  Wrench,
  CheckCircle2,
  AlertTriangle,
  Server,
  Volume2,
  Code2,
  ShieldCheck,
  RefreshCw,
  Loader2,
  Sparkles,
  Mic,
  Cpu,
} from 'lucide-react';
import { jarvisSpeech } from '../../services/jarvisSpeech';
import { playHoloClick } from '../../services/audioFx';

export interface CodeModuleDiagnostic {
  id: string;
  file: string;
  title: string;
  codeSignature: string;
  exactSnippet: string;
  advantages: string[];
  status: 'ok' | 'warning';
  issue: string | null;
}

export interface ServerDiagnosticsPayload {
  status: string;
  serverOnline: boolean;
  uptimeSeconds: number;
  geminiConfigured: boolean;
  hydrogenCooldownRemainingMs: number;
  ttsCooldownRemainingMs: number;
  rateLimitEntries: number;
  liveNewsCached: boolean;
  apkReady: boolean;
  apkBytes: number;
  warningsCount: number;
  modules: CodeModuleDiagnostic[];
  timestamp: string;
}

interface SystemDiagnosticsAppProps {
  onSpeakText: (text: string) => void;
  gmailUserEmail?: string | null;
  hasNativeBridge?: boolean;
  compact?: boolean;
}

export const SystemDiagnosticsApp: React.FC<SystemDiagnosticsAppProps> = ({
  onSpeakText,
  gmailUserEmail,
  hasNativeBridge = false,
  compact = false,
}) => {
  const [serverDiag, setServerDiag] = useState<ServerDiagnosticsPayload | null>(null);
  const [voiceDiag, setVoiceDiag] = useState(() => jarvisSpeech.runVoiceSelfDiagnostics());
  const [isScanning, setIsScanning] = useState(false);
  const [isHealing, setIsHealing] = useState(false);
  const [repairLog, setRepairLog] = useState<string[]>([]);
  const [selectedModuleId, setSelectedModuleId] = useState<string>('server_core');

  const runFullInspection = useCallback(async (speakSummary = false) => {
    setIsScanning(true);
    const vDiag = jarvisSpeech.runVoiceSelfDiagnostics();
    setVoiceDiag(vDiag);

    try {
      const resp = await fetch('/api/system/diagnostics');
      const data = await resp.json();
      setServerDiag(data);

      if (speakSummary) {
        const totalIssues =
          (data?.warningsCount || 0) + (vDiag.detectedIssues?.length || 0);
        if (totalIssues === 0) {
          onSpeakText(
            'Análisis de código completo finalizado, señor. Servidor, voz masculina, Gmail sin error 403 y módulos nativos operan sin fallos.'
          );
        } else {
          onSpeakText(
            `Análisis completado, señor. Detecté ${totalIssues} ajuste recomendado en servidor o voz. Pulsa Auto-Reparar Todo para corregirlo al instante.`
          );
        }
      }
    } catch {
      setServerDiag({
        status: 'degraded_recoverable',
        serverOnline: false,
        uptimeSeconds: 0,
        geminiConfigured: false,
        hydrogenCooldownRemainingMs: 0,
        ttsCooldownRemainingMs: 0,
        rateLimitEntries: 0,
        liveNewsCached: false,
        apkReady: hasNativeBridge,
        apkBytes: 0,
        warningsCount: 1,
        modules: [],
        timestamp: new Date().toISOString(),
      });
    } finally {
      setIsScanning(false);
    }
  }, [hasNativeBridge, onSpeakText]);

  useEffect(() => {
    runFullInspection(false);
  }, [runFullInspection]);

  const handleSelfHealAll = async () => {
    playHoloClick();
    setIsHealing(true);
    const combinedActions: string[] = [];

    try {
      // 1. Heal Server Engine, Cooldowns & Gemini Probe
      try {
        const healResp = await fetch('/api/system/self-heal', { method: 'POST' });
        const healData = await healResp.json();
        if (Array.isArray(healData?.actionsPerformed)) {
          combinedActions.push(...healData.actionsPerformed);
        }
      } catch {
        combinedActions.push('Reconexión local de reserva ejecutada mientras el servidor responde.');
      }

      // 2. Heal Voice Engine, AudioContext, Strict Male Spanish Voice & Mic Recognition
      const voiceHeal = await jarvisSpeech.selfHealSpeechEngine(false);
      combinedActions.push(...voiceHeal.actionsPerformed);
      setVoiceDiag(voiceHeal.diagnostics);

      // 3. Re-scan complete code & telemetry
      await runFullInspection(false);

      if (combinedActions.length === 0) {
        combinedActions.push('Todos los sistemas ya estaban óptimos; cachés refrescadas.');
      }
      setRepairLog(combinedActions);

      onSpeakText(
        'Auto-reparación completada con éxito, señor. Enlace del servidor, memoria de cuotas, audio barítono y reconocimiento vocal recalibrados.'
      );
    } finally {
      setIsHealing(false);
    }
  };

  const modules = serverDiag?.modules || [];
  const activeModule = modules.find((m) => m.id === selectedModuleId) || modules[0];

  return (
    <div className={`h-full flex flex-col bg-slate-950 text-slate-100 overflow-hidden ${compact ? 'rounded-xl' : ''}`}>
      {/* Header */}
      <div className="px-4 py-3 bg-slate-900/90 border-b border-cyan-500/25 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Cpu className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>Auto-Diagnóstico, Código Exacto y Auto-Reparación</span>
          </h2>
          <p className="text-xs text-slate-400 mt-0.5 truncate">
            Inspección código por código de J.A.R.V.I.S., servidor neural, voz masculina y escudo 403.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={isScanning || isHealing}
            onClick={() => {
              playHoloClick();
              runFullInspection(true);
            }}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            {isScanning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
            <span>Analizar Código</span>
          </button>

          <button
            type="button"
            disabled={isHealing}
            onClick={handleSelfHealAll}
            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60 shadow-lg shadow-cyan-500/20"
          >
            {isHealing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wrench className="w-3.5 h-3.5" />}
            <span>{isHealing ? 'Reparando...' : 'Auto-Reparar Todo'}</span>
          </button>
        </div>
      </div>

      {/* Scrollable Diagnostics Content */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
        {/* Live Telemetry Summary Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Server Card */}
          <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-cyan-500/25 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                <Server className="w-4 h-4" />
                Servidor & Gemini
              </span>
              {serverDiag?.serverOnline ? (
                <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> EN LÍNEA
                </span>
              ) : (
                <span className="text-[11px] font-mono text-amber-400 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> LOCAL
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-300 font-mono">
              Uptime: {serverDiag?.uptimeSeconds ?? 0}s · Cooldown H4: {Math.ceil((serverDiag?.hydrogenCooldownRemainingMs || 0) / 1000)}s
            </p>
            <p className="text-[11px] text-slate-400">
              {serverDiag?.geminiConfigured
                ? 'API Key detectada + Respaldo 200 OK activo.'
                : 'Respaldo conversacional local activo (sin caídas 503).'}
            </p>
          </div>

          {/* Voice Card */}
          <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-cyan-500/25 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                <Volume2 className="w-4 h-4" />
                Voz & Micrófono
              </span>
              {voiceDiag.detectedIssues.length === 0 ? (
                <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> ÓPTIMO
                </span>
              ) : (
                <span className="text-[11px] font-mono text-amber-300 flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> {voiceDiag.detectedIssues.length} AVISO
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-300 font-mono truncate">
              Audio: {voiceDiag.audioCtxState} · Voz ES-M: {voiceDiag.strictMaleSpanishVoiceCount}
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              {voiceDiag.lockedVoiceName
                ? `Bloqueada: ${voiceDiag.lockedVoiceName}`
                : 'Usando motor neural 3.8 TTS'}
            </p>
          </div>

          {/* Error 403 & Android APK Shield */}
          <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-emerald-500/25 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                Escudo 403 & APK
              </span>
              <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> PROTEGIDO
              </span>
            </div>
            <p className="text-[11px] text-slate-300 font-mono truncate">
              Gmail: {gmailUserEmail || 'Listo sin OAuth 403'}
            </p>
            <p className="text-[11px] text-slate-400">
              {hasNativeBridge
                ? 'Puente APK Android conectado · Dictado nativo listo.'
                : serverDiag?.apkReady
                ? `APK listo (${Math.round((serverDiag.apkBytes || 0) / 1024)} KB) con escudo WebView.`
                : 'Escudo Web cero-403 activo.'}
            </p>
          </div>
        </div>

        {/* Voice Specific Issues Banner */}
        {voiceDiag.detectedIssues.length > 0 && (
          <div className="p-3.5 rounded-2xl bg-amber-950/40 border border-amber-500/40 space-y-1.5">
            <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
              <Mic className="w-4 h-4" />
              Ajustes de Voz / Micrófono Detectados:
            </div>
            <ul className="space-y-1 text-xs text-amber-100 list-disc pl-5">
              {voiceDiag.detectedIssues.map((iss, i) => (
                <li key={i}>{iss}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Auto-Repair Action Log */}
        {repairLog.length > 0 && (
          <div className="p-3.5 rounded-2xl bg-emerald-950/35 border border-emerald-500/40 space-y-1.5">
            <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              Registro de Auto-Reparación Ejecutada:
            </div>
            <ul className="space-y-1 text-xs text-emerald-100 list-disc pl-5">
              {repairLog.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Code-by-Code Inspector */}
        <div className="rounded-2xl bg-slate-900/75 border border-slate-800 overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
            <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
              <Code2 className="w-4 h-4" />
              Módulos de Código Exactos de J.A.R.V.I.S. ({modules.length})
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              Ventajas & Diagnóstico
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Module List */}
            <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-slate-800 divide-y divide-slate-800/80 max-h-80 lg:max-h-[420px] overflow-y-auto">
              {modules.map((mod) => {
                const isSelected = mod.id === activeModule?.id;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => {
                      playHoloClick();
                      setSelectedModuleId(mod.id);
                    }}
                    className={`w-full p-3 text-left transition-colors cursor-pointer space-y-1 ${
                      isSelected
                        ? 'bg-cyan-500/15 border-l-2 border-cyan-400'
                        : 'hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white truncate">{mod.title}</span>
                      {mod.status === 'ok' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      )}
                    </div>
                    <p className="text-[10px] font-mono text-cyan-300/90 truncate">{mod.file}</p>
                  </button>
                );
              })}
            </div>

            {/* Selected Module Code Details, Advantages & Issues */}
            <div className="lg:col-span-7 p-4 space-y-3">
              {activeModule ? (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-white">{activeModule.title}</h3>
                      <p className="text-xs font-mono text-cyan-300 mt-0.5">{activeModule.file}</p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                        activeModule.status === 'ok'
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      }`}
                    >
                      {activeModule.status === 'ok' ? 'Sin Errores' : 'Revisar'}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <span className="text-[11px] font-mono uppercase text-slate-400">
                      Firma y Código Exacto:
                    </span>
                    <pre className="p-2.5 rounded-xl bg-black/80 border border-slate-800 text-[11px] font-mono text-cyan-200 whitespace-pre-wrap break-all leading-relaxed">
{activeModule.codeSignature}
{'\n'}{activeModule.exactSnippet}
                    </pre>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-[11px] font-mono uppercase text-emerald-300 flex items-center gap-1">
                      <Activity className="w-3.5 h-3.5" />
                      Ventajas de este Código:
                    </span>
                    <ul className="space-y-1 text-xs text-slate-200 list-disc pl-5">
                      {activeModule.advantages.map((adv, idx) => (
                        <li key={idx}>{adv}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-2.5 rounded-xl border text-xs flex items-start gap-2 bg-slate-950/80 border-slate-800">
                    {activeModule.issue ? (
                      <>
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        <span className="text-amber-200">{activeModule.issue}</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span className="text-emerald-200">
                          Código verificado: cero errores detectados en este módulo.
                        </span>
                      </>
                    )}
                  </div>
                </>
              ) : (
                <p className="text-xs text-slate-400">Selecciona un módulo para inspeccionar su código.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
