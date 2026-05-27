// src/App.jsx

import { useState, useEffect } from "react";
import ExamList from "./components/ExamList";
import SubjectList from "./components/SubjectList";
import ChapterList from "./components/ChapterList";
import QuizScreen from "./components/QuizScreen";
import ResultScreen from "./components/ResultScreen";
import Dashboard from "./components/Dashboard";
import { v4 as uuidv4 } from "uuid"; // npm install uuid

// SCREENS define what's currently visible
const SCREENS = {
  EXAMS: "exams",
  SUBJECTS: "subjects",
  CHAPTERS: "chapters",
  QUIZ: "quiz",
  RESULT: "result",
  DASHBOARD: "dashboard",
};

export default function App() {
  const [screen, setScreen] = useState(SCREENS.EXAMS);
  const [selectedExam, setSelectedExam] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedChapter, setSelectedChapter] = useState(null);
  const [session, setSession] = useState(null);   // Current quiz session
  const [userId] = useState(() => {
    // Generate a userId once and store it in localStorage so it persists across reloads
    const stored = localStorage.getItem("skillbytes_uid");
    if (stored) return stored;
    const newId = `user_${uuidv4().slice(0, 8)}`;
    localStorage.setItem("skillbytes_uid", newId);
    return newId;
  });

  return (
    <div className="app-container">
      {/* Top navigation bar */}
      <nav className="topbar">
        <div className="topbar-left">
          {screen !== SCREENS.EXAMS && screen !== SCREENS.DASHBOARD && (
            <button className="back-btn" onClick={() => {
              // Navigate back based on current screen
              if (screen === SCREENS.SUBJECTS) setScreen(SCREENS.EXAMS);
              else if (screen === SCREENS.CHAPTERS) setScreen(SCREENS.SUBJECTS);
              else if (screen === SCREENS.QUIZ) setScreen(SCREENS.CHAPTERS);
              else if (screen === SCREENS.RESULT) setScreen(SCREENS.CHAPTERS);
            }}>←</button>
          )}
          <span className="app-title">
            {screen === SCREENS.EXAMS && "📚 SkillBytes"}
            {screen === SCREENS.SUBJECTS && `${selectedExam?.icon} ${selectedExam?.name}`}
            {screen === SCREENS.CHAPTERS && `${selectedSubject?.icon} ${selectedSubject?.name}`}
            {screen === SCREENS.QUIZ && "🧠 Quiz"}
            {screen === SCREENS.RESULT && "🏆 Results"}
            {screen === SCREENS.DASHBOARD && "📊 Analytics"}
          </span>
        </div>
        <button
          className="dashboard-btn"
          onClick={() => setScreen(
            screen === SCREENS.DASHBOARD ? SCREENS.EXAMS : SCREENS.DASHBOARD
          )}
        >
          {screen === SCREENS.DASHBOARD ? "🏠" : "📊"}
        </button>
      </nav>

      {/* Main content area */}
      <main className="main-content">
        {screen === SCREENS.EXAMS && (
          <ExamList onSelect={(exam) => {
            setSelectedExam(exam);
            setScreen(SCREENS.SUBJECTS);
          }} />
        )}
        {screen === SCREENS.SUBJECTS && (
          <SubjectList
            examId={selectedExam?.id}
            onSelect={(subject) => {
              setSelectedSubject(subject);
              setScreen(SCREENS.CHAPTERS);
            }}
          />
        )}
        {screen === SCREENS.CHAPTERS && (
          <ChapterList
            subjectId={selectedSubject?.id}
            onSelect={(chapter) => {
              setSelectedChapter(chapter);
              setScreen(SCREENS.QUIZ);
            }}
          />
        )}
        {screen === SCREENS.QUIZ && (
          <QuizScreen
            chapter={selectedChapter}
            exam={selectedExam}
            subject={selectedSubject}
            userId={userId}
            onComplete={(sessionData) => {
              setSession(sessionData);
              setScreen(SCREENS.RESULT);
            }}
          />
        )}
        {screen === SCREENS.RESULT && (
          <ResultScreen
            session={session}
            onRetry={() => setScreen(SCREENS.QUIZ)}
            onHome={() => setScreen(SCREENS.EXAMS)}
          />
        )}
        {screen === SCREENS.DASHBOARD && (
          <Dashboard />
        )}
      </main>
    </div>
  );
}