import {Calendar, Clock, MapPin, UserCheck, X} from 'lucide-react';
import {useEffect} from 'react';
import type {CampusEvent} from '../types';

interface EventDetailModalProps {
  event: CampusEvent | null;
  onClose: () => void;
  onRegister: (event: CampusEvent) => void;
}

export function EventDetailModal({event, onClose, onRegister}: EventDetailModalProps) {
  useEffect(() => {
    if (!event) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [event, onClose]);

  if (!event) return null;

  const seatsRemaining = event.seatsRemaining ?? event.capacity;
  const isFull = seatsRemaining <= 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-detail-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white border border-[#E5E5E0] rounded-xl overflow-hidden max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#E5E5E0]">
          <div>
            <p className="text-xs font-medium text-[#1E3A8A]">
              {event.category} · Hosted by {event.organizer}
            </p>
            <h2
              id="event-detail-title"
              className="mt-1 text-xl font-display font-bold text-[#141413] leading-snug"
            >
              {event.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close event details"
            className="w-9 h-9 rounded-lg border border-[#E5E5E0] flex items-center justify-center text-[#52524E] hover:bg-[#FAFAF8] hover:text-[#141413] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-lg bg-[#FAFAF8] border border-[#E5E5E0] text-sm">
            <div className="flex items-start gap-2.5">
              <Calendar className="w-4 h-4 text-[#1E3A8A] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-[#5C5C57]">Date</p>
                <p className="font-medium text-[#141413] tabular-nums">{event.date}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Clock className="w-4 h-4 text-[#1E3A8A] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-[#5C5C57]">Time</p>
                <p className="font-medium text-[#141413] tabular-nums">{event.time}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-[#1E3A8A] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-[#5C5C57]">Venue</p>
                <p className="font-medium text-[#141413]">{event.venue}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <UserCheck className="w-4 h-4 text-[#1E3A8A] mt-0.5 shrink-0" />
              <div>
                <p className="text-xs text-[#5C5C57]">Availability</p>
                <p
                  className={`font-medium tabular-nums ${
                    isFull ? 'text-[#B91C1C]' : 'text-[#15803D]'
                  }`}
                >
                  {isFull
                    ? 'Full capacity'
                    : `${seatsRemaining} seats left (out of ${event.capacity})`}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-display font-semibold text-[#141413]">About This Event</h3>
            <p className="text-sm text-[#40403C] leading-relaxed">{event.description}</p>
          </div>

          {event.highlights.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-sm font-display font-semibold text-[#141413]">
                Key Highlights &amp; Attendance Notes
              </h3>
              <ul className="space-y-2 text-sm text-[#40403C]">
                {event.highlights.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <span className="font-mono text-xs text-[#1E3A8A] mt-0.5 tabular-nums">
                      0{idx + 1}.
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-[#E5E5E0] bg-[#FAFAF8] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-[#40403C] bg-white border border-[#D4D4CE] rounded-lg hover:bg-[#F3F3EF] transition-colors cursor-pointer"
          >
            Close
          </button>
          <button
            type="button"
            disabled={isFull}
            onClick={() => {
              onClose();
              onRegister(event);
            }}
            className={`px-5 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer ${
              isFull
                ? 'bg-[#ECECE6] text-[#73736D] cursor-not-allowed'
                : 'bg-[#1E3A8A] text-white hover:bg-[#172E6E]'
            }`}
          >
            {isFull ? 'Event Full' : 'Register for This Event'}
          </button>
        </div>
      </div>
    </div>
  );
}
