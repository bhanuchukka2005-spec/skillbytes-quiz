// src/components/ChapterList.jsx
import { useState, useEffect } from "react";
import { api } from "../api";

export default function ChapterList({ subjectId, onSelect }) {
  const [chapters, setChapters] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getChapters(subjectId).then(data => {
      setChapters(data);
      setLoading(false);
    });
  }, [subjectId]);

  if (loading) return <div className="loader">Loading chapters...</div>;

  return (
    <div className="list-container">
      <p className="list-subtitle">Pick a chapter to quiz on</p>
      {chapters.map(chapter => (
        <div key={chapter.id} className="list-card" onClick={() => onSelect(chapter)}>
          <span className="card-icon">📖</span>
          <div className="card-text">
            <div className="card-title">{chapter.name}</div>
            <div className="card-desc">Chapter {chapter.order}</div>
          </div>
          <span className="card-arrow">›</span>
        </div>
      ))}
    </div>
  );
}