import fs from 'fs';
import path from 'path';
import type {CampusEvent, StudentRegistration} from '../src/types';

export interface StoreData {
  events: CampusEvent[];
  registrations: StudentRegistration[];
  adminPasswordHash: string | null;
}

const DEFAULT_EVENTS: CampusEvent[] = [
  {
    id: 'evt-hackcrest-2026',
    title: 'HackCrest 2026: 24-Hour Campus Hackathon',
    category: 'Tech & Coding',
    date: 'December 12, 2026',
    time: '09:00 AM – 09:00 AM (+1 Day)',
    venue: 'Innovation Studio, Block B',
    organizer: 'ACM Student Chapter',
    capacity: 120,
    summary:
      'Build working software or hardware prototypes in teams of 2–4 with faculty mentors and alumni judges.',
    description:
      'HackCrest brings together undergraduate and graduate builders across computer science, design, and engineering for 24 hours of focused problem-solving. Tracks include Campus Sustainability, Accessible EdTech, and Civic Tools.',
    imageUrl: '/src/assets/images/event_hackathon_lab_1796013861669.jpg',
    highlights: [
      'Open to all departments and academic years',
      'Meals, workspace power, and mentor office hours provided',
      'Hardware lending kits available at check-in',
    ],
  },
  {
    id: 'evt-robotics-expo-2026',
    title: 'Autonomous Robotics & Hardware Expo',
    category: 'Engineering',
    date: 'December 15, 2026',
    time: '02:00 PM – 06:00 PM',
    venue: 'Mechatronics Atrium, Engineering Hall',
    organizer: 'Crestview Robotics Society',
    capacity: 85,
    summary:
      'Live rover navigation trials, embedded systems showcases, and hands-on sensor calibration demos.',
    description:
      'Explore student-built autonomous rovers, LiDAR mapping rigs, and custom PCB controllers tested live on the indoor obstacle course. Registered participants receive hands-on lab access during the afternoon workshop.',
    imageUrl: '/src/assets/images/event_robotics_expo_1796013862724.jpg',
    highlights: [
      'Live autonomous navigation demonstrations',
      'Embedded firmware & PCB design Q&A with senior leads',
      'Lab safety briefing included at arrival',
    ],
  },
  {
    id: 'evt-arts-showcase-2026',
    title: 'Evening of Arts & Acoustic Showcase',
    category: 'Cultural & Arts',
    date: 'December 18, 2026',
    time: '06:30 PM – 09:30 PM',
    venue: 'Founder’s Concert Hall',
    organizer: 'Campus Cultural Council',
    capacity: 220,
    summary:
      'An acoustic concert, chamber ensemble recital, and student visual arts exhibition in the main hall.',
    description:
      'Celebrate the end-of-semester arts showcase featuring student chamber musicians, acoustic soloists, spoken word performers, and a curated gallery reception in the concert hall foyer.',
    imageUrl: '/src/assets/images/event_cultural_symposium_1796013862214.jpg',
    highlights: [
      'Reserved student seating with confirmation pass',
      'Foyer photography and printmaking exhibition opens at 6:00 PM',
      'Complimentary refreshments during intermission',
    ],
  },
  {
    id: 'evt-founders-symposium-2026',
    title: 'Founders & Alumni Product Symposium',
    category: 'Career & Leadership',
    date: 'December 20, 2026',
    time: '10:30 AM – 04:00 PM',
    venue: 'North Auditorium & Glass Atrium',
    organizer: 'Career & Entrepreneurship Center',
    capacity: 150,
    summary:
      'Fireside conversations, portfolio critiques, and product leadership panels with Crestview alumni.',
    description:
      'Connect directly with alumni engineers, product designers, and early-stage founders returning to campus for candid career roundtables, live resume reviews, and internship networking.',
    imageUrl: '/src/assets/images/campus_hero_auditorium_1796013860900.jpg',
    highlights: [
      '1-on-1 portfolio and resume feedback sessions',
      'Panel on transitioning from campus projects to industry',
      'Lunch networking mixer in the glass atrium',
    ],
  },
  {
    id: 'evt-systems-workshop-2026',
    title: 'Applied AI & Systems Architecture Workshop',
    category: 'Tech & Coding',
    date: 'December 22, 2026',
    time: '01:30 PM – 05:00 PM',
    venue: 'Seminar Room 304, Turing Wing',
    organizer: 'Systems Research Collective',
    capacity: 60,
    summary:
      'Hands-on technical seminar covering distributed APIs, latency profiling, and reliable deployment workflows.',
    description:
      'Bring your laptop for an applied engineering lab focused on building resilient web services, profiling request bottlenecks, and shipping full-stack applications with clean observability.',
    highlights: [
      'Guided 3-hour coding lab with starter templates',
      'Certificate of completion for registered attendees',
      'Requires basic familiarity with TypeScript or Python',
    ],
  },
  {
    id: 'evt-debate-finals-2026',
    title: 'Annual Inter-Department Debate Finals',
    category: 'Career & Leadership',
    date: 'December 23, 2026',
    time: '04:00 PM – 06:30 PM',
    venue: 'Senate Chamber, Humanities Building',
    organizer: 'Parliamentary Debate Union',
    capacity: 90,
    summary:
      'Final round of the winter parliamentary debate tournament examining technology policy and public ethics.',
    description:
      'Watch top departmental teams compete in the championship round followed by an open floor audience rebuttal and trophy presentation by the Dean of Student Affairs.',
    highlights: [
      'Open audience Q&A following the championship motion',
      'Refreshments served in the Humanities courtyard',
      'Seats held until 10 minutes before gavel',
    ],
  },
];

const DEFAULT_REGISTRATIONS: StudentRegistration[] = [
  {
    id: 'reg-seed-1',
    confirmationCode: 'CRV-2026-1042',
    eventId: 'evt-hackcrest-2026',
    eventTitle: 'HackCrest 2026: 24-Hour Campus Hackathon',
    eventDate: 'December 12, 2026',
    eventVenue: 'Innovation Studio, Block B',
    fullName: 'Maya Lin',
    email: 'maya.lin@crestview.edu',
    studentId: 'CS2024-018',
    department: 'Computer Science',
    year: '3rd Year',
    phone: '+1 (555) 234-8891',
    notes: 'Working on Campus Accessibility Track.',
    status: 'Checked In',
    createdAt: '2026-11-26T14:22:00.000Z',
  },
  {
    id: 'reg-seed-2',
    confirmationCode: 'CRV-2026-1189',
    eventId: 'evt-robotics-expo-2026',
    eventTitle: 'Autonomous Robotics & Hardware Expo',
    eventDate: 'December 15, 2026',
    eventVenue: 'Mechatronics Atrium, Engineering Hall',
    fullName: 'Arjun Patel',
    email: 'arjun.patel@crestview.edu',
    studentId: 'EE2023-074',
    department: 'Electrical & Robotics',
    year: '4th Year',
    phone: '+1 (555) 391-4420',
    notes: 'Interested in LiDAR calibration workshop.',
    status: 'Confirmed',
    createdAt: '2026-11-27T09:15:00.000Z',
  },
  {
    id: 'reg-seed-3',
    confirmationCode: 'CRV-2026-1305',
    eventId: 'evt-arts-showcase-2026',
    eventTitle: 'Evening of Arts & Acoustic Showcase',
    eventDate: 'December 18, 2026',
    eventVenue: 'Founder’s Concert Hall',
    fullName: 'Elena Rostova',
    email: 'elena.rostova@crestview.edu',
    studentId: 'DL2025-112',
    department: 'Design & Liberal Arts',
    year: '2nd Year',
    phone: '+1 (555) 602-7734',
    notes: 'Aisle seating preferred if available.',
    status: 'Confirmed',
    createdAt: '2026-11-28T16:40:00.000Z',
  },
  {
    id: 'reg-seed-4',
    confirmationCode: 'CRV-2026-1477',
    eventId: 'evt-founders-symposium-2026',
    eventTitle: 'Founders & Alumni Product Symposium',
    eventDate: 'December 20, 2026',
    eventVenue: 'North Auditorium & Glass Atrium',
    fullName: 'Marcus Vance',
    email: 'marcus.vance@crestview.edu',
    studentId: 'BE2024-053',
    department: 'Business & Economics',
    year: '3rd Year',
    phone: '+1 (555) 845-1902',
    notes: 'Signed up for afternoon portfolio review.',
    status: 'Confirmed',
    createdAt: '2026-11-29T11:05:00.000Z',
  },
  {
    id: 'reg-seed-5',
    confirmationCode: 'CRV-2026-1620',
    eventId: 'evt-hackcrest-2026',
    eventTitle: 'HackCrest 2026: 24-Hour Campus Hackathon',
    eventDate: 'December 12, 2026',
    eventVenue: 'Innovation Studio, Block B',
    fullName: 'Priya Nair',
    email: 'priya.nair@crestview.edu',
    studentId: 'CS2025-091',
    department: 'Computer Science',
    year: '2nd Year',
    phone: '+1 (555) 719-3365',
    notes: 'Vegetarian meal option.',
    status: 'Confirmed',
    createdAt: '2026-11-29T18:30:00.000Z',
  },
];

function resolveStoreFilePath(): string {
  if (process.env.VERCEL === '1') {
    return '/tmp/crestview-events-store.json';
  }
  return path.resolve(process.cwd(), 'data', 'store.json');
}

let memoryStore: StoreData | null = null;

function cloneDefaults(): StoreData {
  return {
    events: DEFAULT_EVENTS.map((evt) => ({...evt, highlights: [...evt.highlights]})),
    registrations: DEFAULT_REGISTRATIONS.map((reg) => ({...reg})),
    adminPasswordHash: null,
  };
}

export function readStore(): StoreData {
  if (memoryStore) {
    return memoryStore;
  }

  const filePath = resolveStoreFilePath();
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<StoreData>;
      memoryStore = {
        events: Array.isArray(parsed.events) && parsed.events.length > 0 ? parsed.events : cloneDefaults().events,
        registrations: Array.isArray(parsed.registrations) ? parsed.registrations : cloneDefaults().registrations,
        adminPasswordHash: typeof parsed.adminPasswordHash === 'string' ? parsed.adminPasswordHash : null,
      };
      return memoryStore;
    }
  } catch {
    // Fall back to default seeded state if store file is unreadable.
  }

  memoryStore = cloneDefaults();
  writeStore(memoryStore);
  return memoryStore;
}

export function writeStore(data: StoreData): void {
  memoryStore = data;
  const filePath = resolveStoreFilePath();
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, {recursive: true});
    }
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  } catch {
    // Keep memoryStore active even if filesystem write fails in restricted serverless sandboxes.
  }
}
