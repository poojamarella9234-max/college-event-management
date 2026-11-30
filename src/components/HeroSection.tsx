import {ArrowRight, CalendarDays} from 'lucide-react';
import {useState} from 'react';
import type {CampusEvent} from '../types';

interface HeroSectionProps {
  events: CampusEvent[];
  onExploreEvents: () => void;
  onOpenLookup: () => void;
}

export function HeroSection({events, onExploreEvents, onOpenLookup}: HeroSectionProps) {
  const [imgError, setImgError] = useState(false);

  const totalEvents = events.length;
  const totalCapacity = events.reduce((acc, evt) => acc + evt.capacity, 0);
  const totalRegistered = events.reduce((acc, evt) => acc + (evt.registeredCount ?? 0), 0);
  const seatsOpen = Math.max(0, totalCapacity - totalRegistered);

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between py-2">
          <div className="space-y-5">
            <p className="text-xs font-medium tracking-wider uppercase text-[#5C5C57]">
              Winter Term 2026 · Crestview University
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-display font-bold tracking-tight text-[#141413] leading-[1.12] [text-wrap:balance]">
              Discover campus events and reserve your seat in seconds.
            </h1>
            <p className="text-base sm:text-[17px] text-[#52524E] leading-relaxed max-w-xl">
              Browse technical hackathons, engineering expos, cultural showcases, and career
              symposiums hosted across Crestview University. Register once to receive an instant
              student pass.
            </p>
          </div>

          <div className="pt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onExploreEvents}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172E6E] active:translate-y-px transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
            >
              Browse Upcoming Events
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenLookup}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#141413] bg-white border border-[#D4D4CE] rounded-lg hover:bg-[#F3F3EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
            >
              Check My Registration
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative h-64 sm:h-80 lg:h-full min-h-[290px] rounded-xl overflow-hidden border border-[#E5E5E0] bg-[#ECECE6]">
            {!imgError ? (
              <img
                src="/src/assets/images/campus_hero_auditorium_1796013860900.jpg"
                alt="Students walking outside the Crestview University Academic Symposium auditorium"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-[#EFEFE9] to-[#E2E2DA]">
                <CalendarDays className="w-10 h-10 text-[#1E3A8A] mb-3" />
                <p className="font-display font-semibold text-[#141413]">
                  Crestview Academic Symposium Hall
                </p>
                <p className="text-xs text-[#5C5C57] mt-1">Winter Term Campus Events</p>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-5">
              <p className="text-xs text-white/85 font-medium">
                North Auditorium &amp; Innovation Wing · Open to All Enrolled Students
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 lg:grid-cols-4 border border-[#E5E5E0] rounded-xl bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#E5E5E0]">
        <div className="p-4 sm:p-5">
          <p className="text-xs text-[#5C5C57]">Active Campus Events</p>
          <p className="mt-1 text-2xl font-display font-bold text-[#141413] tabular-nums">
            {totalEvents}
          </p>
        </div>
        <div className="p-4 sm:p-5 border-l border-[#E5E5E0] lg:border-l-0">
          <p className="text-xs text-[#5C5C57]">Registered Students</p>
          <p className="mt-1 text-2xl font-display font-bold text-[#141413] tabular-nums">
            {totalRegistered}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-[#5C5C57]">Seats Available</p>
          <p className="mt-1 text-2xl font-display font-bold text-[#1E3A8A] tabular-nums">
            {seatsOpen}
          </p>
        </div>
        <div className="p-4 sm:p-5 border-l border-[#E5E5E0] lg:border-l-0">
          <p className="text-xs text-[#5C5C57]">Registration Window</p>
          <p className="mt-1 text-base sm:text-lg font-display font-semibold text-[#15803D]">
            Open · Instant Pass
          </p>
        </div>
      </div>
    </section>
  );
}
