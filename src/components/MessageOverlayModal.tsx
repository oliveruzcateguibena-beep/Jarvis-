import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Send,
  Mic,
  User,
  MessageCircle,
  Smartphone,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import { ContactItem, PhoneNotificationItem } from '../types/jarvis';
import { playHoloClick } from '../services/audioFx';

export interface MessageOverlayDraft {
  mode: 'whatsapp' | 'sms';
  contactName: string;
  phone: string;
  text: string;
  incomingNotification?: PhoneNotificationItem | null;
}

interface MessageOverlayModalProps {
  isOpen: boolean;
  draft: MessageOverlayDraft | null;
  contacts: ContactItem[];
  onClose: () => void;
  onSendInApp: (payload: {
    mode: 'whatsapp' | 'sms';
    contactName: string;
    phone: string;
    text: string;
    incomingNotification?: PhoneNotificationItem | null;
  }) => Promise<void> | void;
}

export const MessageOverlayModal: React.FC<MessageOverlayModalProps> = ({
  isOpen,
  draft,
  contacts,
  onClose,
  onSendInApp,
}) => {
  const [mode, setMode] = useState<'whatsapp' | 'sms'>('whatsapp');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [text, setText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sentBanner, setSentBanner] = useState(false);
  const [isDictating, setIsDictating] = useState(false);
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (isOpen && draft) {
      setMode(draft.mode || 'whatsapp');
      setContactName(draft.contactName || '');
      setPhone(draft.phone || '');
      setText(draft.text || '');
      setSentBanner(false);
    }
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
    };
  }, [isOpen, draft]);

  if (!isOpen) return null;

  const handlePickContact = (c: ContactItem) => {
    playHoloClick();
    setContactName(c.name);
    setPhone(c.phone);
  };

  const handleNativeDictate = () => {
    playHoloClick();
    // 1. Try native Android RecognizerIntent bridge first
    if (typeof window !== 'undefined' && (window as any).JarvisAndroidBridge?.startVoiceDictation) {
      const prevHandler = (window as any).__onJarvisNativeSpeech;
      (window as any).__onJarvisNativeSpeech = (spoken: string) => {
        if (spoken && spoken.trim()) {
          setText((prev) => (prev ? `${prev.trim()} ${spoken.trim()}` : spoken.trim()));
        }
        (window as any).__onJarvisNativeSpeech = prevHandler;
      };
      (window as any).JarvisAndroidBridge.startVoiceDictation();
      return;
    }

    // 2. Web SpeechRecognition fallback streaming live into textarea
    const SpeechRec =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) return;

    if (isDictating && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      setIsDictating(false);
      return;
    }

    const rec = new SpeechRec();
    rec.lang = 'es-ES';
    rec.interimResults = true;
    rec.continuous = false;
    recognitionRef.current = rec;
    setIsDictating(true);
    const baseText = text.trim();

    rec.onresult = (ev: any) => {
      let spoken = '';
      for (let i = 0; i < ev.results.length; i++) {
        spoken += ev.results[i][0].transcript;
      }
      if (spoken.trim()) {
        setText(baseText ? `${baseText} ${spoken.trim()}` : spoken.trim());
      }
    };
    rec.onend = () => setIsDictating(false);
    rec.onerror = () => setIsDictating(false);
    try {
      rec.start();
    } catch {
      setIsDictating(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    playHoloClick();
    setIsSending(true);
    try {
      await onSendInApp({
        mode,
        contactName: contactName.trim() || phone.trim() || 'Contacto',
        phone: phone.trim(),
        text: text.trim(),
        incomingNotification: draft?.incomingNotification || null,
      });
      setSentBanner(true);
      setTimeout(() => {
        setSentBanner(false);
        onClose();
      }, 900);
    } finally {
      setIsSending(false);
    }
  };

  const displayRecipient = contactName.trim() || phone.trim() || 'Selecciona un contacto';

  return (
    <div className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-150">
      <div className="w-full max-w-lg rounded-2xl bg-slate-950 border border-cyan-400/50 shadow-[0_0_50px_rgba(6,182,212,0.3)] overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header with prominent X close button */}
        <div className="px-4 py-3 bg-slate-900/95 border-b border-cyan-500/30 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
              <MessageCircle className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xs sm:text-sm font-bold text-white truncate">
                Mensajería en Superposición J.A.R.V.I.S.
              </h3>
              <p className="text-[11px] text-cyan-300 truncate">
                Envía y responde sin salir de la aplicación
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playHoloClick();
              onClose();
            }}
            className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-red-500/25 border border-slate-700 hover:border-red-400/50 text-slate-200 hover:text-white flex items-center justify-center cursor-pointer transition-colors shrink-0"
            aria-label="Cerrar superposición de mensaje"
            title="Cerrar (X)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-4 space-y-3.5 overflow-y-auto">
          {/* Incoming Context (if replying) */}
          {draft?.incomingNotification && (
            <div className="p-3 rounded-xl bg-slate-900/90 border border-emerald-500/30 space-y-1">
              <span className="text-[10px] font-mono uppercase text-emerald-300">
                Mensaje recibido de {draft.incomingNotification.title}:
              </span>
              <p className="text-xs text-slate-200 italic">
                "{draft.incomingNotification.body}"
              </p>
            </div>
          )}

          {/* Live Preview Banner: WHO Jarvis will message & WHAT Jarvis will write */}
          <div className="p-3.5 rounded-xl bg-cyan-950/40 border border-cyan-500/35 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Vista previa de envío directo
              </span>
              <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800">
                <button
                  type="button"
                  onClick={() => setMode('whatsapp')}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                    mode === 'whatsapp'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => setMode('sms')}
                  className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                    mode === 'sms'
                      ? 'bg-cyan-500 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  SMS
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-200 font-bold text-xs shrink-0">
                <User className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">
                  Para: {displayRecipient}
                </p>
                <p className="text-[11px] font-mono text-slate-400 truncate">
                  {phone ? `Número: ${phone}` : 'Sin número manual (selector / respuesta directa)'}
                </p>
              </div>
            </div>

            <div className="p-2.5 rounded-lg bg-black/60 border border-slate-800">
              <span className="text-[10px] font-mono text-slate-400 block mb-0.5">
                Lo que J.A.R.V.I.S. va a escribir:
              </span>
              <p className="text-xs text-cyan-100 whitespace-pre-wrap">
                {text.trim() || 'Escribe o dicta abajo el mensaje para este contacto...'}
              </p>
            </div>
          </div>

          {/* Quick Contacts Strip */}
          {contacts.length > 0 && (
            <div className="space-y-1">
              <span className="text-[11px] text-slate-400 font-medium">Contactos rápidos:</span>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {contacts.slice(0, 10).map((c) => {
                  const selected = phone === c.phone && c.phone !== '';
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => handlePickContact(c)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 border cursor-pointer transition-colors ${
                        selected
                          ? 'bg-cyan-500 text-slate-950 border-cyan-400 font-bold'
                          : 'bg-slate-900 hover:bg-slate-800 text-slate-200 border-slate-700'
                      }`}
                    >
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Recipient Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Nombre del contacto"
              className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Teléfono (+34, +52...)"
              className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 font-mono"
            />
          </div>

          {/* Message Editor + Native Blue Mic */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-300">
                Mensaje a enviar:
              </label>
              <button
                type="button"
                onClick={handleNativeDictate}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                  isDictating
                    ? 'bg-cyan-400 text-slate-950 animate-pulse'
                    : 'bg-cyan-500/20 hover:bg-cyan-500 text-cyan-300 hover:text-slate-950 border border-cyan-500/40'
                }`}
              >
                <Mic className="w-3.5 h-3.5" />
                <span>{isDictating ? 'Escuchando...' : 'Dictar'}</span>
              </button>
            </div>
            <textarea
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Escribe o dicta exactamente lo que enviará J.A.R.V.I.S..."
              className="w-full p-3 rounded-xl bg-black/70 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 resize-none"
            />
          </div>

          {sentBanner && (
            <div className="p-2.5 rounded-xl bg-emerald-950/60 border border-emerald-400/50 text-emerald-200 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>¡Mensaje enviado desde J.A.R.V.I.S. sin salir de la app!</span>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                playHoloClick();
                onClose();
              }}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
            >
              Cerrar (X)
            </button>
            <button
              type="submit"
              disabled={isSending || !text.trim()}
              className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>{isSending ? 'Enviando...' : `Enviar por ${mode === 'whatsapp' ? 'WhatsApp' : 'SMS'}`}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
