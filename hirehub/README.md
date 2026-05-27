# HireHub Nepal 🇳🇵

**Nepal's smartest job recruitment and career support platform.**

AI-powered job matching, resume scoring, video introductions, verified employers, and real-time notifications — built for Nepal's job market.

---

## 📁 Project Structure

```
hirehub/
├── backend/          # Node.js + Express REST API
│   ├── controllers/  # Business logic
│   ├── middleware/   # Auth, error handling
│   ├── models/       # Mongoose schemas
│   ├── routes/       # API route definitions
│   ├── server.js     # Entry point
│   └── .env.example  # Environment config template
└── frontend/         # React.js application
    ├── public/       # Static assets
    └── src/
        ├── components/layout/  # Navbar
        ├── context/            # Auth state (useAuth, api axios)
        ├── pages/              # All route pages
        ├── styles/             # Global CSS design system
        └── App.jsx             # Router + guards
```

---

## 🚀 Quick Start

### 1. Backend Setup

```bash
cd hirehub/backend
cp .env.example .env
# Fill in MONGO_URI, JWT_SECRET, CLOUDINARY_* in .env
npm install
npm run dev   # Starts on http://localhost:5000
```

### 2. Frontend Setup

```bash
cd hirehub/frontend
cp .env.example .env
# Set REACT_APP_API_URL=http://localhost:5000/api
npm install
npm start     # Starts on http://localhost:3000
```

---

## ⚙️ Environment Variables

### Backend (`.env`)
| Variable | Description |
|---|---|
| `PORT` | Server port (default 5000) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret key for access tokens |
| `JWT_EXPIRE` | Access token expiry (e.g. `7d`) |
| `JWT_REFRESH_SECRET` | Secret for refresh tokens |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `CLIENT_URL` | Frontend URL (for CORS) |
| `SMTP_HOST/PORT/USER/PASS` | Email config for password reset |

---

## 🔑 User Roles

| Role | Access |
|---|---|
| **Job Seeker** | Browse/apply jobs, manage profile, view application status |
| **Employer** | Post jobs (after verification), manage applicants, update pipeline |
| **Admin** | Verify employers, approve/reject jobs, view platform stats |

---

## 📡 API Reference

### Auth
| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | Register job seeker or employer |
| POST | `/api/auth/login` | Login and get tokens |
| POST | `/api/auth/refresh` | Refresh access token |
| GET  | `/api/auth/me` | Get current user |
| POST | `/api/auth/logout` | Invalidate refresh token |
| POST | `/api/auth/forgot-password` | Send reset email |
| PUT  | `/api/auth/reset-password/:token` | Reset password |

### Jobs
| Method | Route | Description |
|---|---|---|
| GET  | `/api/jobs` | List approved jobs (with filters) |
| GET  | `/api/jobs/:id` | Single job detail |
| GET  | `/api/jobs/recommended` | Personalized recommendations (seeker) |
| GET  | `/api/jobs/my-listings` | Employer's own listings |
| POST | `/api/jobs` | Post job (employer, verified) |
| PUT  | `/api/jobs/:id` | Update job (employer) |
| DELETE | `/api/jobs/:id` | Close/delete job |

### Applications
| Method | Route | Description |
|---|---|---|
| POST | `/api/applications/:jobId` | Apply to a job (seeker) |
| GET  | `/api/applications/my` | Get seeker's applications |
| GET  | `/api/applications/job/:jobId` | Get applicants for job (employer) |
| PUT  | `/api/applications/:id/status` | Update status (employer) |
| PUT  | `/api/applications/:id/note` | Add private note (employer) |

### Seeker
| Method | Route | Description |
|---|---|---|
| GET  | `/api/seeker/profile` | Get profile |
| PUT  | `/api/seeker/profile` | Update profile |
| POST | `/api/seeker/score-resume` | Analyze & score resume |
| POST | `/api/seeker/saved-jobs/:jobId` | Toggle save a job |
| POST | `/api/seeker/search-history` | Track search for recommendations |

### Admin
| Method | Route | Description |
|---|---|---|
| GET  | `/api/admin/stats` | Platform statistics |
| GET  | `/api/admin/employers/pending` | Pending employer verifications |
| PUT  | `/api/admin/employers/:userId/verify` | Approve/reject employer |
| GET  | `/api/admin/jobs/pending` | Jobs awaiting approval |
| PUT  | `/api/admin/jobs/:id/review` | Approve/reject job listing |
| GET  | `/api/admin/users` | All users |
| PUT  | `/api/admin/users/:id/ban` | Ban/unban user |

---

## 🖥️ Frontend Pages

| Route | Component | Access |
|---|---|---|
| `/` | LandingPage | Public |
| `/jobs` | JobsPage | Public |
| `/jobs/:id` | JobDetailPage | Public |
| `/login` | LoginPage | Guest only |
| `/register` | RegisterPage | Guest only |
| `/seeker/dashboard` | SeekerDashboard | Job Seeker |
| `/seeker/profile` | SeekerProfilePage | Job Seeker |
| `/seeker/applications` | SeekerApplicationsPage | Job Seeker |
| `/employer/dashboard` | EmployerDashboard | Employer |
| `/employer/profile` | EmployerProfilePage | Employer |
| `/employer/applications/:jobId` | EmployerApplicantsPage | Employer |
| `/admin/dashboard` | AdminDashboard | Admin |
| `/notifications` | NotificationsPage | Authenticated |

---

## 🔐 Security Features

- bcrypt password hashing (12 rounds)
- JWT access + refresh token rotation
- Role-based access control (RBAC) on all routes
- Rate limiting: 100 req/15min per IP
- Helmet.js HTTP security headers
- XSS input sanitization
- CORS restricted to frontend origin

---

## 🤖 AI Features

### Resume Scorer (mock implementation)
- Analyzes profile completeness: skills count, bio, qualifications, experience
- Returns a score 0–100 with actionable feedback
- **To integrate real AI:** Replace `controllers/seekerController.js > scoreResume` with calls to an LLM API or Python microservice

### Job Recommendation Engine
- Matches jobs based on: seeker's skills array, category/interests, experience level, recent search history
- Uses MongoDB `$or` query across all match dimensions
- Located in `controllers/jobsController.js > getRecommendedJobs`

---

## 🧪 Demo Accounts (seed in DB)

After seeding, use these to test:
```
Job Seeker:  seeker@demo.com  / demo123
Employer:    employer@demo.com / demo123  (pre-verified)
Admin:       admin@demo.com   / demo123
```

---

## 🗂️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router v6, Axios |
| Styling | Custom CSS (Sora + DM Sans) |
| Backend | Node.js, Express.js |
| Database | MongoDB + Mongoose |
| Auth | JWT (access + refresh tokens) |
| Storage | Cloudinary |
| Security | Helmet, xss-clean, express-rate-limit |
| Notifications | React-hot-toast + polling |

---

*Built as a university project for Nepal's job market. © 2025 HireHub Nepal.*
