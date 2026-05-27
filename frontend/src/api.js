// src/api.js
// Central file for all API calls — keeps components clean

const BASE = `${import.meta.env.VITE_API_URL || "http://localhost:8000"}/api`;

export const api = {
  getExams: () =>
    fetch(`${BASE}/exams`).then(r => r.json()),

  getSubjects: (examId) =>
    fetch(`${BASE}/exams/${examId}/subjects`).then(r => r.json()),

  getChapters: (subjectId) =>
    fetch(`${BASE}/subjects/${subjectId}/chapters`).then(r => r.json()),

  startQuiz: (chapterId, userId, examId, subjectId) =>
    fetch(`${BASE}/quiz/start?chapter_id=${chapterId}&user_id=${userId}&exam_id=${examId}&subject_id=${subjectId}`, {
      method: "POST"
    }).then(r => r.json()),

  getQuestion: (sessionId, questionNumber) =>
    fetch(`${BASE}/quiz/${sessionId}/question/${questionNumber}`).then(r => r.json()),

  submitAnswer: (payload) =>
    fetch(`${BASE}/quiz/answer`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    }).then(r => r.json()),

  completeQuiz: (sessionId) =>
    fetch(`${BASE}/quiz/${sessionId}/complete`, { method: "POST" }).then(r => r.json()),

  getAnalyticsSummary: () =>
    fetch(`${BASE}/analytics/summary`).then(r => r.json()),

  getDailyActiveUsers: () =>
    fetch(`${BASE}/analytics/daily-active-users`).then(r => r.json()),

  getWeeklyActiveUsers: () =>
    fetch(`${BASE}/analytics/weekly-active-users`).then(r => r.json()),

  getAvgResponseTime: () =>
    fetch(`${BASE}/analytics/average-response-time`).then(r => r.json()),

  getPeakHours: () =>
    fetch(`${BASE}/analytics/peak-hours`).then(r => r.json()),

  getCompletionRate: () =>
    fetch(`${BASE}/analytics/completion-rate`).then(r => r.json()),

  getDropoffAnalysis: () =>
    fetch(`${BASE}/analytics/dropoff-analysis`).then(r => r.json()),
};