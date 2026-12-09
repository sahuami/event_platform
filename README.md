# EventDesk — Event Management & Registration Platform

Full-stack multi-tenant event management and registration platform built for organizations to create events, design custom landing pages without writing code, configure dynamic registration forms, manage free ticket categories and capacity, and export participant data.

---

## Tech Stack & Design Rationale

| Layer | Choice | Why |
| --- | --- | --- |
| **Frontend** | React 18, TypeScript, Vite, shadcn/ui (Radix UI), Tailwind CSS, Sonner | Lightweight, customizable UI primitives with strict TypeScript contracts, accessible Radix dialogs/tabs/selects, and responsive Tailwind layouts without heavy component-library bloat. |
| **Builder & Charts** | `@dnd-kit/core`, `@dnd-kit/sortable`, `recharts`, `qrcode` | Smooth drag-and-drop reordering for landing sections and form fields (alongside keyboard-friendly up/down controls), registration trend charts, and downloadable QR entry passes. |
| **Backend** | Node.js, Express, Joi, Multer, Nodemailer | Lightweight REST API with clear `routes → controllers → services` separation, schema validation with Joi, local image/document uploads via Multer, and transactional emails via Nodemailer. |
| **Database** | MySQL 8 (`mysql2/promise`) | Relational integrity across organizations, events, ticket categories, and registrations, with row-level locking (`SELECT ... FOR UPDATE`) inside transactions to prevent overselling seats during concurrent registrations, plus native `JSON` columns for flexible landing page blocks and dynamic form responses. |

---

## Database Schema & ER Diagram

```mermaid
erDiagram
  organizations ||--o{ events : owns
  events ||--|| event_landing_pages : configures
  events ||--o{ event_form_fields : defines
  events ||--o{ ticket_categories : offers
  events ||--o{ registrations : receives
  ticket_categories ||--o{ registrations : categorizes
  events ||--o{ event_reports : receives
  admins {
    int id PK
    string name
    string email
    string password_hash
  }
  organizations {
    int id PK
    string name
    string slug UK
    string email UK
    string phone
    string logo_url
    text description
    boolean is_active
  }
  events {
    int id PK
    int organization_id FK
    string title
    string slug UK
    string category
    enum event_mode
    date event_date
    time start_time
    time end_time
    int max_capacity
    datetime registration_start
    datetime registration_end
    enum status
  }
  event_landing_pages {
    int id PK
    int event_id FK
    enum template_id
    string headline
    json highlights
    json theme_config
    json sections
  }
  event_form_fields {
    int id PK
    int event_id FK
    string field_key
    string label
    enum field_type
    boolean is_required
    json options
    json validation_rules
    int sort_order
  }
  ticket_categories {
    int id PK
    int event_id FK
    string name
    int quantity
    int sold_count
  }
  registrations {
    int id PK
    string registration_code UK
    int event_id FK
    int ticket_category_id FK
    string participant_name
    string participant_email
    string participant_phone
    json form_responses
  }
```

---

## Local Setup

### Prerequisites
- Node.js 18+ (tested with Node 26 / npm 11)
- MySQL 8.0+ (or MariaDB 10.6+) running locally

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
# Update DB_HOST, DB_USER, DB_PASSWORD, DB_NAME, JWT_SECRET, ADMIN_JWT_SECRET in .env

npm install
npm run db:init   # Creates the database & tables from src/config/schema.sql
npm run db:seed   # Seeds demo organizations, events, tickets, registrations, and admin user
npm run dev       # Starts API on http://localhost:5000
```

> **Email notes:** Leave `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASS` blank in `.env` for local development—the server automatically falls back to a Nodemailer Ethereal sandbox inbox and returns/logs a preview URL after registration. Set Gmail SMTP / Resend / Mailtrap credentials in `.env` for live email delivery.

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env
# Ensure VITE_API_BASE_URL=http://localhost:5000

npm install
npm run dev       # Starts Vite dev server on http://localhost:5173
```

### 3. Running Backend Tests
```bash
cd backend
npm test
```

---

## Test Credentials (Seeded)

- **Organization 1 (Primary Demo):**
  - Email: `org@techsphere.dev`
  - Password: `Org@1234`
  - Public Published Event URL: `/event/devsummit-2026`
- **Organization 2 (For verifying tenant isolation):**
  - Email: `hello@designcraft.in`
  - Password: `Design@123`
- **Platform Admin (Bonus Panel):**
  - Login URL: `/admin/login`
  - Email: `admin@eventdesk.local`
  - Password: `Admin@123`

---

## Features Implemented

### Core Modules (1–9)
1. **Organization Auth & Multi-Tenant Isolation:** Sign-up with logo upload, bcrypt password hashing, JWT auth, profile editing, and strict server-side `organization_id` checks on every event/registration route.
2. **Organization Dashboard:** Summary metrics (total events, active published events, total registrations), Upcoming vs. Past events tabs, recent registrations table, and quick create CTA.
3. **Event Creation & Media:** Complete event basics, online/offline mode, custom URL slug editing, banner & logo uploads, plus multiple gallery images and promo video URL.
4. **Landing Page Builder:** 3 templates (`Modern`, `Editorial`, `Minimal`), custom headline/subheadline/highlights/banner, color & font customization, all 7 section types (`About`, `Schedule`, `Speakers`, `Sponsors`, `Venue`, `FAQs`, `Contact`), add/remove/toggle, up/down + drag-and-drop reordering, and live split + full-screen preview before publishing.
5. **Dynamic Registration Form Builder:** 10 field types (`short_text`, `long_text`, `email`, `phone`, `number`, `dropdown`, `radio`, `checkbox`, `date`, `file`), quick-add presets, mandatory/optional flags, custom options, length/range rules, and both client + server validation.
6. **Ticket Categories & Capacity:** Multiple free ticket categories per event, per-category seat caps, overall event `max_capacity`, registration start/end date windows, live remaining seat counts, and atomic MySQL row locking on submit so registrations close automatically when seats run out or deadlines pass.
7. **Publishing & Public Link:** Shareable `/event/:slug` URLs accessible without login; publish, unpublish (draft), close registrations, cancel, or delete.
8. **Participant Registration:** Saves all dynamic fields, generates unique registration ID (`REG-YYYY-XXXXXX`), displays confirmation summary, and sends confirmation email.
9. **Event Management Dashboard:** Per-event capacity & ticket breakdown, search by name/email/phone/code, filter by ticket category & date range, participant details drawer, and UTF-8 CSV export (with proper escaping).

### Bonus Features Implemented
- **Platform Admin Panel (`/admin/login` & `/admin`):** Separate admin auth, platform-wide stats, activate/deactivate organizations, and review/take down reported events.
- **QR Ticket Pass:** Interactive entry pass modal with scannable QR code and one-click PNG ticket download (`qrcode`).
- **3 Landing Page Templates** (`modern`, `editorial`, `minimal`) + **Drag-and-Drop Reordering** (`@dnd-kit`).
- **Registrations-Over-Time Chart** (`recharts`).
- **File Upload Field Type** in dynamic registration forms.
- **API Integration Tests** (`backend/tests/api.test.js` using `node:test`).

---

## Assumptions & Notes
- All events and ticket categories are free; no payment gateway is integrated.
- Uploaded files (logos, banners, speaker photos, participant attachments) are stored locally under `backend/uploads/` and served via `/uploads`. For cloud production deployments (e.g. Render/Vercel), replace Multer disk storage with S3 or Cloudinary so files persist across ephemeral container restarts.
- If a dynamic form does not explicitly include an email field, `participant_email` is still required by the server so confirmation emails and participant lookups remain reliable.
