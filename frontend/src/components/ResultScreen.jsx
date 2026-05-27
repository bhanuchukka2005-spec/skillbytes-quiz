// src/components/ResultScreen.jsx

export default function ResultScreen({ session, onRetry, onHome }) {
  if (!session) return null;

  const percentage = Math.round((session.score / session.total_questions) * 100);

  // Emoji and message based on score
  const getGrade = () => {
    if (percentage >= 80) return { emoji: "🏆", msg: "Excellent!" };
    if (percentage >= 60) return { emoji: "👏", msg: "Good Job!" };
    if (percentage >= 40) return { emoji: "📚", msg: "Keep Practicing!" };
    return { emoji: "💪", msg: "Don't give up!" };
  };
  const { emoji, msg } = getGrade();

  return (
    <div className="result-container">
      <div className="result-card">
        <div className="result-emoji">{emoji}</div>
        <h2 className="result-title">{msg}</h2>

        {/* Circular score display */}
        <div className="score-circle">
          <span className="score-num">{session.score}</span>
          <span className="score-total">/{session.total_questions}</span>
        </div>

        <div className="score-percent">{percentage}%</div>

        {/* Stats row */}
        <div className="stats-row">
          <div className="stat-item">
            <div className="stat-val">{session.score}</div>
            <div className="stat-label">Correct</div>
          </div>
          <div className="stat-item">
            <div className="stat-val">{session.total_questions - session.score}</div>
            <div className="stat-label">Wrong</div>
          </div>
          <div className="stat-item">
            <div className="stat-val">{percentage}%</div>
            <div className="stat-label">Score</div>
          </div>
        </div>

        <div className="result-actions">
          <button className="btn-secondary" onClick={onRetry}>🔄 Retry</button>
          <button className="btn-primary" onClick={onHome}>🏠 Home</button>
        </div>
      </div>
    </div>
  );
}