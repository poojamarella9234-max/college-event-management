export type EventCategory =
  | 'Tech & Coding'
  | 'Engineering'
  | 'Cultural & Arts'
  | 'Career & Leadership';

export interface CampusEvent {
  id: string;
  title: string;
  category: EventCategory;
  date: string;
  time: string;
  venue: string;
  organizer: string;
  capacity: number;
  summary: string;
  description: string;
  imageUrl?: string;
  highlights: string[];
  registeredCount?: number;
  seatsRemaining?: number;
}

export type RegistrationStatus = 'Confirmed' | 'Checked In';

export interface StudentRegistration {
  id: string;
  confirmationCode: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  eventVenue: string;
  fullName: string;
  email: string;
  studentId: string;
  department: string;
  year: string;
  phone: string;
  notes: string;
  status: RegistrationStatus;
  createdAt: string;
}

export interface AdminStatusResponse {
  configured: boolean;
  mode: 'env' | 'claimed' | 'unclaimed';
}
