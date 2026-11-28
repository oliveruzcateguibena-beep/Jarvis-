import React, { useState } from 'react';
import { FileText, Plus, Trash2, Tag, ShieldAlert } from 'lucide-react';
import { NoteItem } from '../../types/jarvis';
import { playHoloClick } from '../../services/audioFx';

interface NotesAppProps {
  notes: NoteItem[];
  onAddNote: (note: Omit<NoteItem, 'id' | 'createdAt'>) => void;
  onDeleteNote: (id: string) => void;
  hasNotesPermission: boolean;
  onRequestPermission: (permission: 'notes.manage') => void;
}

export const NotesApp: React.FC<NotesAppProps> = ({
  notes,
  onAddNote,
  onDeleteNote,
  hasNotesPermission,
  onRequestPermission,
}) => {
  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tags, setTags] = useState('Stark, Misión');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (!hasNotesPermission) {
      onRequestPermission('notes.manage');
      return;
    }

    onAddNote({
      title: title.trim(),
      content: content.trim(),
      tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
    });
    setTitle('');
    setContent('');
    setShowAdd(false);
  };

  return (
    <div className="h-full flex flex-col bg-slate-950 text-slate-200 font-sans">
      <div className="px-4 py-3 bg-slate-900/80 border-b border-cyan-500/20 flex items-center justify-between">
        <h2 className="text-sm font-bold uppercase tracking-wider text-cyan-300 font-mono flex items-center gap-2">
          <FileText className="w-4 h-4 text-cyan-400" />
          Notas & Memoria
        </h2>
        <button
          type="button"
          onClick={() => {
            playHoloClick();
            if (!hasNotesPermission) {
              onRequestPermission('notes.manage');
            } else {
              setShowAdd(true);
            }
          }}
          className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500 text-cyan-300 hover:text-black border border-cyan-500/40 text-xs font-mono font-bold flex items-center gap-1 transition-all"
        >
          <Plus className="w-3.5 h-3.5" />
          Nueva Nota
        </button>
      </div>

      {!hasNotesPermission && (
        <div className="p-3 bg-amber-950/40 border-b border-amber-500/30 flex items-center justify-between text-xs">
          <span className="text-amber-200">
            ⚠️ Permiso "notes.manage" no concedido. J.A.R.V.I.S. no puede guardar notas dictadas.
          </span>
          <button
            type="button"
            onClick={() => onRequestPermission('notes.manage')}
            className="px-2 py-0.5 rounded bg-amber-500 text-black font-mono font-bold text-[10px]"
          >
            Conceder
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        {notes.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-xs font-mono">
            No hay notas guardadas. Diga "Jarvis, apunta..." para dictar una nota por voz.
          </div>
        ) : (
          notes.map((note) => (
            <div
              key={note.id}
              className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-cyan-500/30 transition-all space-y-2 group"
            >
              <div className="flex items-start justify-between">
                <div>
                  <h4 className="text-sm font-bold text-white">{note.title}</h4>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {new Date(note.createdAt).toLocaleString()}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteNote(note.id)}
                  className="text-slate-600 hover:text-red-400 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                  title="Eliminar nota"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed font-sans">{note.content}</p>

              {note.tags.length > 0 && (
                <div className="flex items-center gap-1.5 pt-1">
                  <Tag className="w-3 h-3 text-cyan-400" />
                  {note.tags.map((t, idx) => (
                    <span
                      key={idx}
                      className="text-[9px] font-mono px-2 py-0.5 rounded bg-black/60 border border-cyan-500/20 text-cyan-300"
                    >
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <form
            onSubmit={handleAdd}
            className="w-full max-w-sm bg-slate-900 border border-cyan-500/50 rounded-2xl p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-cyan-300 uppercase font-mono">
              Registrar Nota Manual
            </h3>
            <input
              type="text"
              required
              placeholder="Título"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 bg-black/60 border border-slate-700 rounded-lg text-white text-xs focus:outline-none focus:border-cyan-400"
            />
            <textarea
              required
              rows={3}
              placeholder="Contenido de la nota..."
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="w-full px-3 py-2 bg-black/60 border border-slate-700 rounded-lg text-white text-xs focus:outline-none focus:border-cyan-400 font-sans"
            />
            <input
              type="text"
              placeholder="Etiquetas (separadas por coma)"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="w-full px-3 py-2 bg-black/60 border border-slate-700 rounded-lg text-white text-xs focus:outline-none focus:border-cyan-400"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs"
              >
                Guardar
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
