// src/components/ExamList.jsx

import { useState, useEffect } from "react";
import { api } from "../api";

export default function ExamList({ onSelect }) {
  const [exams, setExams] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // useEffect with [] runs once when component mounts — like componentDidMount
    api.getExams()
      .then(data => {
        setExams(data);
        setLoading(false);
      });
  }, []);   // empty dependency array = run only once

  if (loading) return <div className="loader">Loading exams...</div>;

  return (
    <div className="list-container">
      <p className="list-subtitle">Choose your exam to begin</p>
      {exams.map(exam => (
        <div
          key={exam.id}   // React needs a unique key for list items
          className="list-card"
          onClick={() => onSelect(exam)}
        >
          <span className="card-icon">{exam.icon}</span>
          <div className="card-text">
            <div className="card-title">{exam.name}</div>
            <div className="card-desc">{exam.description}</div>
          </div>
          <span className="card-arrow">›</span>
        </div>
      ))}
    </div>
  );
}