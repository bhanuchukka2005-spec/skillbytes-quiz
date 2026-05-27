import { useState, useEffect, useRef } from "react";
import { api } from "../api";
import confetti from "canvas-confetti";
const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";
const TIMER_SECONDS = 30;

// Simple sound effects using Web Audio API — no library needed
function playSound(type) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = ctx.createOscillator();
    const gainNode = ctx.createGain();
    oscillator.connect(gainNode);
    gainNode.connect(ctx.destination);

    if (type === "correct") {
      // Happy ascending beep
      oscillator.frequency.setValueAtTime(523, ctx.currentTime);       // C5
      oscillator.frequency.setValueAtTime(659, ctx.currentTime + 0.1); // E5
      oscillator.frequency.setValueAtTime(784, ctx.currentTime + 0.2); // G5
      gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + 0.4);
    } else if (type === "wrong") {
      // Sad descending beep
      oscillator.frequency.setValueAtTime(300, ctx.currentTime);
      oscillator.frequency.setValueAtTime(200, ctx.currentTime + 0.2);
      gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + 0.4);
    } else if (type === "tick") {
      // Soft tick for timer
      oscillator.frequency.setValueAtTime(800, ctx.currentTime);
      gainNode.gain.setValueAtTime(0.05, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + 0.05);
    }
  } catch (e) {
    // Silently fail if browser blocks audio
  }
}

export default function QuizScreen({ chapter, exam, subject, userId, onComplete }) {
  const [sessionId, setSessionId]       = useState(null);
  const [questions, setQuestions]       = useState([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [shownAt, setShownAt]           = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [feedback, setFeedback]         = useState(null);
  const [loading, setLoading]           = useState(true);
  const [submitting, setSubmitting]     = useState(false);
  const [score, setScore]               = useState(0);
  const [streak, setStreak]             = useState(0);
  const [bestStreak, setBestStreak]     = useState(0);
  const [timeLeft, setTimeLeft]         = useState(TIMER_SECONDS);
  const [timerActive, setTimerActive]   = useState(false);
  const [animating, setAnimating]       = useState(false); // for slide animation
  const [showStreak, setShowStreak]     = useState(false); // streak popup

  const sessionIdRef  = useRef(null);
  const timerRef      = useRef(null);
  const shownAtRef    = useRef(null);

  // ── Load all questions on mount ─────────────────────────
  useEffect(() => {
    api.startQuiz(chapter.id, userId, exam.id, subject.id).then(data => {
      sessionIdRef.current = data.session.id;
      setSessionId(data.session.id);

      fetch(`${BASE}/api/quiz/${data.session.id}/question/1`)
        .then(r => r.json())
        .then(async firstQ => {
          const total = firstQ.total_questions;
          const promises = [];
          for (let i = 2; i <= total; i++) {
            promises.push(
              fetch(`${BASE}/api/quiz/${data.session.id}/question/${i}`)
                .then(r => r.json())
            );
          }
          const rest = await Promise.all(promises);
          const allQuestions = [firstQ, ...rest].map(q => q.question);
          setQuestions(allQuestions);
          const now = new Date().toISOString();
          setShownAt(now);
          shownAtRef.current = now;
          setLoading(false);
          setTimerActive(true);
        });
    });
  }, []);

  // ── Countdown timer ─────────────────────────────────────
  useEffect(() => {
    if (!timerActive || feedback) return;
    // Reset timer whenever question changes
    setTimeLeft(TIMER_SECONDS);

    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 4 && prev > 1) playSound("tick"); // tick in last 3 seconds
        if (prev <= 1) {
          clearInterval(timerRef.current);
          // Auto-submit with no answer when time runs out
          handleTimeout();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timerRef.current);
  }, [questionIndex, timerActive, feedback]);

  // ── Auto-submit on timeout ───────────────────────────────
  const handleTimeout = async () => {
    if (submitting) return;
    setSubmitting(true);
    playSound("wrong");

    const answeredAt = new Date().toISOString();

    await api.submitAnswer({
      session_id: sessionIdRef.current,
      question_id: questions[questionIndex]?.id,
      user_id: userId,
      shown_at: shownAtRef.current,
      answered_at: answeredAt,
      selected_index: -1, // -1 = timed out
    }).catch(() => {});

    setFeedback({
      isCorrect: false,
      correctIndex: questions[questionIndex]?.correct_index ?? 0,
      timedOut: true,
    });
    setStreak(0); // Reset streak on timeout

    setTimeout(() => moveToNext(score, 0), 1800);
  };

  // ── Select an option ────────────────────────────────────
  const handleSelect = (index) => {
    if (feedback !== null || submitting) return;
    setSelectedIndex(index);
  };

  // ── Submit answer ───────────────────────────────────────
  const handleNext = async () => {
    if (selectedIndex === null || submitting || feedback) return;
    clearInterval(timerRef.current);
    setSubmitting(true);

    const answeredAt = new Date().toISOString();
    const currentQuestion = questions[questionIndex];

    const result = await api.submitAnswer({
      session_id: sessionIdRef.current,
      question_id: currentQuestion.id,
      user_id: userId,
      shown_at: shownAtRef.current,
      answered_at: answeredAt,
      selected_index: selectedIndex,
    });

    const newScore = result.is_correct ? score + 1 : score;
    const newStreak = result.is_correct ? streak + 1 : 0;

    if (result.is_correct) {
      setScore(newScore);
      playSound("correct");

      // Confetti on correct answer
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.6 },
        colors: ["#25d366", "#128c7e", "#075e54", "#ffffff"],
      });

      // Show streak popup if 3+ in a row
      if (newStreak >= 3) {
        setShowStreak(true);
        setTimeout(() => setShowStreak(false), 1500);
      }
    } else {
      playSound("wrong");
    }

    setStreak(newStreak);
    if (newStreak > bestStreak) setBestStreak(newStreak);

    setFeedback({
      isCorrect: result.is_correct,
      correctIndex: result.correct_index,
      timedOut: false,
    });

    setTimeout(() => moveToNext(newScore, newStreak), 1500);
  };

  // ── Move to next question or finish ─────────────────────
  const moveToNext = async (currentScore, currentStreak) => {
    const nextIndex = questionIndex + 1;

    if (nextIndex >= questions.length) {
      try {
        const sessionData = await api.completeQuiz(sessionIdRef.current);
        onComplete({ ...sessionData, score: currentScore, total_questions: questions.length });
      } catch {
        onComplete({ score: currentScore, total_questions: questions.length, is_completed: true });
      }
      return;
    }

    // Slide-out then slide-in animation
    setAnimating(true);
    setTimeout(() => {
      setQuestionIndex(nextIndex);
      const now = new Date().toISOString();
      setShownAt(now);
      shownAtRef.current = now;
      setSelectedIndex(null);
      setFeedback(null);
      setSubmitting(false);
      setAnimating(false);
    }, 300); // matches CSS transition duration
  };

  // ── Render ───────────────────────────────────────────────
  if (loading) return (
    <div className="loader">
      <div className="loader-spinner">⏳</div>
      <p>Loading quiz...</p>
    </div>
  );

  if (questions.length === 0) return (
    <div className="loader">No questions found.</div>
  );

  const currentQuestion = questions[questionIndex];
  const progress = (questionIndex / questions.length) * 100;
  const timerPercent = (timeLeft / TIMER_SECONDS) * 100;

  // Timer color: green → yellow → red
  const timerColor = timeLeft > 20
    ? "#25d366"
    : timeLeft > 10
    ? "#f39c12"
    : "#e74c3c";

  return (
    <div className="quiz-container">

      {/* Streak popup */}
      {showStreak && (
        <div className="streak-popup">
          🔥 {streak} in a row!
        </div>
      )}

      {/* Top row: progress bar + streak badge */}
      <div className="quiz-toprow">
        <div className="progress-bar-bg" style={{ flex: 1 }}>
          <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
        </div>
        {streak >= 2 && (
          <div className="streak-badge">🔥 {streak}</div>
        )}
      </div>

      {/* Question counter + score */}
      <div className="quiz-meta-row">
        <span className="question-counter">
          Q {questionIndex + 1} / {questions.length}
        </span>
        <span className="score-badge">⭐ {score}</span>
      </div>

      {/* Circular countdown timer */}
      <div className="timer-wrap">
        <svg viewBox="0 0 44 44" className="timer-svg">
          <circle cx="22" cy="22" r="18" fill="none" stroke="#e9edef" strokeWidth="4" />
          <circle
            cx="22" cy="22" r="18"
            fill="none"
            stroke={timerColor}
            strokeWidth="4"
            strokeDasharray={`${2 * Math.PI * 18}`}
            strokeDashoffset={`${2 * Math.PI * 18 * (1 - timerPercent / 100)}`}
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 1s linear, stroke 0.5s" }}
            transform="rotate(-90 22 22)"
            // rotate(-90) starts the arc from the top instead of the right
          />
        </svg>
        <span className="timer-text" style={{ color: timerColor }}>
          {timeLeft}
        </span>
      </div>

      {/* Question bubble — slides in/out */}
      <div className={`question-bubble ${animating ? "slide-out" : "slide-in"}`}>
        <p className="question-text">{currentQuestion.text}</p>
      </div>

      {/* Options */}
      <div className="options-list">
        {currentQuestion.options.map((option, index) => {
          let optionClass = "option-btn";
          if (feedback) {
            if (index === feedback.correctIndex)          optionClass += " correct";
            else if (index === selectedIndex)             optionClass += " wrong";
            else                                          optionClass += " dimmed";
          } else if (index === selectedIndex) {
            optionClass += " selected";
          }

          return (
            <button
              key={index}
              className={optionClass}
              onClick={() => handleSelect(index)}
              style={{ animationDelay: `${index * 0.07}s` }}
              // Stagger each option's entrance animation
            >
              <span className="option-letter">
                {["A", "B", "C", "D"][index]}
              </span>
              <span className="option-text">{option}</span>
              {feedback && index === feedback.correctIndex && <span className="option-icon">✓</span>}
              {feedback && index === selectedIndex && !feedback.isCorrect && <span className="option-icon">✗</span>}
            </button>
          );
        })}
      </div>

      {/* Feedback bar */}
      {feedback && (
        <div className={`feedback-msg ${feedback.isCorrect ? "feedback-correct" : "feedback-wrong"}`}>
          {feedback.timedOut
            ? "⏰ Time's up! Next question..."
            : feedback.isCorrect
            ? "✅ Correct! Well done!"
            : "❌ Wrong! Check the correct answer"}
        </div>
      )}

      <button
        className={`next-btn ${selectedIndex === null && !feedback ? "disabled" : ""}`}
        onClick={handleNext}
        disabled={selectedIndex === null || submitting || !!feedback}
      >
        {submitting
          ? "⏳"
          : questionIndex === questions.length - 1
          ? "Finish Quiz 🏁"
          : "Next →"}
      </button>
    </div>
  );
}