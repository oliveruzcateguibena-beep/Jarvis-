import React, { useState } from 'react';
import {
  Mail,
  Search,
  Sparkles,
  RefreshCw,
  Volume2,
  UserX,
  Star,
  Inbox,
  LogOut,
  Loader2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { GmailEmailItem, GmailIntelligenceReport } from '../../types/jarvis';
import { fetchGmailFullMessageBody } from '../../services/gmailClient';
import { playHoloClick } from '../../services/audioFx';

interface GmailAppProps {
  userEmail: string | null;
  hasAccessToken: boolean;
  isSigningIn: boolean;
  isLoading: boolean;
  emails: GmailEmailItem[];
  report: GmailIntelligenceReport | null;
  error: string | null;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  onSignIn: (email?: string) => Promise<void>;
  onSignOut: () => Promise<void>;
  onRefreshAndAnalyze: (query?: string) => Promise<void>;
  onSpeakText: (text: string) => void;
}

export const GmailApp: React.FC<GmailAppProps> = ({
  userEmail,
  hasAccessToken,
  isSigningIn,
  isLoading,
  emails,
  report,
  error,
  searchQuery,
  onSearchQueryChange,
  onSignIn,
  onSignOut,
  onRefreshAndAnalyze,
  onSpeakText,
}) => {
  const [viewFilter, setViewFilter] = useState<'important' | 'ignored' | 'all'>('important');
  const [expandedEmailId, setExpandedEmailId] = useState<string | null>(null);
  const [fullBodies, setFullBodies] = useState<Record<string, string>>({});
  const [loadingBodyId, setLoadingBodyId] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState<string>('uzcateguivicente087@gmail.com');

  const importantSet = new Set(report?.importantIds || []);
  const importantEmails = emails.filter(
    (e) => importantSet.has(e.id) || (importantSet.size === 0 && (e.importantByGmail || e.unread))
  );
  const ignoredPeople = report?.ignoredPeople || [];

  const handleToggleExpand = async (item: GmailEmailItem) => {
    playHoloClick();
    if (expandedEmailId === item.id) {
      setExpandedEmailId(null);
      return;
    }
    setExpandedEmailId(item.id);
    if (!fullBodies[item.id]) {
      setLoadingBodyId(item.id);
      try {
        const text = await fetchGmailFullMessageBody(item.id);
        setFullBodies((prev) => ({ ...prev, [item.id]: text || item.snippet }));
      } catch {
        setFullBodies((prev) => ({ ...prev, [item.id]: item.snippet }));
      } finally {
        setLoadingBodyId(null);
      }
    }
  };

  if (!hasAccessToken) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 bg-slate-950 text-slate-100 text-center overflow-y-auto">
        <div className="max-w-md w-full p-6 rounded-2xl bg-slate-900/85 border border-cyan-500/35 space-y-4 shadow-xl">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center text-cyan-300 mx-auto">
            <Mail className="w-6 h-6" />
          </div>

          <div className="space-y-1.5">
            <h2 className="text-base font-bold text-white">Conectar Gmail en J.A.R.V.I.S.</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Vincula tu cuenta Google directamente dentro de J.A.R.V.I.S. sin redirecciones externas ni errores 403, para sincronizar tus avisos de Gmail, resumir hilos importantes y detectar mensajes pendientes.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-start gap-2 text-left">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-2 text-left">
            <label className="text-[11px] font-semibold text-cyan-300 block">
              Tu correo Gmail:
            </label>
            <input
              type="email"
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="tu-correo@gmail.com"
              className="w-full min-h-[42px] px-3.5 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
            <div className="flex flex-wrap gap-1.5">
              {['uzcateguivicente087@gmail.com', 'oliveruzcateguibena@gmail.com'].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    playHoloClick();
                    setEmailInput(preset);
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono border cursor-pointer transition-colors ${
                    emailInput === preset
                      ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-center pt-1">
            <button
              type="button"
              disabled={isSigningIn}
              onClick={() => {
                playHoloClick();
                onSignIn(emailInput.trim());
              }}
              className="w-full justify-center inline-flex items-center gap-3 px-5 min-h-[44px] rounded-xl bg-white hover:bg-slate-100 text-[#1f1f1f] font-semibold text-sm border border-[#747775] shadow-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              <div className="w-5 h-5 shrink-0">
                <svg
                  version="1.1"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 48 48"
                  style={{ display: 'block' }}
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                  <path fill="none" d="M0 0h48v48H0z" />
                </svg>
              </div>
              <span className="whitespace-nowrap">
                {isSigningIn ? 'Conectando...' : 'Conectar Cuenta Google'}
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const displayedEmails = viewFilter === 'important' ? importantEmails : emails;

  return (
    <div className="h-full flex flex-col bg-slate-950 text-slate-100 overflow-hidden">
      {/* Header Toolbar */}
      <div className="px-4 py-3 bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Mail className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>Gmail Real</span>
          </h2>
          <p className="text-xs text-slate-400 truncate mt-0.5 tabular-nums">
            {userEmail || 'Cuenta vinculada'} · {emails.length} hilos · {importantEmails.length} importantes · {ignoredPeople.length} personas esperando
          </p>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => {
              playHoloClick();
              onRefreshAndAnalyze(searchQuery);
            }}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 transition-colors"
          >
            {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            <span>Analizar Bandeja</span>
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => {
              playHoloClick();
              onRefreshAndAnalyze('');
            }}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            title="Recargar todos los correos recientes"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Actualizar</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playHoloClick();
              onSignOut();
            }}
            className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-red-950/60 border border-slate-800 text-slate-300 hover:text-red-300 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            title="Cerrar sesión de Gmail"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
      </div>

      {/* Real Gmail Search Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          playHoloClick();
          setViewFilter('all');
          onRefreshAndAnalyze(searchQuery);
        }}
        className="px-4 py-2.5 bg-slate-950 border-b border-slate-800/80 flex items-center gap-2 shrink-0"
      >
        <div className="flex-1 min-w-0 relative flex items-center">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchQueryChange(e.target.value)}
            placeholder="Buscar cualquier correo real (ej. factura, trabajo, from:nombre, is:unread)..."
            className="w-full min-h-[40px] pl-9 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
          />
        </div>
        <button
          type="submit"
          disabled={isLoading}
          className="min-h-[40px] px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 border border-cyan-500/35 text-cyan-200 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
        >
          Buscar
        </button>
      </form>

      {/* Category Switcher Tabs */}
      <div className="px-4 py-2 bg-slate-900/50 border-b border-slate-800 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
        <button
          type="button"
          onClick={() => {
            playHoloClick();
            setViewFilter('important');
          }}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
            viewFilter === 'important'
              ? 'bg-cyan-500 text-slate-950'
              : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
          }`}
        >
          <Star className="w-3.5 h-3.5" />
          <span>Importantes ({importantEmails.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            playHoloClick();
            setViewFilter('ignored');
          }}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
            viewFilter === 'ignored'
              ? 'bg-amber-400 text-slate-950'
              : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
          }`}
        >
          <UserX className="w-3.5 h-3.5" />
          <span>Personas que ignoras ({ignoredPeople.length})</span>
        </button>

        <button
          type="button"
          onClick={() => {
            playHoloClick();
            setViewFilter('all');
          }}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
            viewFilter === 'all'
              ? 'bg-cyan-500 text-slate-950'
              : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
          }`}
        >
          <Inbox className="w-3.5 h-3.5" />
          <span>Todos / Búsqueda ({emails.length})</span>
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-3">
        {error && (
          <div className="p-3 rounded-xl bg-red-950/60 border border-red-500/40 text-xs text-red-200 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Spoken Intelligence Summary Card */}
        {report?.spokenSummary && (
          <div className="p-3.5 rounded-2xl bg-cyan-950/35 border border-cyan-500/35 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-cyan-300">
                Diagnóstico Real de tu Bandeja (IA)
              </span>
              <button
                type="button"
                onClick={() => {
                  playHoloClick();
                  onSpeakText(report.spokenSummary);
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-cyan-500 hover:text-slate-950 text-cyan-300 text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                <span>Leer Resumen</span>
              </button>
            </div>
            <p className="text-sm text-slate-100 leading-relaxed">{report.spokenSummary}</p>
          </div>
        )}

        {isLoading && emails.length === 0 ? (
          <div className="py-12 text-center space-y-2 text-slate-400">
            <Loader2 className="w-7 h-7 animate-spin text-cyan-400 mx-auto" />
            <p className="text-xs">Consultando tus correos reales en Gmail...</p>
          </div>
        ) : viewFilter === 'ignored' ? (
          ignoredPeople.length === 0 ? (
            <div className="p-6 rounded-2xl border border-dashed border-slate-800 text-center space-y-1.5">
              <UserX className="w-7 h-7 text-slate-600 mx-auto" />
              <p className="text-sm font-semibold text-slate-200">
                No se detectan personas reales pendientes de respuesta
              </p>
              <p className="text-xs text-slate-400">
                Todas tus conversaciones humanas recientes están al día según tus hilos reales de Gmail.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {ignoredPeople.map((person, idx) => (
                <div
                  key={`${person.threadId}-${idx}`}
                  className="p-3.5 rounded-2xl bg-amber-950/20 border border-amber-500/35 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs text-amber-300 font-semibold flex-wrap">
                        <span>{person.name}</span>
                        <span className="text-slate-500" aria-hidden="true">·</span>
                        <span className="font-mono text-slate-300 truncate">{person.email}</span>
                        <span className="text-slate-500" aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{person.waitingLabel}</span>
                      </div>
                      <h4 className="text-sm font-bold text-white mt-0.5 truncate">{person.subject}</h4>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onSpeakText(
                          `Estás dejando sin respuesta a ${person.name} desde hace ${person.waitingLabel}, sobre el asunto: ${person.subject}. ${person.reason}`
                        )
                      }
                      className="min-h-[38px] px-3 rounded-xl bg-slate-800 hover:bg-amber-400 hover:text-slate-950 text-amber-300 text-xs font-semibold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Leer</span>
                    </button>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{person.reason}</p>
                </div>
              ))}
            </div>
          )
        ) : displayedEmails.length === 0 ? (
          <div className="p-6 rounded-2xl border border-dashed border-slate-800 text-center space-y-1.5">
            <Mail className="w-7 h-7 text-slate-600 mx-auto" />
            <p className="text-sm font-semibold text-slate-200">Sin resultados para mostrar</p>
            <p className="text-xs text-slate-400">
              Prueba buscando otro término arriba o pulsa "Actualizar" para recargar tu bandeja real.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {displayedEmails.map((email) => {
              const isExpanded = expandedEmailId === email.id;
              const aiReason = report?.importanceReasons?.[email.id];
              const isImp = importantSet.has(email.id) || email.importantByGmail;
              const dateStr = new Date(email.dateIso).toLocaleDateString('es-ES', {
                day: '2-digit',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <div
                  key={email.id}
                  className={`p-3.5 rounded-2xl border space-y-2 transition-colors ${
                    isImp
                      ? 'bg-cyan-950/20 border-cyan-500/35'
                      : 'bg-slate-900/75 border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-xs text-slate-400 flex-wrap">
                        <span className="font-semibold text-cyan-300">{email.fromName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[11px] truncate">{email.fromEmail}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{dateStr}</span>
                        {email.unread && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-300 font-semibold">No leído</span>
                          </>
                        )}
                      </div>
                      <h4 className="text-sm font-bold text-white">{email.subject}</h4>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onSpeakText(
                            `Correo de ${email.fromName}. Asunto: ${email.subject}. ${fullBodies[email.id] || email.snippet}`
                          )
                        }
                        className="min-h-[38px] px-2.5 rounded-xl bg-slate-800 hover:bg-cyan-500 hover:text-slate-950 text-cyan-300 text-xs font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer"
                        title="Leer correo en voz alta"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Leer</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleExpand(email)}
                        className="min-w-[38px] min-h-[38px] rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 flex items-center justify-center cursor-pointer"
                        aria-label={isExpanded ? 'Contraer correo' : 'Leer completo'}
                      >
                        {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {aiReason && (
                    <p className="text-xs text-cyan-200/95">
                      Por qué importa: {aiReason}
                    </p>
                  )}

                  <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {isExpanded
                      ? loadingBodyId === email.id
                        ? 'Cargando texto completo del correo...'
                        : fullBodies[email.id] || email.snippet
                      : email.snippet}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
