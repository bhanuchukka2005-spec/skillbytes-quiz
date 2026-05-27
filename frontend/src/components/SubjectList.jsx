// src/components/SubjectList.jsx
import { useState, useEffect } from "react";
import { api } from "../api";

export default function SubjectList({ examId, onSelect }) {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getSubjects(examId).then(data => {
      setSubjects(data);
      setLoading(false);
    });
  }, [examId]);   // Re-fetch when examId changes

  if (loading) return <div className="loader">Loading subjects...</div>;

  return (
    <div className="list-container">
      <p className="list-subtitle">Select a subject</p>
      {subjects.map(subject => (
        <div key={subject.id} className="list-card" onClick={() => onSelect(subject)}>
          <span className="card-icon">{subject.icon}</span>
          <div className="card-text">
            <div className="card-title">{subject.name}</div>
          </div>
          <span className="card-arrow">›</span>
        </div>
      ))}
    </div>
  );
}