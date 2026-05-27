# SkillBytes Quiz App 🎯

A WhatsApp-style quiz application built with React, FastAPI and MongoDB Atlas.

## Live Demo

🔗 [Frontend](#) · [API Docs](#)

---

## Features

### Quiz Flow
- Exam → Subject → Chapter → Quiz
- One question at a time with 30-second countdown timer
- Instant answer feedback (green/red) with sound effects
- 🔥 Streak counter with confetti on correct answers
- Auto-submit when timer expires

### Analytics Dashboard
- Daily and Weekly Active Users (area chart)
- Questions Served and Answered
- Average Response Time (line chart)
- Quiz Completion Rate (circular ring)
- Drop-off Analysis (horizontal bar chart)
- Peak Activity Hours (color-coded bar chart)
- CSV export for every chart
- Auto-refresh every 30 seconds

---

## Tech Stack

| Layer     | Technology                  |
|-----------|-----------------------------|
| Frontend  | React + Vite                |
| Backend   | FastAPI (Python)            |
| Database  | MongoDB Atlas               |
| Charts    | Recharts                    |
| Styling   | Custom CSS (WhatsApp theme) |

---

## Project Structure

```
skillbytes-quiz/
├── backend/
│   ├── main.py              # FastAPI entry point
│   ├── database.py          # MongoDB connection
│   ├── models.py            # Pydantic models
│   ├── seed.py              # Dummy data seeder
│   ├── requirements.txt     # Python dependencies
│   └── routes/
│       ├── quiz.py          # Quiz flow endpoints
│       └── analytics.py     # Analytics endpoints
├── frontend/
│   └── src/
│       ├── App.jsx
│       ├── api.js
│       ├── index.css
│       └── components/
│           ├── ExamList.jsx
│           ├── SubjectList.jsx
│           ├── ChapterList.jsx
│           ├── QuizScreen.jsx
│           ├── ResultScreen.jsx
│           └── Dashboard.jsx
├── .env.example             # Environment variable template
├── .gitignore
└── README.md
```

---

## Local Setup

### Prerequisites
- Python 3.10+
- Node.js 18+
- MongoDB Atlas account (free tier works fine)

### 1. Clone the repo

```bash
git clone https://github.com/YOURUSERNAME/skillbytes-quiz.git
cd skillbytes-quiz
```

### 2. Set up environment variables

```bash
# Create backend/.env
MONGO_URL=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority

# Create frontend/.env
VITE_API_URL=http://localhost:8000
```

### 3. Backend

```bash
cd backend
pip install -r requirements.txt
python seed.py
uvicorn main:app --reload --port 8000
```

### 4. Frontend

```bash
cd frontend
npm install
npm run dev
```

Visit **http://localhost:5173** for the app and **http://localhost:8000/docs** for the API.

---

## API Reference

| Method | Endpoint                                  | Description              |
|--------|-------------------------------------------|--------------------------|
| GET    | `/api/exams`                              | List all exams           |
| GET    | `/api/exams/{id}/subjects`                | Subjects for an exam     |
| GET    | `/api/subjects/{id}/chapters`             | Chapters for a subject   |
| POST   | `/api/quiz/start`                         | Start a quiz session     |
| GET    | `/api/quiz/{session_id}/question/{n}`     | Get question N           |
| POST   | `/api/quiz/answer`                        | Submit an answer         |
| POST   | `/api/quiz/{session_id}/complete`         | Complete a session       |
| GET    | `/api/analytics/summary`                  | All key metrics          |
| GET    | `/api/analytics/daily-active-users`       | DAU chart data           |
| GET    | `/api/analytics/weekly-active-users`      | WAU chart data           |
| GET    | `/api/analytics/average-response-time`    | Response time data       |
| GET    | `/api/analytics/peak-hours`               | Peak activity hours      |
| GET    | `/api/analytics/completion-rate`          | Completion rate          |
| GET    | `/api/analytics/dropoff-analysis`         | Drop-off funnel data     |
| GET    | `/api/analytics/avg-questions-per-session`| Avg questions per session|

Full interactive docs available at `/docs` when the backend is running.

---

## Data Model

```
Exam → Subject → Chapter → Questions
                               ↓
                          QuizSession        (tracks each attempt)
                               ↓
                          AnalyticsEvent     (logs every interaction)
                          - shown_at
                          - answered_at
                          - response_duration_ms
                          - selected_index
                          - is_correct
```

Analytics are stored at the **event level**, not pre-aggregated. This means any new metric or query can be added without schema changes.

---

## Deployment

| Service  | Platform       |
|----------|----------------|
| Frontend | Vercel         |
| Backend  | Render         |
| Database | MongoDB Atlas  |

### Deploy Backend on Render
1. New Web Service → connect GitHub repo
2. Root directory: `backend`
3. Build command: `pip install -r requirements.txt`
4. Start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Add environment variable: `MONGO_URL`

### Deploy Frontend on Vercel
1. New Project → import GitHub repo
2. Root directory: `frontend`
3. Framework preset: Vite
4. Add environment variable: `VITE_API_URL` = your Render backend URL

### After deploying — allow all IPs in Atlas
MongoDB Atlas → Network Access → Add IP Address → `0.0.0.0/0`

---

## Design Decisions

- **Event-level analytics** — every question shown and answered is logged as a separate document, enabling flexible future queries
- **Session tracking** — separates started vs completed sessions for accurate drop-off analysis
- **Response duration computed server-side** — more reliable than trusting client timestamps
- **UUID-based IDs** — portable across systems, not tied to MongoDB ObjectId
- **No authentication** — user ID generated once and persisted in localStorage

---

## Screenshots

> Add screenshots here after deployment

---

## Author

Built as part of the SkillBytes Developer Hiring Assessment.