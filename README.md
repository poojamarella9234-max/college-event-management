# Crestview Campus Events — College Event Registration System

A full-stack College Event Registration System built with React, TypeScript, Tailwind CSS, and Node.js (Express). Students can browse upcoming college events, filter by category, view event details, register with live seat availability, look up their confirmation pass, and administrators can sign in to view, filter, check in, export (CSV), and manage student registrations and campus events.

## Features

- **Event Catalog & Filtering**: Browse upcoming college events with category tabs, live search, venue/date/seat availability, and detailed schedule modals.
- **Student Registration**: Validated registration form with duplicate-registration protection, automatic seat decrementing, and instant confirmation pass generation (`CRV-2026-XXXX`).
- **Student Pass Lookup & Cancellation**: Students can retrieve their pass using their Confirmation Code or Student ID + Email, and cancel if plans change.
- **Protected Admin Portal**: View all student registrations in a searchable, filterable table, toggle check-in status, remove entries, export CSV reports, and add new college events.

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```

2. (Optional) Configure environment variables by copying `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   Set `ADMIN_PASSCODE` if you want a fixed administrator passcode. If left unset, the Admin Portal provides a one-time setup form on first visit to claim your admin passcode.

3. Start the full-stack development server (port 3000):
   ```bash
   npm run dev
   ```

4. Open `http://localhost:3000` in your browser.

## Deploying to GitHub & Vercel

1. **Push to GitHub**:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: College Event Registration System"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```

2. **Deploy on Vercel**:
   - Import your GitHub repository in the [Vercel Dashboard](https://vercel.com/new).
   - Vercel automatically detects `vercel.json`, builds the frontend via `npm run build` (`dist/`), and deploys `/api/index.ts` as a Serverless Function.
   - Add `ADMIN_PASSCODE` under **Project Settings → Environment Variables** before sharing your live deployment.
   - *Note*: Without an external database, serverless deployments use ephemeral storage (`/tmp`) per instance. For multi-region persistent production storage on Vercel, connect a hosted database (e.g. Postgres/Redis/Firestore).
