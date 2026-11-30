import {Search} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {AdminPortal} from './components/AdminPortal';
import {EventCard} from './components/EventCard';
import {EventDetailModal} from './components/EventDetailModal';
import {HeroSection} from './components/HeroSection';
import {MyPassView} from './components/MyPassView';
import {Navbar, type ActiveView} from './components/Navbar';
import {RegistrationSection} from './components/RegistrationSection';
import type {CampusEvent, EventCategory, StudentRegistration} from './types';

const FILTER_CATEGORIES: Array<'All' | EventCategory> = [
  'All',
  'Tech & Coding',
  'Engineering',
  'Cultural & Arts',
  'Career & Leadership',
];

function viewFromPath(pathname: string): ActiveView {
  if (pathname.startsWith('/admin')) return 'admin';
  if (pathname.startsWith('/pass')) return 'pass';
  if (pathname.startsWith('/register')) return 'register';
  return 'events';
}

function pathForView(view: ActiveView): string {
  switch (view) {
    case 'admin':
      return '/admin';
    case 'pass':
      return '/pass';
    case 'register':
      return '/register';
    default:
      return '/';
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>(() =>
    viewFromPath(window.location.pathname),
  );
  const [events, setEvents] = useState<CampusEvent[]>([]);
  const [loadingEvents, setLoadingEvents] = useState(true);
  const [eventsError, setEventsError] = useState<string | null>(null);

  const [categoryFilter, setCategoryFilter] = useState<'All' | EventCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [detailEvent, setDetailEvent] = useState<CampusEvent | null>(null);
  const [selectedEventId, setSelectedEventId] = useState('');
  const [recentPass, setRecentPass] = useState<StudentRegistration | null>(null);

  const catalogRef = useRef<HTMLElement | null>(null);
  const registerRef = useRef<HTMLDivElement | null>(null);

  const fetchEvents = useCallback(async () => {
    setLoadingEvents(true);
    setEventsError(null);
    try {
      const res = await fetch('/api/events');
      const data = (await res.json()) as {events?: CampusEvent[]; error?: string};
      if (!res.ok || !data.events) {
        setEventsError(data.error || 'Could not load campus events.');
        return;
      }
      setEvents(data.events);
    } catch {
      setEventsError('Unable to reach the server. Please refresh and try again.');
    } finally {
      setLoadingEvents(false);
    }
  }, []);

  useEffect(() => {
    void fetchEvents();
  }, [fetchEvents]);

  useEffect(() => {
    const onPopState = () => {
      setActiveView(viewFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = useCallback((view: ActiveView) => {
    setActiveView(view);
    const targetPath = pathForView(view);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  const handleSelectEventForRegister = useCallback(
    (event: CampusEvent) => {
      setSelectedEventId(event.id);
      if (activeView === 'events') {
        registerRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'});
      } else {
        navigateTo('register');
      }
    },
    [activeView, navigateTo],
  );

  const handleQuickRegister = useCallback(() => {
    if (activeView === 'events') {
      registerRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'});
    } else {
      navigateTo('register');
    }
  }, [activeView, navigateTo]);

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((evt) => {
      if (categoryFilter !== 'All' && evt.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        evt.title.toLowerCase().includes(q) ||
        evt.summary.toLowerCase().includes(q) ||
        evt.venue.toLowerCase().includes(q) ||
        evt.organizer.toLowerCase().includes(q)
      );
    });
  }, [events, categoryFilter, searchQuery]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF8] text-[#141413]">
      <Navbar
        activeView={activeView}
        onNavigate={navigateTo}
        onQuickRegister={handleQuickRegister}
      />

      <main className="flex-1">
        {activeView === 'events' && (
          <>
            <HeroSection
              events={events}
              onExploreEvents={() =>
                catalogRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'})
              }
              onOpenLookup={() => navigateTo('pass')}
            />

            <section
              ref={catalogRef}
              id="events-catalog"
              className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6"
            >
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-4 border-b border-[#E5E5E0]">
                <div>
                  <h2 className="text-2xl font-display font-bold text-[#141413] tracking-tight">
                    Upcoming Campus Events
                  </h2>
                  <p className="mt-1 text-sm text-[#52524E]">
                    Select any event to inspect schedule details or reserve your spot.
                  </p>
                </div>

                <div className="relative w-full md:w-72">
                  <Search className="w-4 h-4 text-[#73736D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search events, venues, clubs..."
                    aria-label="Search campus events"
                    className="w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-[#D4D4CE] rounded-lg text-[#141413] placeholder:text-[#8C8C85] focus:outline-none focus:border-[#1E3A8A]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#EFEFE9] border border-[#E5E5E0] rounded-lg w-fit max-w-full">
                {FILTER_CATEGORIES.map((category) => {
                  const active = categoryFilter === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setCategoryFilter(category)}
                      className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-white text-[#141413] shadow-xs'
                          : 'text-[#52524E] hover:text-[#141413]'
                      }`}
                    >
                      {category === 'All' ? 'All Events' : category}
                    </button>
                  );
                })}
              </div>

              {eventsError ? (
                <div className="p-6 rounded-xl bg-white border border-[#FECACA] text-center space-y-3">
                  <p className="text-sm text-[#991B1B] font-medium">{eventsError}</p>
                  <button
                    type="button"
                    onClick={() => void fetchEvents()}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172E6E] cursor-pointer"
                  >
                    Retry Loading Events
                  </button>
                </div>
              ) : loadingEvents ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-96 rounded-xl bg-white border border-[#E5E5E0] animate-pulse"
                    />
                  ))}
                </div>
              ) : filteredEvents.length === 0 ? (
                <div className="p-10 rounded-xl bg-white border border-[#E5E5E0] text-center space-y-2">
                  <p className="text-sm font-medium text-[#141413]">
                    No events match your current filter.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter('All');
                      setSearchQuery('');
                    }}
                    className="text-xs font-semibold text-[#1E3A8A] hover:underline cursor-pointer"
                  >
                    Show all campus events
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredEvents.map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      onSelectRegister={handleSelectEventForRegister}
                      onViewDetails={setDetailEvent}
                    />
                  ))}
                </div>
              )}
            </section>

            <div ref={registerRef} className="border-t border-[#E5E5E0] bg-[#F4F4EF]/60">
              <RegistrationSection
                events={events}
                selectedEventId={selectedEventId}
                onSelectEventId={setSelectedEventId}
                onRegistrationComplete={(reg, updatedEvents) => {
                  setRecentPass(reg);
                  setEvents(updatedEvents);
                }}
              />
            </div>
          </>
        )}

        {activeView === 'register' && (
          <RegistrationSection
            events={events}
            selectedEventId={selectedEventId}
            onSelectEventId={setSelectedEventId}
            onRegistrationComplete={(reg, updatedEvents) => {
              setRecentPass(reg);
              setEvents(updatedEvents);
            }}
          />
        )}

        {activeView === 'pass' && (
          <MyPassView
            recentPass={recentPass}
            onEventsUpdated={setEvents}
            onGoToEvents={() => navigateTo('events')}
          />
        )}

        {activeView === 'admin' && <AdminPortal events={events} onEventsUpdated={setEvents} />}
      </main>

      <footer className="border-t border-[#E5E5E0] bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#5C5C57]">
          <p>© 2026 Crestview University Office of Student Affairs</p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => navigateTo('events')}
              className="hover:text-[#141413] transition-colors cursor-pointer"
            >
              Events
            </button>
            <button
              type="button"
              onClick={() => navigateTo('register')}
              className="hover:text-[#141413] transition-colors cursor-pointer"
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => navigateTo('pass')}
              className="hover:text-[#141413] transition-colors cursor-pointer"
            >
              My Pass
            </button>
            <button
              type="button"
              onClick={() => navigateTo('admin')}
              className="hover:text-[#141413] transition-colors cursor-pointer"
            >
              Admin Portal
            </button>
          </div>
        </div>
      </footer>

      <EventDetailModal
        event={detailEvent}
        onClose={() => setDetailEvent(null)}
        onRegister={handleSelectEventForRegister}
      />
    </div>
  );
}
