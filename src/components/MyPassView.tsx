import {Search, Ticket, Trash2} from 'lucide-react';
import {useState, type FormEvent} from 'react';
import type {CampusEvent, StudentRegistration} from '../types';

interface MyPassViewProps {
  recentPass: StudentRegistration | null;
  onEventsUpdated: (events: CampusEvent[]) => void;
  onGoToEvents: () => void;
}

export function MyPassView({recentPass, onEventsUpdated, onGoToEvents}: MyPassViewProps) {
  const [lookupMode, setLookupMode] = useState<'code' | 'student'>('code');
  const [code, setCode] = useState(recentPass?.confirmationCode ?? '');
  const [studentId, setStudentId] = useState(recentPass?.studentId ?? '');
  const [email, setEmail] = useState(recentPass?.email ?? '');

  const [results, setResults] = useState<StudentRegistration[]>(recentPass ? [recentPass] : []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cancelTargetId, setCancelTargetId] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelNotice, setCancelNotice] = useState<string | null>(null);

  const handleLookup = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setCancelNotice(null);
    setLoading(true);

    try {
      const params = new URLSearchParams();
      if (lookupMode === 'code') {
        params.set('code', code.trim());
      } else {
        params.set('studentId', studentId.trim());
        params.set('email', email.trim());
      }

      const res = await fetch(`/api/registrations/lookup?${params.toString()}`);
      const data = (await res.json()) as {
        error?: string;
        registrations?: StudentRegistration[];
      };

      if (!res.ok || !data.registrations) {
        setResults([]);
        setError(data.error || 'No matching registration found.');
        return;
      }

      setResults(data.registrations);
    } catch {
      setError('Could not check your registration right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRegistration = async (reg: StudentRegistration) => {
    setCancelling(true);
    setError(null);
    try {
      const res = await fetch('/api/registrations/cancel', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          confirmationCode: reg.confirmationCode,
          email: reg.email,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        cancelled?: boolean;
        events?: CampusEvent[];
      };

      if (!res.ok) {
        setError(data.error || 'Unable to cancel registration.');
        return;
      }

      setResults((prev) => prev.filter((item) => item.id !== reg.id));
      setCancelTargetId(null);
      setCancelNotice(`Registration ${reg.confirmationCode} for ${reg.eventTitle} has been cancelled.`);
      if (data.events) {
        onEventsUpdated(data.events);
      }
    } catch {
      setError('Network error while cancelling registration.');
    } finally {
      setCancelling(false);
    }
  };

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div>
        <p className="text-xs font-medium text-[#1E3A8A]">Student Pass Lookup</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-display font-bold text-[#141413] tracking-tight">
          View or manage your event pass
        </h1>
        <p className="mt-2 text-sm text-[#52524E]">
          Retrieve your confirmed campus event pass using your confirmation code, or enter your
          Student ID and registered college email.
        </p>
      </div>

      <div className="p-6 rounded-xl bg-white border border-[#E5E5E0] space-y-5">
        <div className="inline-flex p-1 rounded-lg bg-[#F3F3EF] border border-[#E5E5E0]">
          <button
            type="button"
            onClick={() => {
              setLookupMode('code');
              setError(null);
            }}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              lookupMode === 'code'
                ? 'bg-white text-[#141413] shadow-xs'
                : 'text-[#52524E] hover:text-[#141413]'
            }`}
          >
            By Confirmation Code
          </button>
          <button
            type="button"
            onClick={() => {
              setLookupMode('student');
              setError(null);
            }}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
              lookupMode === 'student'
                ? 'bg-white text-[#141413] shadow-xs'
                : 'text-[#52524E] hover:text-[#141413]'
            }`}
          >
            By Student ID &amp; Email
          </button>
        </div>

        <form onSubmit={handleLookup} className="space-y-4">
          {lookupMode === 'code' ? (
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1">
                <label htmlFor="lookup-code" className="sr-only">
                  Confirmation Code
                </label>
                <input
                  id="lookup-code"
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Enter confirmation code (e.g. CRV-2026-1042)"
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-[#D4D4CE] rounded-lg text-[#141413] placeholder:font-sans placeholder:text-[#8C8C85] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172E6E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Search className="w-4 h-4" />
                {loading ? 'Searching...' : 'Find Pass'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
              <div className="sm:col-span-4">
                <label htmlFor="lookup-sid" className="sr-only">
                  Student ID
                </label>
                <input
                  id="lookup-sid"
                  type="text"
                  required
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="Student ID (e.g. CS2024-018)"
                  className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-[#D4D4CE] rounded-lg text-[#141413] placeholder:font-sans placeholder:text-[#8C8C85] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
                />
              </div>
              <div className="sm:col-span-5">
                <label htmlFor="lookup-email" className="sr-only">
                  Registered Email
                </label>
                <input
                  id="lookup-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Registered email"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4D4CE] rounded-lg text-[#141413] placeholder:text-[#8C8C85] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
                />
              </div>
              <div className="sm:col-span-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172E6E] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                  {loading ? 'Searching...' : 'Find Pass'}
                </button>
              </div>
            </div>
          )}
        </form>

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
          >
            {error}
          </div>
        )}

        {cancelNotice && (
          <div className="p-3.5 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] text-sm text-[#166534]">
            {cancelNotice}
          </div>
        )}
      </div>

      {results.length > 0 ? (
        <div className="space-y-4">
          {results.map((reg) => (
            <div
              key={reg.id}
              className="p-6 rounded-xl bg-white border border-[#E5E5E0] space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#EEEEEA]">
                <div>
                  <p className="text-xs font-mono font-medium text-[#1E3A8A] tabular-nums">
                    {reg.confirmationCode} · {reg.status}
                  </p>
                  <h2 className="mt-1 text-lg font-display font-bold text-[#141413]">
                    {reg.eventTitle}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#5C5C57]">
                    {reg.eventDate} · {reg.eventVenue}
                  </p>
                </div>

                {cancelTargetId === reg.id ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={cancelling}
                      onClick={() => handleCancelRegistration(reg)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-[#B91C1C] rounded-lg hover:bg-[#991B1B] transition-colors cursor-pointer"
                    >
                      {cancelling ? 'Cancelling...' : 'Confirm Cancel'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setCancelTargetId(null)}
                      className="px-3 py-1.5 text-xs font-medium text-[#40403C] bg-[#FAFAF8] border border-[#D4D4CE] rounded-lg hover:bg-[#EFEFE9] transition-colors cursor-pointer"
                    >
                      Keep Seat
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setCancelTargetId(reg.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#B91C1C] bg-[#FEF2F2] border border-[#FECACA] rounded-lg hover:bg-[#FEE2E2] transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Cancel Registration
                  </button>
                )}
              </div>

              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                <div>
                  <dt className="text-xs text-[#5C5C57]">Student</dt>
                  <dd className="font-medium text-[#141413] mt-0.5">{reg.fullName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5C5C57]">Student ID</dt>
                  <dd className="font-mono font-medium text-[#141413] mt-0.5 tabular-nums">
                    {reg.studentId}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5C5C57]">Department</dt>
                  <dd className="font-medium text-[#141413] mt-0.5">{reg.department}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5C5C57]">Year</dt>
                  <dd className="font-medium text-[#141413] mt-0.5">{reg.year}</dd>
                </div>
              </dl>
            </div>
          ))}
        </div>
      ) : (
        <div className="p-8 rounded-xl bg-white border border-[#E5E5E0] text-center space-y-3">
          <Ticket className="w-8 h-8 text-[#73736D] mx-auto" />
          <p className="text-sm font-medium text-[#141413]">No pass loaded yet</p>
          <p className="text-xs text-[#5C5C57] max-w-md mx-auto">
            Enter your confirmation code above (for example, <span className="font-mono">CRV-2026-1042</span>) or browse upcoming events to register.
          </p>
          <button
            type="button"
            onClick={onGoToEvents}
            className="inline-flex items-center px-4 py-2 text-xs font-semibold text-[#1E3A8A] bg-[#1E3A8A]/8 rounded-lg hover:bg-[#1E3A8A]/15 transition-colors cursor-pointer"
          >
            Browse Campus Events
          </button>
        </div>
      )}
    </section>
  );
}
