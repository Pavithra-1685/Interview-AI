# Interview-AI

Interview-AI is a full-stack interview preparation app built with **React + Vite** on the frontend, **Express + MongoDB** on the backend, and **Google Gemini (`@google/genai`)** for AI analysis and feedback.

## Features

- **Authentication**: Register, login, logout (HTTP-only JWT cookie with MongoDB TTL token blacklisting), and protected profile retrieval.
- **Custom Interview Plans**: Paste a job description and upload a resume (`PDF`, `DOCX`, `DOC`, `TXT`, `RTF`, or `ODT`, up to 10 MB) or add a self-description to generate:
  - Role title, match score (`0–100`), and skill gaps (`low` / `medium` / `high`)
  - Technical & behavioral interview questions with interviewer intention and model answers
  - Day-wise preparation roadmap
- **Fast vs. Detailed AI Modes**: Default **Fast** mode (`gemini-3.5-flash-lite`, ~3–4s) or **Detailed** mode (`gemini-3.5-flash`).
- **Interactive Practice & Feedback**: Draft answers inside any question card and receive AI feedback (score, summary, strengths, improvements).
- **Roadmap Progress Tracking**: Check off preparation tasks with persisted completion state and a progress bar.
- **Tailored Resume Preview & PDF**: Generates sanitized, ATS-friendly HTML rendered in an in-app sandboxed preview modal with **Print / Save as PDF**.
- **Plan Management**: Search recent plans by role title, filter by match score, and delete plans with inline confirmation.
- **Security & Performance**: Per-user ownership scoping, ObjectId validation, HTML sanitization via `DOMParser`, rate limiting on auth & AI routes, MongoDB indexes, and lean queries.

## Project Structure

- `backend/` — Express 5 server, MongoDB models, auth/file/rate-limit middleware, and Gemini AI service
- `frontend/` — Vite + React 19 app with React Router, Context API, Axios, and Sass

## Prerequisites

- Node.js (v18 or higher recommended)
- npm
- MongoDB Atlas connection string or local MongoDB instance
- Google Gemini API key (`GOOGLE_GENAI_API_KEY`)

## Environment Variables

### `backend/.env`

Copy `backend/.env.example` to `backend/.env` and fill in your values:

```env
PORT=3000
NODE_ENV=development
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
GOOGLE_GENAI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
FRONTEND_URL=https://your-frontend-app.vercel.app
```

*(If your MongoDB username/password contains special characters like `%`, `@`, `:`, `#`, `/`, or `?`, URL-encode them—e.g. `%` → `%25`.)*

### `frontend/.env`

```env
VITE_API_URL=http://localhost:3000
```

## Installation & Running Locally

From the repository root:

```bash
npm run install:all
```

Start the backend (`http://localhost:3000`) and frontend (`http://localhost:5173`) in separate terminals:

```bash
npm run dev:backend
npm run dev:frontend
```

Build the frontend for production:

```bash
npm run build:frontend
```

## API Endpoints

### Authentication (`/api/auth`)

- `POST /api/auth/register` *(rate-limited)* — Register a new user
- `POST /api/auth/login` *(rate-limited)* — Log in and receive HTTP-only JWT cookie
- `GET /api/auth/logout` — Blacklist current token and clear cookie
- `GET /api/auth/get-me` *(auth)* — Get current logged-in user

### Interviews (`/api/interview`)

- `POST /api/interview/` *(auth, rate-limited, multipart `resume`)* — Generate and save a new interview report (`mode`: `"fast"` | `"detailed"`)
- `GET /api/interview/` *(auth)* — List summary cards for the logged-in user's reports
- `GET /api/interview/report/:interviewId` *(auth)* — Get a full interview report by ID
- `DELETE /api/interview/report/:interviewId` *(auth)* — Delete an interview report owned by the user
- `PATCH /api/interview/report/:interviewId/progress` *(auth)* — Toggle roadmap task completion (`{ taskKey, completed }`)
- `POST /api/interview/report/:interviewId/feedback` *(auth, rate-limited)* — Evaluate a candidate's practice answer with AI
- `POST /api/interview/resume/pdf/:interviewReportId` *(auth, rate-limited)* — Generate tailored resume HTML for preview/PDF print
- `GET /api/interview/test-gemini` *(auth, rate-limited)* — Verify Gemini API connectivity

## Notes

- Authentication uses HTTP-only cookies (`withCredentials: true` on the frontend).
- Keep `backend/.env` and `frontend/.env` private—they are gitignored.
