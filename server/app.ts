import crypto from 'crypto';
import express, {type NextFunction, type Request, type Response} from 'express';
import type {CampusEvent, EventCategory, StudentRegistration} from '../src/types';
import {readStore, writeStore} from './store';

const EPHEMERAL_SESSION_SECRET = crypto.randomBytes(32).toString('hex');

function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : EPHEMERAL_SESSION_SECRET;
}

function getEnvAdminPasscode(): string | null {
  const value = process.env.ADMIN_PASSCODE?.trim();
  return value && value.length > 0 ? value : null;
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function safeCompareSecret(input: string, expected: string): boolean {
  const inputDigest = crypto.createHash('sha256').update(input).digest();
  const expectedDigest = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(inputDigest, expectedDigest);
}

function signAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      exp: Date.now() + 8 * 60 * 60 * 1000,
      nonce: crypto.randomBytes(8).toString('hex'),
    }),
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return false;

  const expectedSig = crypto
    .createHmac('sha256', getSessionSecret())
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf-8')) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({error: 'Administrator authentication is required.'});
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!verifyAdminToken(token)) {
    res.status(401).json({error: 'Your admin session has expired. Please sign in again.'});
    return;
  }
  next();
}

function cleanText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

const VALID_CATEGORIES: EventCategory[] = [
  'Tech & Coding',
  'Engineering',
  'Cultural & Arts',
  'Career & Leadership',
];

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function generateConfirmationCode(existingCodes: Set<string>): string {
  for (let i = 0; i < 20; i++) {
    const num = crypto.randomInt(2000, 9999);
    const code = `CRV-2026-${num}`;
    if (!existingCodes.has(code)) return code;
  }
  return `CRV-2026-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function enrichEvents(events: CampusEvent[], registrations: StudentRegistration[]): CampusEvent[] {
  const counts = new Map<string, number>();
  for (const reg of registrations) {
    counts.set(reg.eventId, (counts.get(reg.eventId) ?? 0) + 1);
  }
  return events.map((event) => {
    const registeredCount = counts.get(event.id) ?? 0;
    const seatsRemaining = Math.max(0, event.capacity - registeredCount);
    return {
      ...event,
      registeredCount,
      seatsRemaining,
    };
  });
}

export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({limit: '256kb'}));

  app.get('/api/health', (_req, res) => {
    res.json({ok: true});
  });

  app.get('/api/events', (_req, res) => {
    const store = readStore();
    res.json({events: enrichEvents(store.events, store.registrations)});
  });

  app.post('/api/registrations', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const eventId = cleanText(body.eventId, 80);
    const fullName = cleanText(body.fullName, 100);
    const email = cleanText(body.email, 120).toLowerCase();
    const studentId = cleanText(body.studentId, 40).toUpperCase();
    const department = cleanText(body.department, 80);
    const year = cleanText(body.year, 40);
    const phone = cleanText(body.phone, 30);
    const notes = cleanText(body.notes, 300);

    if (!eventId || !fullName || !email || !studentId || !department || !year || !phone) {
      res.status(400).json({error: 'Please fill in all required registration fields.'});
      return;
    }

    if (!isValidEmail(email)) {
      res.status(400).json({error: 'Please enter a valid college email address.'});
      return;
    }

    if (phone.replace(/\D/g, '').length < 7) {
      res.status(400).json({error: 'Please enter a valid phone number.'});
      return;
    }

    const store = readStore();
    const event = store.events.find((e) => e.id === eventId);
    if (!event) {
      res.status(404).json({error: 'Selected event was not found.'});
      return;
    }

    const eventRegs = store.registrations.filter((r) => r.eventId === eventId);
    if (eventRegs.length >= event.capacity) {
      res.status(409).json({error: 'This event has reached full seat capacity.'});
      return;
    }

    const duplicate = eventRegs.find(
      (r) => r.email.toLowerCase() === email || r.studentId.toUpperCase() === studentId,
    );
    if (duplicate) {
      res.status(409).json({
        error: `This student (${duplicate.studentId}) is already registered for ${event.title}. Confirmation code: ${duplicate.confirmationCode}`,
      });
      return;
    }

    const existingCodes = new Set(store.registrations.map((r) => r.confirmationCode));
    const registration: StudentRegistration = {
      id: `reg-${crypto.randomUUID()}`,
      confirmationCode: generateConfirmationCode(existingCodes),
      eventId: event.id,
      eventTitle: event.title,
      eventDate: event.date,
      eventVenue: event.venue,
      fullName,
      email,
      studentId,
      department,
      year,
      phone,
      notes,
      status: 'Confirmed',
      createdAt: new Date().toISOString(),
    };

    store.registrations.unshift(registration);
    writeStore(store);

    res.status(201).json({
      registration,
      events: enrichEvents(store.events, store.registrations),
    });
  });

  app.get('/api/registrations/lookup', (req, res) => {
    const code = cleanText(req.query.code, 40).toUpperCase();
    const studentId = cleanText(req.query.studentId, 40).toUpperCase();
    const email = cleanText(req.query.email, 120).toLowerCase();

    const store = readStore();

    if (code) {
      const match = store.registrations.find((r) => r.confirmationCode.toUpperCase() === code);
      if (!match) {
        res.status(404).json({error: 'No registration found with that confirmation code.'});
        return;
      }
      res.json({registrations: [match]});
      return;
    }

    if (studentId && email) {
      const matches = store.registrations.filter(
        (r) => r.studentId.toUpperCase() === studentId && r.email.toLowerCase() === email,
      );
      if (matches.length === 0) {
        res.status(404).json({error: 'No registrations found matching that Student ID and Email.'});
        return;
      }
      res.json({registrations: matches});
      return;
    }

    res.status(400).json({
      error: 'Enter your Confirmation Code, or enter both your Student ID and Email address.',
    });
  });

  app.post('/api/registrations/cancel', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const confirmationCode = cleanText(body.confirmationCode, 40).toUpperCase();
    const email = cleanText(body.email, 120).toLowerCase();

    if (!confirmationCode || !email) {
      res.status(400).json({error: 'Confirmation code and registered email are required.'});
      return;
    }

    const store = readStore();
    const index = store.registrations.findIndex(
      (r) => r.confirmationCode.toUpperCase() === confirmationCode && r.email.toLowerCase() === email,
    );

    if (index === -1) {
      res.status(404).json({error: 'No matching registration was found to cancel.'});
      return;
    }

    store.registrations.splice(index, 1);
    writeStore(store);

    res.json({
      cancelled: true,
      events: enrichEvents(store.events, store.registrations),
    });
  });

  app.get('/api/admin/status', (_req, res) => {
    const envPasscode = getEnvAdminPasscode();
    if (envPasscode) {
      res.json({configured: true, mode: 'env'});
      return;
    }
    const store = readStore();
    if (store.adminPasswordHash) {
      res.json({configured: true, mode: 'claimed'});
      return;
    }
    res.json({configured: false, mode: 'unclaimed'});
  });

  app.post('/api/admin/claim', (req, res) => {
    if (getEnvAdminPasscode()) {
      res.status(409).json({error: 'Admin passcode is already configured via environment variables.'});
      return;
    }

    const store = readStore();
    if (store.adminPasswordHash) {
      res.status(409).json({error: 'Admin access has already been claimed. Please sign in.'});
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (passcode.length < 6 || passcode.length > 100) {
      res.status(400).json({error: 'Please choose an admin passcode between 6 and 100 characters.'});
      return;
    }

    store.adminPasswordHash = hashPassword(passcode);
    writeStore(store);

    res.status(201).json({token: signAdminToken()});
  });

  app.post('/api/admin/login', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({error: 'Please enter the administrator passcode.'});
      return;
    }

    const envPasscode = getEnvAdminPasscode();
    if (envPasscode) {
      if (!safeCompareSecret(passcode, envPasscode)) {
        res.status(401).json({error: 'Incorrect administrator passcode.'});
        return;
      }
      res.json({token: signAdminToken()});
      return;
    }

    const store = readStore();
    if (!store.adminPasswordHash) {
      res.status(409).json({error: 'Admin passcode is not set yet. Complete initial setup first.'});
      return;
    }

    if (!verifyPasswordHash(passcode, store.adminPasswordHash)) {
      res.status(401).json({error: 'Incorrect administrator passcode.'});
      return;
    }

    res.json({token: signAdminToken()});
  });

  app.get('/api/admin/registrations', requireAdmin, (_req, res) => {
    const store = readStore();
    res.json({
      registrations: store.registrations,
      events: enrichEvents(store.events, store.registrations),
    });
  });

  app.patch('/api/admin/registrations/:id', requireAdmin, (req, res) => {
    const id = cleanText(req.params.id, 80);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const status = body.status === 'Checked In' ? 'Checked In' : body.status === 'Confirmed' ? 'Confirmed' : null;

    if (!status) {
      res.status(400).json({error: 'Status must be Confirmed or Checked In.'});
      return;
    }

    const store = readStore();
    const reg = store.registrations.find((r) => r.id === id);
    if (!reg) {
      res.status(404).json({error: 'Registration record not found.'});
      return;
    }

    reg.status = status;
    writeStore(store);
    res.json({registration: reg});
  });

  app.delete('/api/admin/registrations/:id', requireAdmin, (req, res) => {
    const id = cleanText(req.params.id, 80);
    const store = readStore();
    const index = store.registrations.findIndex((r) => r.id === id);
    if (index === -1) {
      res.status(404).json({error: 'Registration record not found.'});
      return;
    }

    store.registrations.splice(index, 1);
    writeStore(store);
    res.json({
      deleted: true,
      events: enrichEvents(store.events, store.registrations),
    });
  });

  app.post('/api/admin/events', requireAdmin, (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const title = cleanText(body.title, 120);
    const category = cleanText(body.category, 60) as EventCategory;
    const date = cleanText(body.date, 60);
    const time = cleanText(body.time, 60);
    const venue = cleanText(body.venue, 100);
    const organizer = cleanText(body.organizer, 80);
    const capacity = Number(body.capacity);
    const summary = cleanText(body.summary, 200);
    const description = cleanText(body.description, 800) || summary;

    if (!title || !VALID_CATEGORIES.includes(category) || !date || !time || !venue || !organizer || !summary) {
      res.status(400).json({error: 'Please complete all event fields with a valid category.'});
      return;
    }

    if (!Number.isInteger(capacity) || capacity < 5 || capacity > 5000) {
      res.status(400).json({error: 'Capacity must be a whole number between 5 and 5000.'});
      return;
    }

    const store = readStore();
    const newEvent: CampusEvent = {
      id: `evt-${crypto.randomBytes(4).toString('hex')}`,
      title,
      category,
      date,
      time,
      venue,
      organizer,
      capacity,
      summary,
      description,
      highlights: [
        `Hosted by ${organizer}`,
        `Venue: ${venue}`,
        'Student ID required at event check-in',
      ],
    };

    store.events.unshift(newEvent);
    writeStore(store);
    res.status(201).json({
      events: enrichEvents(store.events, store.registrations),
    });
  });

  app.delete('/api/admin/events/:id', requireAdmin, (req, res) => {
    const id = cleanText(req.params.id, 80);
    const store = readStore();
    const index = store.events.findIndex((e) => e.id === id);
    if (index === -1) {
      res.status(404).json({error: 'Event not found.'});
      return;
    }

    store.events.splice(index, 1);
    store.registrations = store.registrations.filter((r) => r.eventId !== id);
    writeStore(store);
    res.json({
      events: enrichEvents(store.events, store.registrations),
      registrations: store.registrations,
    });
  });

  return app;
}
