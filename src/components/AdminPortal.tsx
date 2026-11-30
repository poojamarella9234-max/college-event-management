import {Download, KeyRound, LogOut, Plus, Search, Trash2, UserCheck} from 'lucide-react';
import {useCallback, useEffect, useMemo, useState, type FormEvent} from 'react';
import type {AdminStatusResponse, CampusEvent, EventCategory, StudentRegistration} from '../types';

interface AdminPortalProps {
  events: CampusEvent[];
  onEventsUpdated: (events: CampusEvent[]) => void;
}

const CATEGORIES: EventCategory[] = [
  'Tech & Coding',
  'Engineering',
  'Cultural & Arts',
  'Career & Leadership',
];

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

export function AdminPortal({events, onEventsUpdated}: AdminPortalProps) {
  const [status, setStatus] = useState<AdminStatusResponse | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);

  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [activeTab, setActiveTab] = useState<'registrations' | 'events'>('registrations');
  const [registrations, setRegistrations] = useState<StudentRegistration[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [eventFilter, setEventFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'Confirmed' | 'Checked In'>('ALL');
  const [confirmDeleteRegId, setConfirmDeleteRegId] = useState<string | null>(null);
  const [confirmDeleteEventId, setConfirmDeleteEventId] = useState<string | null>(null);

  // Add event form state
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<EventCategory>('Tech & Coding');
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');
  const [newVenue, setNewVenue] = useState('');
  const [newOrganizer, setNewOrganizer] = useState('');
  const [newCapacity, setNewCapacity] = useState('80');
  const [newSummary, setNewSummary] = useState('');
  const [creatingEvent, setCreatingEvent] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/api/admin/status');
        if (res.ok) {
          const data = (await res.json()) as AdminStatusResponse;
          if (active) setStatus(data);
        }
      } catch {
        // Handled cleanly below
      } finally {
        if (active) setStatusLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const loadAdminRegistrations = useCallback(
    async (authToken: string) => {
      setDataLoading(true);
      setActionError(null);
      try {
        const res = await fetch('/api/admin/registrations', {
          headers: {Authorization: `Bearer ${authToken}`},
        });
        if (res.status === 401) {
          setToken(null);
          setAuthError('Session expired. Please sign in again.');
          return;
        }
        const data = (await res.json()) as {
          error?: string;
          registrations?: StudentRegistration[];
          events?: CampusEvent[];
        };
        if (!res.ok) {
          setActionError(data.error || 'Failed to load student registrations.');
          return;
        }
        setRegistrations(data.registrations ?? []);
        if (data.events) {
          onEventsUpdated(data.events);
        }
      } catch {
        setActionError('Network error while loading registrations.');
      } finally {
        setDataLoading(false);
      }
    },
    [onEventsUpdated],
  );

  useEffect(() => {
    if (token) {
      void loadAdminRegistrations(token);
    }
  }, [token, loadAdminRegistrations]);

  const handleClaimAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (passcodeInput.trim().length < 6) {
      setAuthError('Passcode must be at least 6 characters.');
      return;
    }
    if (passcodeInput.trim() !== confirmPasscodeInput.trim()) {
      setAuthError('Passcodes do not match.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/claim', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({passcode: passcodeInput.trim()}),
      });
      const data = (await res.json()) as {error?: string; token?: string};
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Unable to set administrator passcode.');
        return;
      }
      setStatus({configured: true, mode: 'claimed'});
      setToken(data.token);
      setPasscodeInput('');
      setConfirmPasscodeInput('');
    } catch {
      setAuthError('Network error while configuring admin passcode.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({passcode: passcodeInput.trim()}),
      });
      const data = (await res.json()) as {error?: string; token?: string};
      if (!res.ok || !data.token) {
        setAuthError(data.error || 'Incorrect administrator passcode.');
        return;
      }
      setToken(data.token);
      setPasscodeInput('');
    } catch {
      setAuthError('Network error while signing in.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleToggleCheckIn = async (reg: StudentRegistration) => {
    if (!token) return;
    const nextStatus = reg.status === 'Checked In' ? 'Confirmed' : 'Checked In';
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/registrations/${encodeURIComponent(reg.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({status: nextStatus}),
      });
      const data = (await res.json()) as {error?: string; registration?: StudentRegistration};
      if (!res.ok || !data.registration) {
        setActionError(data.error || 'Could not update registration status.');
        return;
      }
      setRegistrations((prev) =>
        prev.map((item) => (item.id === reg.id ? data.registration! : item)),
      );
    } catch {
      setActionError('Network error while updating check-in status.');
    }
  };

  const handleDeleteRegistration = async (id: string) => {
    if (!token) return;
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/registrations/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: {Authorization: `Bearer ${token}`},
      });
      const data = (await res.json()) as {error?: string; events?: CampusEvent[]};
      if (!res.ok) {
        setActionError(data.error || 'Could not remove registration.');
        return;
      }
      setRegistrations((prev) => prev.filter((item) => item.id !== id));
      setConfirmDeleteRegId(null);
      if (data.events) {
        onEventsUpdated(data.events);
      }
    } catch {
      setActionError('Network error while deleting registration.');
    }
  };

  const handleCreateEvent = async (e: FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setActionError(null);
    setCreatingEvent(true);
    try {
      const res = await fetch('/api/admin/events', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: newTitle.trim(),
          category: newCategory,
          date: newDate.trim(),
          time: newTime.trim(),
          venue: newVenue.trim(),
          organizer: newOrganizer.trim(),
          capacity: Number(newCapacity),
          summary: newSummary.trim(),
        }),
      });
      const data = (await res.json()) as {error?: string; events?: CampusEvent[]};
      if (!res.ok || !data.events) {
        setActionError(data.error || 'Unable to create event.');
        return;
      }
      onEventsUpdated(data.events);
      setNewTitle('');
      setNewDate('');
      setNewTime('');
      setNewVenue('');
      setNewOrganizer('');
      setNewCapacity('80');
      setNewSummary('');
    } catch {
      setActionError('Network error while creating event.');
    } finally {
      setCreatingEvent(false);
    }
  };

  const handleDeleteEvent = async (eventId: string) => {
    if (!token) return;
    setActionError(null);
    try {
      const res = await fetch(`/api/admin/events/${encodeURIComponent(eventId)}`, {
        method: 'DELETE',
        headers: {Authorization: `Bearer ${token}`},
      });
      const data = (await res.json()) as {
        error?: string;
        events?: CampusEvent[];
        registrations?: StudentRegistration[];
      };
      if (!res.ok) {
        setActionError(data.error || 'Unable to delete event.');
        return;
      }
      if (data.events) onEventsUpdated(data.events);
      if (data.registrations) setRegistrations(data.registrations);
      setConfirmDeleteEventId(null);
    } catch {
      setActionError('Network error while deleting event.');
    }
  };

  const filteredRegistrations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return registrations.filter((reg) => {
      if (eventFilter !== 'ALL' && reg.eventId !== eventFilter) return false;
      if (statusFilter !== 'ALL' && reg.status !== statusFilter) return false;
      if (!q) return true;
      return (
        reg.fullName.toLowerCase().includes(q) ||
        reg.studentId.toLowerCase().includes(q) ||
        reg.email.toLowerCase().includes(q) ||
        reg.confirmationCode.toLowerCase().includes(q) ||
        reg.department.toLowerCase().includes(q)
      );
    });
  }, [registrations, eventFilter, statusFilter, searchQuery]);

  const handleExportCsv = () => {
    const headers = [
      'Confirmation Code',
      'Student Name',
      'Student ID',
      'Email',
      'Phone',
      'Department',
      'Year',
      'Event',
      'Status',
      'Notes',
      'Registered At',
    ];
    const rows = filteredRegistrations.map((r) => [
      r.confirmationCode,
      r.fullName,
      r.studentId,
      r.email,
      r.phone,
      r.department,
      r.year,
      r.eventTitle,
      r.status,
      r.notes,
      r.createdAt,
    ]);

    const csv = [headers, ...rows]
      .map((row) => row.map((cell) => escapeCsvCell(String(cell ?? ''))).join(','))
      .join('\n');

    const blob = new Blob([csv], {type: 'text/csv;charset=utf-8;'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `crestview-registrations-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (statusLoading) {
    return (
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="max-w-md mx-auto p-6 rounded-xl bg-white border border-[#E5E5E0] animate-pulse space-y-4">
          <div className="h-5 w-40 bg-[#ECECE6] rounded" />
          <div className="h-10 w-full bg-[#ECECE6] rounded" />
          <div className="h-10 w-32 bg-[#ECECE6] rounded" />
        </div>
      </section>
    );
  }

  if (!token) {
    const isUnclaimed = status?.mode === 'unclaimed';

    return (
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="max-w-md mx-auto p-6 sm:p-8 rounded-xl bg-white border border-[#E5E5E0] space-y-6">
          <div className="space-y-2">
            <div className="w-10 h-10 rounded-lg bg-[#1E3A8A]/10 flex items-center justify-center">
              <KeyRound className="w-5 h-5 text-[#1E3A8A]" />
            </div>
            <h1 className="text-xl font-display font-bold text-[#141413]">
              {isUnclaimed ? 'Set Up Admin Access' : 'Administrator Sign In'}
            </h1>
            <p className="text-sm text-[#52524E] leading-relaxed">
              {isUnclaimed
                ? 'Create an administrator passcode for this campus portal to view and manage student registrations.'
                : 'Enter the administrator passcode to view student registrations, manage check-ins, and publish events.'}
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
            >
              {authError}
            </div>
          )}

          {isUnclaimed ? (
            <form onSubmit={handleClaimAdmin} className="space-y-4">
              <div>
                <label htmlFor="admin-claim-pass" className="block text-sm font-medium text-[#141413] mb-1.5">
                  Create Admin Passcode
                </label>
                <input
                  id="admin-claim-pass"
                  type="password"
                  required
                  minLength={6}
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4D4CE] rounded-lg text-[#141413] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
                />
              </div>
              <div>
                <label htmlFor="admin-claim-confirm" className="block text-sm font-medium text-[#141413] mb-1.5">
                  Confirm Passcode
                </label>
                <input
                  id="admin-claim-confirm"
                  type="password"
                  required
                  minLength={6}
                  value={confirmPasscodeInput}
                  onChange={(e) => setConfirmPasscodeInput(e.target.value)}
                  placeholder="Re-enter passcode"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4D4CE] rounded-lg text-[#141413] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
                />
              </div>
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172E6E] transition-colors cursor-pointer"
              >
                {authSubmitting ? 'Saving...' : 'Claim Admin Access'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="admin-login-pass" className="block text-sm font-medium text-[#141413] mb-1.5">
                  Administrator Passcode
                </label>
                <input
                  id="admin-login-pass"
                  type="password"
                  required
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Enter admin passcode"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D4D4CE] rounded-lg text-[#141413] focus:outline-none focus:border-[#1E3A8A] focus:ring-2 focus:ring-[#1E3A8A]/15"
                />
              </div>
              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172E6E] transition-colors cursor-pointer"
              >
                {authSubmitting ? 'Verifying...' : 'Sign In to Admin Portal'}
              </button>
            </form>
          )}
        </div>
      </section>
    );
  }

  const totalCheckedIn = registrations.filter((r) => r.status === 'Checked In').length;
  const totalSeatsLeft = events.reduce((acc, e) => acc + (e.seatsRemaining ?? e.capacity), 0);

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#1E3A8A]">Crestview Administration</p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-display font-bold text-[#141413] tracking-tight">
            Student Registrations &amp; Events
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredRegistrations.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#141413] bg-white border border-[#D4D4CE] rounded-lg hover:bg-[#F3F3EF] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => setToken(null)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-[#52524E] bg-[#FAFAF8] border border-[#D4D4CE] rounded-lg hover:text-[#141413] hover:bg-[#EFEFE9] transition-colors whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E5E5E0] rounded-xl bg-white divide-y lg:divide-y-0 lg:divide-x divide-[#E5E5E0]">
        <div className="p-4 sm:p-5">
          <p className="text-xs text-[#5C5C57]">Total Registrations</p>
          <p className="mt-1 text-2xl font-display font-bold text-[#141413] tabular-nums">
            {registrations.length}
          </p>
        </div>
        <div className="p-4 sm:p-5 border-l border-[#E5E5E0] lg:border-l-0">
          <p className="text-xs text-[#5C5C57]">Checked In</p>
          <p className="mt-1 text-2xl font-display font-bold text-[#15803D] tabular-nums">
            {totalCheckedIn}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs text-[#5C5C57]">Published Events</p>
          <p className="mt-1 text-2xl font-display font-bold text-[#141413] tabular-nums">
            {events.length}
          </p>
        </div>
        <div className="p-4 sm:p-5 border-l border-[#E5E5E0] lg:border-l-0">
          <p className="text-xs text-[#5C5C57]">Open Seats Across Campus</p>
          <p className="mt-1 text-2xl font-display font-bold text-[#1E3A8A] tabular-nums">
            {totalSeatsLeft}
          </p>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="p-3.5 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-sm text-[#991B1B]"
        >
          {actionError}
        </div>
      )}

      <div className="inline-flex p-1 rounded-lg bg-[#EFEFE9] border border-[#E5E5E0]">
        <button
          type="button"
          onClick={() => setActiveTab('registrations')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'registrations'
              ? 'bg-white text-[#141413] shadow-xs'
              : 'text-[#52524E] hover:text-[#141413]'
          }`}
        >
          Student Registrations ({registrations.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('events')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'events'
              ? 'bg-white text-[#141413] shadow-xs'
              : 'text-[#52524E] hover:text-[#141413]'
          }`}
        >
          Manage Events ({events.length})
        </button>
      </div>

      {activeTab === 'registrations' ? (
        <div className="bg-white border border-[#E5E5E0] rounded-xl overflow-hidden">
          <div className="p-4 border-b border-[#E5E5E0] grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-5 relative">
              <Search className="w-4 h-4 text-[#73736D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, Student ID, email, or code..."
                className="w-full pl-9 pr-3.5 py-2 text-sm bg-[#FAFAF8] border border-[#D4D4CE] rounded-lg text-[#141413] placeholder:text-[#8C8C85] focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>
            <div className="md:col-span-4">
              <select
                value={eventFilter}
                onChange={(e) => setEventFilter(e.target.value)}
                aria-label="Filter by event"
                className="w-full px-3 py-2 text-sm bg-[#FAFAF8] border border-[#D4D4CE] rounded-lg text-[#141413] focus:outline-none focus:border-[#1E3A8A]"
              >
                <option value="ALL">All Campus Events</option>
                {events.map((evt) => (
                  <option key={evt.id} value={evt.id}>
                    {evt.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-3">
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as 'ALL' | 'Confirmed' | 'Checked In')
                }
                aria-label="Filter by status"
                className="w-full px-3 py-2 text-sm bg-[#FAFAF8] border border-[#D4D4CE] rounded-lg text-[#141413] focus:outline-none focus:border-[#1E3A8A]"
              >
                <option value="ALL">All Statuses</option>
                <option value="Confirmed">Confirmed</option>
                <option value="Checked In">Checked In</option>
              </select>
            </div>
          </div>

          {dataLoading ? (
            <div className="p-8 text-center text-sm text-[#5C5C57]">
              Loading student registrations...
            </div>
          ) : filteredRegistrations.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-medium text-[#141413]">No matching student registrations</p>
              <p className="text-xs text-[#5C5C57]">
                Try clearing your search query or switching event filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E5E5E0] bg-[#FAFAF8] text-xs font-semibold text-[#5C5C57]">
                    <th className="py-3 px-4 whitespace-nowrap">Code</th>
                    <th className="py-3 px-4 whitespace-nowrap">Student</th>
                    <th className="py-3 px-4 whitespace-nowrap">Student ID</th>
                    <th className="py-3 px-4 whitespace-nowrap">Department &amp; Year</th>
                    <th className="py-3 px-4 whitespace-nowrap">Event</th>
                    <th className="py-3 px-4 whitespace-nowrap">Status</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEEEEA] text-sm">
                  {filteredRegistrations.map((reg) => (
                    <tr key={reg.id} className="hover:bg-[#FAFAF8] transition-colors">
                      <td className="py-3 px-4 font-mono text-xs text-[#1E3A8A] tabular-nums whitespace-nowrap">
                        {reg.confirmationCode}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-[#141413] whitespace-nowrap">{reg.fullName}</p>
                        <p className="text-xs text-[#5C5C57]">{reg.email}</p>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-[#40403C] tabular-nums whitespace-nowrap">
                        {reg.studentId}
                      </td>
                      <td className="py-3 px-4 text-xs text-[#40403C] whitespace-nowrap">
                        {reg.department} · {reg.year}
                      </td>
                      <td className="py-3 px-4 max-w-[220px]">
                        <p className="text-xs font-medium text-[#141413] truncate" title={reg.eventTitle}>
                          {reg.eventTitle}
                        </p>
                        <p className="text-xs text-[#73736D] tabular-nums">{reg.eventDate}</p>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`text-xs font-semibold ${
                            reg.status === 'Checked In' ? 'text-[#15803D]' : 'text-[#1E3A8A]'
                          }`}
                        >
                          {reg.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleCheckIn(reg)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-[#D4D4CE] bg-white text-[#141413] hover:bg-[#F3F3EF] transition-colors cursor-pointer"
                          >
                            <UserCheck className="w-3.5 h-3.5 text-[#15803D]" />
                            {reg.status === 'Checked In' ? 'Undo' : 'Check In'}
                          </button>

                          {confirmDeleteRegId === reg.id ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleDeleteRegistration(reg.id)}
                                className="px-2.5 py-1 text-xs font-semibold rounded-md bg-[#B91C1C] text-white hover:bg-[#991B1B] transition-colors cursor-pointer"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteRegId(null)}
                                className="px-2 py-1 text-xs text-[#52524E] hover:text-[#141413] cursor-pointer"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteRegId(reg.id)}
                              aria-label={`Remove ${reg.fullName}`}
                              className="p-1.5 rounded-md text-[#73736D] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 p-6 rounded-xl bg-white border border-[#E5E5E0] space-y-4">
            <h2 className="text-lg font-display font-bold text-[#141413] flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#1E3A8A]" />
              Publish New Event
            </h2>
            <form onSubmit={handleCreateEvent} className="space-y-3.5">
              <div>
                <label htmlFor="evt-title" className="block text-xs font-medium text-[#141413] mb-1">
                  Event Title
                </label>
                <input
                  id="evt-title"
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. Winter Data Science Sprint"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CE] rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="evt-cat" className="block text-xs font-medium text-[#141413] mb-1">
                    Category
                  </label>
                  <select
                    id="evt-cat"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as EventCategory)}
                    className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CE] rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="evt-cap" className="block text-xs font-medium text-[#141413] mb-1">
                    Seat Capacity
                  </label>
                  <input
                    id="evt-cap"
                    type="number"
                    min={5}
                    max={5000}
                    required
                    value={newCapacity}
                    onChange={(e) => setNewCapacity(e.target.value)}
                    className="w-full px-3 py-2 text-sm tabular-nums bg-white border border-[#D4D4CE] rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="evt-date" className="block text-xs font-medium text-[#141413] mb-1">
                    Date
                  </label>
                  <input
                    id="evt-date"
                    type="text"
                    required
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    placeholder="January 14, 2027"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CE] rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                  />
                </div>
                <div>
                  <label htmlFor="evt-time" className="block text-xs font-medium text-[#141413] mb-1">
                    Time
                  </label>
                  <input
                    id="evt-time"
                    type="text"
                    required
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    placeholder="02:00 PM – 05:00 PM"
                    className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CE] rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="evt-venue" className="block text-xs font-medium text-[#141413] mb-1">
                  Venue
                </label>
                <input
                  id="evt-venue"
                  type="text"
                  required
                  value={newVenue}
                  onChange={(e) => setNewVenue(e.target.value)}
                  placeholder="Science Hall 102"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CE] rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <div>
                <label htmlFor="evt-org" className="block text-xs font-medium text-[#141413] mb-1">
                  Organizing Club / Dept
                </label>
                <input
                  id="evt-org"
                  type="text"
                  required
                  value={newOrganizer}
                  onChange={(e) => setNewOrganizer(e.target.value)}
                  placeholder="Data Science Club"
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CE] rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <div>
                <label htmlFor="evt-sum" className="block text-xs font-medium text-[#141413] mb-1">
                  Short Summary
                </label>
                <textarea
                  id="evt-sum"
                  rows={2}
                  required
                  value={newSummary}
                  onChange={(e) => setNewSummary(e.target.value)}
                  placeholder="Brief overview shown on the campus catalog card."
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D4D4CE] rounded-lg focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
              <button
                type="submit"
                disabled={creatingEvent}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#1E3A8A] rounded-lg hover:bg-[#172E6E] transition-colors cursor-pointer"
              >
                {creatingEvent ? 'Publishing...' : 'Publish Event'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#E5E5E0] rounded-xl divide-y divide-[#EEEEEA]">
            {events.map((evt) => (
              <div key={evt.id} className="p-5 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-xs text-[#1E3A8A] font-medium">
                    {evt.category} · {evt.date}
                  </p>
                  <h3 className="text-base font-display font-bold text-[#141413]">{evt.title}</h3>
                  <p className="text-xs text-[#5C5C57]">
                    {evt.venue} ·{' '}
                    <span className="tabular-nums font-medium text-[#141413]">
                      {evt.registeredCount ?? 0} / {evt.capacity} registered
                    </span>
                  </p>
                </div>

                {confirmDeleteEventId === evt.id ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleDeleteEvent(evt.id)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-[#B91C1C] rounded-lg hover:bg-[#991B1B] cursor-pointer"
                    >
                      Confirm Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteEventId(null)}
                      className="px-2.5 py-1.5 text-xs text-[#52524E] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteEventId(evt.id)}
                    className="px-3 py-1.5 text-xs font-medium text-[#B91C1C] border border-[#FECACA] bg-[#FEF2F2] rounded-lg hover:bg-[#FEE2E2] transition-colors shrink-0 cursor-pointer"
                  >
                    Delete
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
