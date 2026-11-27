# ResumeIQ — AI-Powered Resume Analyzer

A full-stack web application that helps students optimize their resumes and enables recruiters to screen candidates at scale using ATS (Applicant Tracking System) simulation and TF-IDF semantic scoring.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation & Setup](#installation--setup)
- [Environment Variables](#environment-variables)
- [Running the App](#running-the-app)
- [API Reference](#api-reference)
- [Student Features](#student-features)
- [Recruiter Features](#recruiter-features)
- [Scoring Algorithm](#scoring-algorithm)
- [Screenshots](#screenshots)

---

## Features

### Student
- **Personal Resume Dashboard** — Upload, store, and manage your primary resume with instant ATS-readiness scoring
- **Real-time Extraction Feedback** — See exactly what data (name, email, phone, experience, education, skills) was parsed from your resume, with a pass/fail checklist
- **Interactive Resume Editor** — Edit your extracted resume text in the browser with live skill detection that updates as you type
- **ATS Score Simulator** — Paste any job description to get a Match Score, Keyword Score, and Semantic Similarity score
- **Gap Analysis** — Detailed view of missing skills, experience gaps, and missing resume sections
- **How to Fix** — For every missing skill, free YouTube tutorials and course documentation links are provided
- **Simulation History & Export** — Full log of all past simulations with sort/filter controls; export to enriched CSV (13 columns including verdict, experience gap, missing sections)

### Recruiter
- Create and manage job descriptions with required skills and experience levels
- Upload a ZIP of resumes for batch screening (up to 50MB, unlimited resumes)
- Ranked results with TF-IDF semantic scoring + keyword matching per candidate
- Export batch results as Excel or PDF reports
- Send bulk result emails to candidates via SMTP
- Analytics dashboard with average scores by batch and skill demand heatmap

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS, Chart.js, Lucide Icons |
| Backend | Node.js, Express 4 |
| Database | MongoDB (Mongoose ODM) |
| Auth | JWT (7-day tokens), bcryptjs |
| File Handling | Multer, pdf-parse, Mammoth (DOCX), adm-zip |
| Scoring | TF-IDF cosine similarity + keyword matching |
| Email | Nodemailer (SMTP) |
| Export | jsPDF, ExcelJS, pdfkit |

---

## Project Structure

```
Resume_Analyzer/
├── package.json              # Root — runs client + server concurrently
├── client/                   # React + Vite frontend
│   ├── src/
│   │   ├── App.jsx           # Route definitions
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── services/
│   │   │   └── api.js        # Axios instance with JWT interceptors
│   │   ├── components/
│   │   │   ├── Navbar.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── ScoreRing.jsx
│   │   │   ├── SkillCloud.jsx
│   │   │   ├── SkillRadar.jsx
│   │   │   └── CompareModal.jsx
│   │   └── pages/
│   │       ├── Home.jsx
│   │       ├── Login.jsx
│   │       ├── Register.jsx
│   │       ├── student/
│   │       │   ├── Dashboard.jsx        # Resume management + ATS readiness
│   │       │   ├── ResumeEditor.jsx     # Live text editor with skill detection
│   │       │   ├── ATSSimulator.jsx     # Score simulator with gap analysis
│   │       │   └── SimulationHistory.jsx
│   │       └── recruiter/
│   │           ├── Dashboard.jsx
│   │           ├── NewScreening.jsx
│   │           └── BatchResults.jsx
└── server/                   # Express + MongoDB backend
    ├── server.js
    ├── config/
    │   └── db.js
    ├── middleware/
    │   └── auth.js           # JWT verification + role authorization
    ├── models/
    │   ├── User.js
    │   ├── Simulation.js
    │   ├── Job.js
    │   └── Batch.js
    ├── routes/
    │   ├── auth.js
    │   ├── student.js
    │   └── recruiter.js
    └── utils/
        ├── resumeParser.js   # PDF/DOCX/TXT extraction + skill detection
        ├── scorer.js         # TF-IDF scoring, gap analysis, learning resources
        └── emailService.js
```

---

## Prerequisites

- **Node.js** v18+
- **MongoDB** running locally on port `27017`
  *(or provide a MongoDB Atlas connection string in `.env`)*
- **npm** v9+

---

## Installation & Setup

**1. Clone the repository**

```bash
git clone <repository-url>
cd Resume_Analyzer
```

**2. Install all dependencies at once**

```bash
npm run install-all
```

This installs dependencies in the root, `client/`, and `server/` directories.

**3. Configure environment variables**

Create `server/.env` (see [Environment Variables](#environment-variables) below).

---

## Environment Variables

Create a file at `server/.env`:

```env
# MongoDB
MONGODB_URI=mongodb://localhost:27017/Resume_analyzer

# JWT
JWT_SECRET=your_super_secret_key_here

# Server
PORT=5000

# Email (optional — required for bulk email feature)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your@email.com
EMAIL_PASS=your_app_password
```

> For Gmail, use an [App Password](https://support.google.com/accounts/answer/185833) rather than your main account password.

---

## Running the App

**Development (client + server together):**

```bash
npm run dev
```

This starts:
- Backend API at `http://localhost:5000`
- React dev server at `http://localhost:5173`

Vite proxies all `/api` requests to the backend automatically.

**Run separately:**

```bash
npm run server   # backend only
npm run client   # frontend only
```

---

## API Reference

### Auth — `/api/auth`

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/register` | — | Register (student or recruiter) |
| POST | `/login` | — | Login, returns JWT |
| GET | `/me` | JWT | Get current user |

### Student — `/api/student`

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/resume` | JWT | Upload resume (PDF/DOCX/TXT) |
| GET | `/resume` | JWT | Get resume text + full parsed data |
| PUT | `/resume` | JWT | Update resume text, re-extract skills |
| DELETE | `/resume` | JWT | Delete resume and clear parsed data |
| POST | `/simulate` | JWT | Run ATS simulation against a JD |
| GET | `/simulations` | JWT | List all past simulations |
| GET | `/simulations/:id` | JWT | Get single simulation detail |
| GET | `/stats` | JWT | Dashboard statistics |

### Recruiter — `/api/recruiter`

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/jobs` | JWT | Create job description |
| GET | `/jobs` | JWT | List jobs |
| POST | `/screen` | JWT | Upload ZIP + run batch screening |
| GET | `/batches` | JWT | List all batches |
| GET | `/batches/:id` | JWT | Batch results with ranked candidates |
| GET | `/batches/:id/export/excel` | JWT | Download Excel report |
| GET | `/batches/:id/export/pdf` | JWT | Download PDF report |
| POST | `/email` | JWT | Send bulk result emails |
| GET | `/analytics` | JWT | Recruiter analytics |

---

## Student Features

### Resume Dashboard (`/student`)

- Drag-and-drop / click to upload (PDF, DOCX, TXT — max 10 MB)
- Parsed data displayed immediately: name, email, phone, years of experience, education level
- **ATS Readiness Score** (0–6) with color-coded progress bar and per-field pass/fail checklist
- Click the readiness bar to toggle the full extraction details panel
- Re-upload, delete, or open the Resume Editor from the dashboard

### Resume Editor (`/student/editor`)

- Edit/Preview mode toggle
- **Live skill extraction** — detected skills update as you type (300ms debounce)
- Diff panel: "New Skills Added" (green) and "Skills Removed" (red) vs last saved version
- Unsaved changes indicator with discard option
- Upload a new file directly from the editor to replace the text content
- Character and word count display
- Optimization tips sidebar

### ATS Simulator (`/student/simulate`)

Fill in the job title, paste the full job description, and optionally list required skills and years of experience. Click **Run ATS Simulation** to get:

**Overview Tab**
- Verdict banner (Strong / Moderate / Weak / Poor) with plain-language explanation
- Three score rings: ATS Score, Keyword Match, Semantic Similarity
- What's Working (green) and What Needs Work (red) panels

**Gap Analysis Tab**
- Experience Gap: required vs found, with year difference
- Missing Required Skills with count
- Missing Resume Sections (Contact Info, Education, Experience, Skills, Projects)

**How to Fix Tab**
- One card per missing skill
- Each card links to a **free YouTube tutorial** and **official docs / free course**
- Redirect prompt to update resume then re-simulate

**Suggestions Tab**
- Numbered, targeted suggestions based on score thresholds

### Simulation History (`/student/history`)

- Summary stats: total runs, average score, best score, overall trend
- Low-score nudge banner when latest score < 50
- Sort by newest / oldest / score high-low
- Filter by verdict (Strong / Moderate / Weak / Poor)
- Expand any row to see score rings, strengths, weaknesses, experience gap, skills cloud, learning resources, and suggestions
- Quick-action buttons: **Update Resume** and **Re-run Simulation**
- **Export CSV** — 13-column enriched export including verdict, experience gap details, and missing sections

---

## Recruiter Features

- Create jobs with title, company, description, required skills, and experience level
- Upload a ZIP of resumes — each file is parsed and scored against the selected job
- Batch results page with ranked candidates, score breakdown, matched/missing skills
- Compare two candidates side-by-side via `CompareModal`
- Preview individual resumes in the browser
- Export full batch as **Excel** or **PDF** report
- Send emails to selected candidates with result details

---

## Scoring Algorithm

Every simulation and batch screening uses the same two-component scoring engine (`server/utils/scorer.js`):

```
Total ATS Score = 0.6 × Keyword Score + 0.4 × Semantic Score
```

**Keyword Score (60%)**
Percentage of the job's `requiredSkills` array that were found in the resume's extracted skills (fuzzy substring matching).

**Semantic Score (40%)**
TF-IDF cosine similarity between the resume text and the full job description. This rewards resumes that naturally use the same language and context as the job posting, beyond just listing keywords.

**Detailed Feedback**
- Overall verdict classification (strong ≥ 75, moderate ≥ 50, weak ≥ 30, poor < 30)
- Experience gap: parses "X years of experience" from both the JD and the resume
- Section gap detection: checks for standard resume headings
- Missing skills with free learning resource links (60+ skills mapped)

---

## Supported Resume Formats

| Format | Parser |
|---|---|
| `.pdf` | pdf-parse |
| `.docx` | mammoth |
| `.txt` | raw string |

Resume files are stored in `server/uploads/student/` under `<userId>-<timestamp>.<ext>`.
