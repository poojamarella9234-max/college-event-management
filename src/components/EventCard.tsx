import {Calendar, Cpu, MapPin, Users} from 'lucide-react';
import {useState} from 'react';
import type {CampusEvent} from '../types';

interface EventCardProps {
  event: CampusEvent;
  onSelectRegister: (event: CampusEvent) => void;
  onViewDetails: (event: CampusEvent) => void;
}

export function EventCard({event, onSelectRegister, onViewDetails}: EventCardProps) {
  const [imgError, setImgError] = useState(false);

  const seatsRemaining = event.seatsRemaining ?? event.capacity;
  const isFull = seatsRemaining <= 0;
  const isLowSeats = seatsRemaining > 0 && seatsRemaining <= 15;

  return (
    <article className="flex flex-col bg-white border border-[#E5E5E0] rounded-xl overflow-hidden hover:border-[#C8C8C0] transition-colors">
      <div className="relative aspect-[4/3] bg-[#F1F1EC] border-b border-[#E5E5E0] overflow-hidden">
        {event.imageUrl && !imgError ? (
          <img
            src={event.imageUrl}
            alt={event.title}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col justify-between p-6 bg-gradient-to-br from-[#F4F4EF] via-[#ECECE6] to-[#E4E6ED]">
            <div className="flex items-center justify-between text-xs text-[#5C5C57]">
              <span>{event.category}</span>
              <span className="font-mono tabular-nums">{event.date}</span>
            </div>
            <div className="my-auto py-4">
              <div className="w-10 h-10 rounded-lg border border-[#D4D4CE] bg-white flex items-center justify-center mb-3">
                {event.category === 'Tech & Coding' ? (
                  <Cpu className="w-5 h-5 text-[#1E3A8A]" />
                ) : (
                  <Calendar className="w-5 h-5 text-[#1E3A8A]" />
                )}
              </div>
              <p className="text-lg font-display font-semibold text-[#141413] leading-snug line-clamp-2">
                {event.title}
              </p>
            </div>
            <p className="text-xs text-[#5C5C57] truncate">{event.organizer}</p>
          </div>
        )}
      </div>

      <div className="flex-1 p-5 flex flex-col justify-between gap-4">
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs text-[#5C5C57] flex-wrap">
            <span className="font-medium text-[#1E3A8A]">{event.category}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{event.date}</span>
          </div>

          <h3 className="text-lg font-display font-bold text-[#141413] leading-snug">
            {event.title}
          </h3>

          <p className="text-sm text-[#52524E] leading-relaxed line-clamp-2">{event.summary}</p>
        </div>

        <div className="pt-3 border-t border-[#EEEEEA] space-y-3">
          <div className="flex flex-col gap-1.5 text-xs text-[#5C5C57]">
            <div className="flex items-center gap-2">
              <MapPin className="w-3.5 h-3.5 shrink-0 text-[#73736D]" />
              <span className="truncate">{event.venue}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <Users className="w-3.5 h-3.5 shrink-0 text-[#73736D]" />
                <span
                  className={`tabular-nums font-medium ${
                    isFull
                      ? 'text-[#B91C1C]'
                      : isLowSeats
                        ? 'text-[#B45309]'
                        : 'text-[#15803D]'
                  }`}
                >
                  {isFull
                    ? 'Full capacity'
                    : `${seatsRemaining} of ${event.capacity} seats left`}
                </span>
              </span>
              <span className="tabular-nums text-[#73736D]">{event.time.split('–')[0].trim()}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onSelectRegister(event)}
              disabled={isFull}
              className={`flex-1 px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
                isFull
                  ? 'bg-[#ECECE6] text-[#73736D] cursor-not-allowed'
                  : 'bg-[#1E3A8A] text-white hover:bg-[#172E6E]'
              }`}
            >
              {isFull ? 'Event Full' : 'Register'}
            </button>
            <button
              type="button"
              onClick={() => onViewDetails(event)}
              className="px-4 py-2 text-sm font-medium text-[#141413] bg-[#FAFAF8] border border-[#D4D4CE] rounded-lg hover:bg-[#EFEFE9] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
            >
              Details
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
