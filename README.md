# SkillBridge — Peer-to-Peer Skill Exchange Platform

SkillBridge is a full-stack MERN application where users can act flexibly as **both students and teachers**—listing skills they can teach, discovering peers, sending skill-exchange requests, scheduling sessions without double-booking, chatting in real time via Socket.IO, exchanging reviews, and moderating the platform via a dedicated Admin Console.

## Tech Stack

**Frontend**
- React 19 + Vite 8
- Tailwind CSS v4 (`@tailwindcss/vite`)
- React Router DOM v7
- Axios (with interceptors & auth cookies/JWT)
- Context API (`AuthContext` for session, Socket.IO, online presence, live unread notifications)
- React Hook Form + Zod validation
- Lucide React icons, Recharts analytics, Sonner toasts
- Socket.IO Client, `@react-oauth/google`

**Backend**
- Node.js + Express 5
- MongoDB + Mongoose 9 (12 normalized collections with indexes & references)
- JWT authentication (Bearer header + HttpOnly cookie)
- bcryptjs password & OTP hashing
- Nodemailer email verification & password reset OTP (with 5-min expiry, cooldown & attempt limits)
- Socket.IO real-time messaging, typing indicators, online status, read receipts & notifications
- Multer + Cloudinary (with automatic local `/uploads` dev fallback)
- `google-auth-library` backend Google ID token verification
- Helmet, CORS allowlist, `express-rate-limit`, Zod request validation

## Project Structure

```text
Skill-exchange-platform/
├── backend/
│   ├── config/          # MongoDB, Nodemailer, Cloudinary setup
│   ├── controllers/     # Auth, User, Skill, Request, Session, Chat, Notification, Review, Report, Admin
│   ├── middleware/      # JWT auth, role checks, Multer uploads, rate limiters, error handler
│   ├── models/          # 12 Mongoose schemas (User, Skill, SkillCategory, OTP, ExchangeRequest, Session, Conversation, Message, Notification, Review, Report, Bookmark)
│   ├── routes/          # Modular REST routers
│   ├── services/        # Email, Notifications (Socket.IO), Recommendations, Uploads
│   ├── sockets/         # Socket.IO handlers with JWT auth
│   ├── scripts/         # Seed script (categories + admin account only)
│   ├── utils/           # ApiError, asyncHandler, OTP/JWT helpers, Zod validators, profile completion
│   ├── server.js
│   └── .env.example
└── frontend/
    ├── src/
    │   ├── assets/
    │   ├── components/  # common/, layout/, auth/, skills/, requests/
    │   ├── context/     # AuthContext (auth + Socket.IO)
    │   ├── pages/       # Landing, auth/, student/, teacher/, admin/, shared/
    │   ├── routes/      # ProtectedRoute, RoleRoute
    │   ├── services/    # Axios API clients
    │   ├── utils/       # Formatters & constants
    │   ├── App.jsx
    │   └── main.jsx
    ├── vite.config.js
    └── .env.example
```

## Quick Start

### 1. Prerequisites
- **Node.js** 18+ (tested on v24.12.0)
- **MongoDB** running locally (`mongodb://127.0.0.1:27017`) or MongoDB Atlas URI

### 2. Configure Environment Variables

**Backend** (`backend/.env` — copy from `backend/.env.example`):
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGODB_URI=mongodb://127.0.0.1:27017/skill_exchange
JWT_SECRET=replace_with_a_long_random_secret_string
JWT_EXPIRES_IN=7d

# Optional Gmail App Password (in development without SMTP, OTPs log to backend console)
EMAIL_SERVICE=gmail
EMAIL_USER=
EMAIL_PASSWORD=
EMAIL_FROM=SkillBridge <no-reply@skillbridge.app>

# Optional Cloudinary (falls back to backend/uploads in local development)
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

# Optional Google OAuth Web Client ID
GOOGLE_CLIENT_ID=

# Seeded Admin account
ADMIN_EMAIL=admin@skillbridge.local
ADMIN_PASSWORD=ChangeMe!Admin123
```

**Frontend** (`frontend/.env` — copy from `frontend/.env.example`):
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
VITE_GOOGLE_CLIENT_ID=
```

### 3. Install Dependencies

```bash
cd backend && npm install
cd ../frontend && npm install
```

### 4. Seed Categories & Admin Account

The seed script creates the **16 default skill categories** and a single **Administrator** account (no fake users or fabricated activity):

```bash
cd backend
npm run seed
```

### 5. Run Both Servers

Terminal 1 — Backend:
```bash
cd backend
npm run dev
```

Terminal 2 — Frontend:
```bash
cd frontend
npm run dev
```

Open `http://localhost:5173` in your browser. Backend API health check is at `http://localhost:5000/api/health`.

## Key Features & API Endpoints

| Module | Base Path | Highlights |
| --- | --- | --- |
| Auth | `/api/auth` | Register, 6-digit hashed OTP verify/resend (5-min expiry, 60s cooldown, 5-attempt cap), login, Google OAuth token verify, forgot/reset password, logout, `/me` |
| Users | `/api/users` | Profile editing, avatar upload, browse teachers, rule-based recommendations, student & teacher dashboards with real DB aggregations |
| Skills | `/api/skills` | Categories, CRUD listings, portfolio image uploads, full search/filter/sort/pagination, bookmarks |
| Requests | `/api/requests` | Send swap or learning requests, duplicate prevention, accept/reject/cancel (auto-schedules session & creates chat thread on accept) |
| Sessions | `/api/sessions` | Overlap conflict detection, reschedule, cancel, mark complete (updates exchange points & stats) |
| Chat | `/api/chat` | Authorized 1-to-1 conversations, REST fallback + Socket.IO real-time messaging, typing indicators, online status, read receipts |
| Notifications | `/api/notifications` | Real-time Socket.IO bell alerts, mark read, mark all read, delete |
| Reviews | `/api/reviews` | 1–5 star ratings after completed sessions, duplicate prevention, live rating recomputation |
| Reports | `/api/reports` | Flag users or listings for moderation |
| Admin | `/api/admin` | Role-protected overview analytics, user search/suspend/delete, skill moderation, category management, report resolution |

## Security Highlights
- Never trusts a client-supplied role during registration (`role` is always `"user"`).
- Passwords hashed with `bcryptjs` (salt rounds: 12); OTP codes hashed before storage with MongoDB TTL auto-cleanup.
- Google credentials verified server-side via `OAuth2Client.verifyIdToken()`.
- Strict ownership checks on skill edits, request responses, session actions, reviews, and chat participants.
- `helmet`, explicit CORS allowlist, `express-rate-limit`, Zod payload validation, and sanitized Multer image uploads.
