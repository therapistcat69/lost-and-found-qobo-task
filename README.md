# CampusLF - AI-Powered Campus Recovery Operations

[![Monorepo](https://img.shields.io/badge/monorepo-npm%20workspaces-222222?style=for-the-badge)](https://docs.npmjs.com/cli/v10/using-npm/workspaces)
[![Frontend](https://img.shields.io/badge/frontend-React%20%2B%20Vite%20%2B%20Tailwind-38bdf8?style=for-the-badge)](https://react.dev/)
[![Backend](https://img.shields.io/badge/backend-Node.js%20%2B%20Express-22c55e?style=for-the-badge)](https://nodejs.org/)
[![Database](https://img.shields.io/badge/database-Supabase%20%2F%20PostgreSQL-3ecf8e?style=for-the-badge)](https://supabase.com/)
[![AI](https://img.shields.io/badge/AI-Google%20Gemini%201.5%20Flash-f59e0b?style=for-the-badge)](https://ai.google.dev/)

CampusLF is a centralized, glassmorphic digital control tower for university lost-and-found operations. It brings together real-time item feeds, student profile management, peer-to-peer recovery chat, database-grounded AI assistance, and live analytics in one polished campus operations hub.

## What It Does

CampusLF helps students and staff:

- Track lost and found items in real time
- Filter feeds by status, category, campus location, and time window
- Open private coordination chats for safe pickup and return
- Manage student profile details tied to campus identity
- Monitor live recovery performance through visual analytics
- Ask a grounded AI assistant questions about campus property and claim flow

## Tech Stack

### Frontend

- React
- Vite
- Tailwind CSS
- Custom glassmorphism design system
- Recharts for data visualization

### Backend

- Node.js
- Express
- TypeScript
- Clean Architecture principles

### Database & Auth

- Supabase PostgreSQL
- Supabase Auth
- Row Level Security
- Supabase Realtime for WebSockets

### AI Integration

- Google Gemini 1.5 Flash API
- Function Calling / RAG-style database grounding

## Core Features

### Real-Time Feeds & Advanced Segregation

- Separate Lost and Found feeds
- Granular filters for status, category, location, and timeframe
- Card actions for launching private conversations
- Glassmorphic item cards and deep-dive detail modal

### Database-Grounded AI Assistant

- Campus-focused chatbot with strict system instructions
- Function-calling workflow that queries Supabase PostgreSQL
- Answers policy and campus recovery questions
- Searches item inventory without hallucinating responses

### Coordination Hub

- Private peer-to-peer chat between the reporter and inquirer
- Supabase Realtime subscriptions for live message delivery
- Inbox dashboard for managing multiple conversations
- Read-state tracking and unread indicators

### Live Analytics Dashboard

- Recharts-powered area, bar, and donut charts
- Live summary endpoint backed by Supabase/PostgreSQL
- Trend visibility for reported items and resolved cases
- Category distribution and resolution success insights

## Repository Structure

```txt
.
├── frontend/                # React + Vite + Tailwind UI
├── backend/                 # Node.js + Express API
├── supabase/
│   └── migrations/          # Raw PostgreSQL schema, RLS, triggers, seed data
├── ENV_SETUP.md             # Environment variable guide
└── README.md
```

## Setup Guide

### 1) Install Dependencies

```bash
npm install
```

### 2) Configure Environment Variables

Create these files:

- `backend/.env`
- `frontend/.env`

#### Backend `.env`

```env
PORT=3000
FRONTEND_ORIGIN=http://localhost:5173
DATABASE_URL=postgresql://postgres:YOUR_DATABASE_PASSWORD@db.YOUR_PROJECT_REF.supabase.co:5432/postgres
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
GEMINI_API_KEY=your_gemini_api_key
HUGGINGFACE_API_KEY=
CHATBOT_MODEL=gemini-1.5-flash
```

#### Frontend `.env`

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_API_BASE_URL=/api/v1
```

### 3) Apply Database Migrations

Run the SQL files in Supabase SQL Editor in order:

1. `supabase/migrations/0001_initial_schema.sql`
2. `supabase/migrations/0002_require_item_images.sql`
3. `supabase/migrations/0003_conversations_and_messages.sql`
4. `supabase/migrations/0004_conversation_read_tracking.sql`
5. `supabase/migrations/0005_seed_sample_items.sql`

These migrations create:

- Core campus profiles and item tables
- Claims ledger
- Conversation and message tables
- Read tracking for inbox badges
- Sample seed items for immediate testing

### 4) Start the App

```bash
npm run dev
```

This launches:

- Frontend on `http://localhost:5173`
- Backend on `http://localhost:3000`

### 5) Build for Production

```bash
npm run build
```

## Environment Variables

### Backend Required Keys

- `DATABASE_URL`
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `GEMINI_API_KEY`

### Optional Backend Keys

- `HUGGINGFACE_API_KEY`
- `CHATBOT_MODEL`

### Frontend Required Keys

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

If you are unsure where to get these values, see [ENV_SETUP.md](./ENV_SETUP.md).

## Architecture Notes

### Clean Backend Boundaries

The backend follows a Clean Architecture structure with clear separation between:

- `domain`
- `application`
- `infrastructure`
- `interface`

This keeps business logic isolated from framework and storage concerns.

### Security Model

- Anonymous users are denied access to protected entities
- Supabase Auth JWTs are validated before protected API calls
- Row Level Security protects user data at the database layer
- Service-role operations are reserved for controlled server-side flows

### Realtime Collaboration

- Supabase Realtime powers analytics and chat updates
- Conversation inboxes update without refresh
- Message history is streamed from the database safely

## Future Roadmap

- AI vision auto-tagging for instant image-based categorization
- Interactive campus map with geospatial drop-pins
- Automated match alerts via email and SMS
- Gamified "Campus Hero" karma system
- Auto-generated QR code flyers for physical campus bulletin boards

## Why This Project Stands Out

CampusLF is more than a lost-and-found form. It is a campus operations platform with:

- A polished glassmorphic UI system
- Real-time collaboration and analytics
- Database-grounded AI search
- Secure, production-oriented backend architecture
- A clean monorepo layout that is easy to extend

## License

No license has been declared yet. Add one before publishing publicly.
