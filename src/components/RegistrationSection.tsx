import {Check, CheckCircle2, Copy} from 'lucide-react';
import {useEffect, useState, type FormEvent} from 'react';
import type {CampusEvent, StudentRegistration} from '../types';

interface RegistrationSectionProps {
  events: CampusEvent[];
  selectedEventId: string;
  onSelectEventId: (eventId: string) => void;
  onRegistrationComplete: (registration: StudentRegistration, updatedEvents: CampusEvent[]) => void;
}

const DEPARTMENTS = [
  'Computer Science',
  'Electrical & Robotics',
  'Mechanical Engineering',
  'Business & Economics',
  'Design & Liberal Arts',
  'Biotechnology',
];

const ACADEMIC_YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate'];

export function RegistrationSection({
  events,
  selectedEventId,
  onSelectEventId,
  onRegistrationComplete,
}: RegistrationSectionProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [studentId, setStudentId] = useState('');
  const [department, setDepartment] = useState(DEPARTMENTS[0]);
  const [year, setYear] = useState(ACADEMIC_YEARS[1]);
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedPass, setConfirmedPass] = useState<StudentRegistration | null>(null);
  const [copied, setCopied] = useState(false);

  const selectedEvent = events.find((e) => e.id === selectedEventId) ?? events[0] ?? null;

  useEffect(() => {
    if (!selectedEventId && events.length > 0) {
      const firstAvailable = events.find((e) => (e.seatsRemaining ?? e.capacity) > 0) ?? events[0];
      if (firstAvailable) {
        onSelectEventId(firstAvailable.id);
      }
    }
  }, [events, selectedEventId, onSelectEventId]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const targetEventId = selectedEventId || selectedEvent?.id || '';
    if (!targetEventId) {
      setError('Please select an event to register.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/registrations', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          eventId: targetEventId,
          fullName: fullName.trim(),
          email: email.trim(),
          studentId: studentId.trim(),
          department,
          year,
          phone: phone.trim(),
          notes: notes.trim(),
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        registration?: StudentRegistration;
        events?: CampusEvent[];
      };

      if (!res.ok || !data.registration) {
        setError(data.error || 'Could not complete registration. Please check your details.');
        return;
      }

      setConfirmedPass(data.registration);
      onRegistrationComplete(data.registration, data.events ?? events);
      setFullName('');
      setEmail('');
      setStudentId('');
      setPhone('');
      setNotes('');
    } catch {
      setError('Network error while submitting registration. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!confirmedPass) return;
    try {
      await navigator.clipboard.writeText(confirmedPass.confirmationCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable in restricted contexts.
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-5">
          <div>
            <p className="text-xs font-medium text-[#1E3A8A]">Student Registration</p>
            <h2 className="mt-1 text-2xl sm:text-3xl font-display font-bold text-[#141413] tracking-tight [text-wrap:balance]">
              Reserve your event seat
            </h2>
            <p className="mt-2 text-sm text-[#52524E] leading-relaxed">
              Enter your university details below. Seat availability updates immediately and you
              will receive a confirmation code for venue check-in.
            </p>
          </div>

          {selectedEvent && (
            <div className="p-5 rounded-xl bg-white border border-[#E5E5E0] space-y-3">
              <p className="text-xs font-medium text-[#5C5C57]">Selected Event Summary</p>
              <h3 className="text-base font-display font-bold text-[#141413]">
                {selectedEvent.title}
              </h3>
              <dl className="grid grid-cols-1 gap-2 pt-2 border-t border-[#EEEEEA] text-xs">
                <div className="flex justify-between gap-4">
                  <dt className="text-[#5C5C57]">Date</dt>
                  <dd className="font-medium text-[#141413] tabular-nums text-right">
                    {selectedEvent.date}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#5C5C57]">Time</dt>
                  <dd className="font-medium text-[#141413] tabular-nums text-right">
                    {selectedEvent.time}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#5C5C57]">Venue</dt>
                  <dd className="font-medium text-[#141413] text-right">{selectedEvent.venue}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-[#5C5C57]">Seats Remaining</dt>
                  <dd
                    className={`font-semibold tabular-nums text-right ${
                      (selectedEvent.seatsRemaining ?? selectedEvent.capacity) <= 0
                        ? 'text-[#B91C1C]'
                        : 'text-[#15803D]'
                    }`}
                  >
                    {selectedEvent.seatsRemaining ?? selectedEvent.capacity} /{' '}
                    {selectedEvent.capacity}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </div>

        <div className="lg:col-span-7">
          {confirmedPass ? (
            <div className="p-6 sm:p-8 rounded-xl bg-white border border-[#E5E5E0] space-y-6">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="w-6 h-6 text-[#15803D] shrink-0 mt-0.5" />
                <div>
                  <p className="text-xs font-semibold text-[#15803D]">Registration Confirmed</p>
                  <h3 className="mt-0.5 text-xl font-display font-bold text-[#141413]">
                    Your seat is reserved
                  </h3>
                  <p className="mt-1 text-sm text-[#52524E]">
                    Save your confirmation code below to view or manage your pass at any time.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-[#FAFAF8] border border-[#E5E5E0] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-[#5C5C57]">Confirmation Code</p>
                  <p className="mt-0.5 text-xl font-mono font-semibold text-[#141413] tabular-nums">
                    {confirmedPass.confirmationCode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#141413] bg-white border border-[#D4D4CE] rounded-lg hover:bg-[#F3F3EF] transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#15803D]" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy Code
                    </>
                  )}
                </button>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm pt-2 border-t border-[#EEEEEA]">
                <div>
                  <dt className="text-xs text-[#5C5C57]">Student Name</dt>
                  <dd className="font-medium text-[#141413] mt-0.5">{confirmedPass.fullName}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5C5C57]">Student ID</dt>
                  <dd className="font-mono font-medium text-[#141413] mt-0.5 tabular-nums">
                    {confirmedPass.studentId}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5C5C57]">Event</dt>
                  <dd className="font-medium text-[#141413] mt-0.5">{confirmedPass.eventTitle}</dd>
                </div>
                <div>
                  <dt className="text-xs text-[#5C5C57]">Date &amp; Venue</dt>
                  <dd className="font-medium text-[#141413] mt-0.5">
                    {confirmedPass.eventDate} · {confirmedPass.eventVenue}
                  </dd>
                </div>
              </dl>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setConfirmedPass(null)}
                  className="px-4 py-2.5 text-sm font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172E6E] transition-colors cursor-pointer"
                >
                  Register for Another Event
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="p-6 sm:p-8 rounded-xl bg-white border border-[#E5E5E0] space-y-5"
            >
              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
                >
                  {error}
                </div>
              )}

              <div>
                <label htmlFor="reg-event" className="block text-sm font-medium text-[#141413] mb-1.5">
                  Select Campus Event
                </label>
                <select
                  id="reg-event"
                  value={selectedEvent?.id ?? ''}
                  onChange={(e) => onSelectEventId(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4D4CE] rounded-lg text-[#141413] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
                >
                  {events.map((evt) => {
                    const left = evt.seatsRemaining ?? evt.capacity;
                    return (
                      <option key={evt.id} value={evt.id} disabled={left <= 0}>
                        {evt.title} — {evt.date} ({left <= 0 ? 'Full' : `${left} seats left`})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="reg-fullname"
                    className="block text-sm font-medium text-[#141413] mb-1.5"
                  >
                    Full Name
                  </label>
                  <input
                    id="reg-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Jordan Alvarez"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4D4CE] rounded-lg text-[#141413] placeholder:text-[#8C8C85] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="reg-studentid"
                    className="block text-sm font-medium text-[#141413] mb-1.5"
                  >
                    Student ID / Roll No.
                  </label>
                  <input
                    id="reg-studentid"
                    type="text"
                    required
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="e.g. CS2025-042"
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-[#D4D4CE] rounded-lg text-[#141413] placeholder:font-sans placeholder:text-[#8C8C85] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-email" className="block text-sm font-medium text-[#141413] mb-1.5">
                    College Email
                  </label>
                  <input
                    id="reg-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@crestview.edu"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4D4CE] rounded-lg text-[#141413] placeholder:text-[#8C8C85] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
                  />
                </div>

                <div>
                  <label htmlFor="reg-phone" className="block text-sm font-medium text-[#141413] mb-1.5">
                    Phone Number
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. +1 (555) 234-5678"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4D4CE] rounded-lg text-[#141413] placeholder:text-[#8C8C85] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-dept" className="block text-sm font-medium text-[#141413] mb-1.5">
                    Department
                  </label>
                  <select
                    id="reg-dept"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4D4CE] rounded-lg text-[#141413] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
                  >
                    {DEPARTMENTS.map((dept) => (
                      <option key={dept} value={dept}>
                        {dept}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="reg-year" className="block text-sm font-medium text-[#141413] mb-1.5">
                    Academic Year
                  </label>
                  <select
                    id="reg-year"
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4D4CE] rounded-lg text-[#141413] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
                  >
                    {ACADEMIC_YEARS.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="reg-notes" className="block text-sm font-medium text-[#141413] mb-1.5">
                  Team Name or Special Requirements <span className="text-[#73736D] font-normal">(Optional)</span>
                </label>
                <textarea
                  id="reg-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional teammate names, dietary notes, or accessibility needs"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4D4CE] rounded-lg text-[#141413] placeholder:text-[#8C8C85] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
                />
              </div>

              <div className="pt-2 flex items-center justify-between gap-4">
                <p className="text-xs text-[#5C5C57]">
                  Instant pass confirmation upon submission.
                </p>
                <button
                  type="submit"
                  disabled={submitting || !selectedEvent || (selectedEvent.seatsRemaining ?? selectedEvent.capacity) <= 0}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172E6E] disabled:bg-[#9CA3AF] disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {submitting ? 'Submitting...' : 'Confirm Registration'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
