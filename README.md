# EduTrack – Student Performance Prediction Platform

EduTrack is a **PERN (PostgreSQL, Express, React, Node.js)** application that predicts student success, lets teachers monitor performance, and provides interactive tools for students.

## Features

- **ML-based Prediction**
  - Linear-regression style model using:
    - Attendance (40%)
    - Study hours (30%)
    - Internal test scores (30%)
  - Returns a success probability (0–100%) and stores each prediction in PostgreSQL.

- **Teacher Monitoring**
  - Capture `studentName`, `teacherName`, and qualitative `feedback` with each prediction.
  - Class monitoring table with recent predictions and inline feedback editing.

- **Dashboards & Visualizations**
  - Subject-wise marks bar chart (Recharts).
  - Circular progress chart for overall attendance.
  - Track Status: **On Track / Needs Improvement / At Risk** derived from success probability.

- **Student Experience**
  - Quick prediction form with validation.
  - Reminders sidebar for upcoming assignments.
  - Quick Quiz (3 MCQs) with instant scoring.

- **Teacher Portal**
  - Post announcements for Lectures, Workshops, Assignments, or General updates.
  - Announcements automatically appear in the **Events & Announcements** feed for students.

- **Top Navigation & Roles**
  - Sticky top bar with **EduTrack** logo.
  - Nav links: Dashboard, Quizzes, Events.
  - Role switcher: **Student / Teacher** (used mainly for Teacher Portal context).

## Tech Stack

- **Frontend**: React + Vite, Tailwind CSS, Recharts
- **Backend**: Node.js, Express
- **Database**: PostgreSQL (Dockerized)
- **Orchestration**: Docker Compose

## Running Locally (One Click)

1. Make sure **Docker Desktop** is installed and running.
2. In Windows Explorer, navigate to the project root (where `RUN_LOCAL.bat` is located).
3. **Double-click** `RUN_LOCAL.bat`.

The script will:

- Stop any existing project containers.
- Rebuild images (backend, frontend, db) and start them with Docker Compose.
- Open the app in your default browser at `http://localhost:3000`.

## Services & Ports

- **Frontend**: `http://localhost:3000`
- **Backend API**: exposed on host port **5001** (container port 5000)
- **PostgreSQL**: host port **5433** → container port 5432

All configuration is defined in `docker-compose.yml` and `docker/init/init.sql`.

## Key Endpoints (Backend)

- `POST /api/predict`
  - Body: `{ studentName, teacherName, attendance, studyHours, internalScore }`
  - Saves prediction + metadata and returns the created record.

- `GET /api/history`
  - Returns the latest 50 predictions (for class monitoring table).

- `POST /api/predictions/:id/feedback`
  - Updates `feedback` for an existing prediction.

- `GET /api/events`
  - Returns recent events/announcements for the Events feed and Reminders sidebar.

- `POST /api/teacher/announcements`
  - Creates a teacher announcement and a corresponding event record.

## Project Structure (High Level)

- `backend/`
  - `server.js` – Express app and API routes.
  - `predictionEngine.js` – Linear regression style scoring logic.
  - `db.js` – PostgreSQL connection via `pg`.
  - `Dockerfile` – Backend service image.

- `frontend/`
  - `src/App.jsx` – Main EduTrack dashboard UI.
  - `src/main.jsx`, `src/index.css` – React entry & Tailwind styles.
  - `Dockerfile` – Frontend service image (Vite dev server in container).

- `docker/`
  - `init/init.sql` – DB schema for predictions, events, announcements, quizzes.

- `docker-compose.yml` – Orchestrates db, backend, frontend.
- `RUN_LOCAL.bat` – One-click local runner for Windows.

## Notes

- Designed mobile-friendly and responsive with a **deep blue / dark slate** theme.
- All data is for demo / educational purposes and should not be treated as real academic advice.

