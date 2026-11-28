import React, { useState } from 'react';
import { Calendar as CalendarIcon, Clock, MapPin, Plus, ShieldAlert, Check } from 'lucide-react';
import { CalendarEventItem } from '../../types/jarvis';
import { playHoloClick } from '../../services/audioFx';

interface CalendarAppProps {
  events: CalendarEventItem[];
  onAddEvent: (event: Omit<CalendarEventItem, 'id'>) => void;
  hasReadPermission: boolean;
  hasWritePermission: boolean;
  onRequestPermission: (permission: 'calendar.read' | 'calendar.write') => void;
}

export const CalendarApp: React.FC<CalendarAppProps> = ({
  events,
  onAddEvent,
  hasReadPermission,
  hasWritePermission,
  onRequestPermission,
}) => {
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDate, setNewDate] = useState(new Date().toISOString().split('T')[0]);
  const [newTime, setNewTime] = useState('15:00');
  const [newLocation, setNewLocation] = useState('Torre Stark');
  const [newCategory, setNewCategory] = useState<'Misión' | 'Reunión' | 'Personal'>('Reunión');

  const handleSubmitNewEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    if (!hasWritePermission) {
      onRequestPermission('calendar.write');
      return;
    }

    onAddEvent({
      title: newTitle.trim(),
      date: newDate,
      time: newTime,
      location: newLocation,
      priority: 'ALTA',
      category: newCategory,
    });
    setNewTitle('');
    setShowAddModal(false);
  };

  return (
    <div className="h-full flex flex-col bg-slate-950 text-slate-200 font-sans">
      {/* Header */}
      <div className="px-4 py-3 bg-slate-900/80 border-b border-cyan-500/20 flex items-center justify-between">
        <h2 className="text-sm font-bold uppercase tracking-wider text-cyan-300 font-mono flex items-center gap-2">
          <CalendarIcon className="w-4 h-4 text-cyan-400" />
          Agenda & Calendario
        </h2>
        <button
          type="button"
          onClick={() => {
            playHoloClick();
            if (!hasWritePermission) {
              onRequestPermission('calendar.write');
            } else {
              setShowAddModal(true);
            }
          }}
          className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500 text-cyan-300 hover:text-black border border-cyan-500/40 text-xs font-mono font-bold flex items-center gap-1 transition-all"
        >
          <Plus className="w-3.5 h-3.5" />
          Nueva Cita
        </button>
      </div>

      {/* Permission check banners */}
      {!hasReadPermission && (
        <div className="p-3 bg-amber-950/40 border-b border-amber-500/30 flex items-center justify-between text-xs">
          <span className="text-amber-200">
            ⚠️ Permiso "calendar.read" no concedido. J.A.R.V.I.S. no puede leer la agenda.
          </span>
          <button
            type="button"
            onClick={() => onRequestPermission('calendar.read')}
            className="px-2 py-0.5 rounded bg-amber-500 text-black font-mono font-bold text-[10px]"
          >
            Conceder
          </button>
        </div>
      )}

      {/* Events Timeline */}
      <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
        <div className="text-[11px] font-mono text-cyan-400 uppercase tracking-wider mb-2">
          {new Date().toLocaleDateString('es-ES', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })}
        </div>

        {events.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-xs">
            No hay eventos programados en este momento.
          </div>
        ) : (
          events.map((item) => (
            <div
              key={item.id}
              className="p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 hover:border-cyan-500/40 transition-all space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded border uppercase ${
                    item.category === 'Misión'
                      ? 'bg-red-950/60 border-red-500/40 text-red-300'
                      : item.category === 'Reunión'
                      ? 'bg-cyan-950/60 border-cyan-500/40 text-cyan-300'
                      : 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                  }`}
                >
                  {item.category} • {item.priority}
                </span>
                <span className="text-xs font-mono text-cyan-400 font-semibold flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {item.time}
                </span>
              </div>

              <h4 className="text-sm font-bold text-white">{item.title}</h4>

              <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
                <MapPin className="w-3.5 h-3.5 text-slate-500" />
                <span>{item.location}</span>
                <span>•</span>
                <span>{item.date}</span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add Event Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <form
            onSubmit={handleSubmitNewEvent}
            className="w-full max-w-sm bg-slate-900 border border-cyan-500/50 rounded-2xl p-5 space-y-4 shadow-2xl"
          >
            <h3 className="text-sm font-bold text-cyan-300 uppercase font-mono">
              Agendar Nuevo Evento
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Título de la Cita / Misión</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Ej. Revisión Protocolos Mark LXXXV"
                  className="w-full px-3 py-2 bg-black/60 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-cyan-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-slate-400 block mb-1">Hora</label>
                  <input
                    type="time"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    className="w-full px-3 py-2 bg-black/60 border border-slate-700 rounded-lg text-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Categoría</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as any)}
                    className="w-full px-3 py-2 bg-black/60 border border-slate-700 rounded-lg text-white focus:outline-none"
                  >
                    <option value="Reunión">Reunión</option>
                    <option value="Misión">Misión</option>
                    <option value="Personal">Personal</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Lugar</label>
                <input
                  type="text"
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  className="w-full px-3 py-2 bg-black/60 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-3 py-1.5 text-xs text-slate-400 hover:text-white"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-black font-bold text-xs"
              >
                Guardar Cita
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
