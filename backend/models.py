# backend/models.py

from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime
import uuid

# Pydantic models do two things:
# 1. Validate incoming request data
# 2. Define the shape of data we send/receive

class Question(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    # uuid4() generates a random unique ID like "f47ac10b-58cc-4372-a567-0e02b2c3d479"
    
    chapter_id: str
    exam_id: str
    subject_id: str
    text: str                        # The question text
    options: List[str]               # ["Option A", "Option B", "Option C", "Option D"]
    correct_index: int               # 0-based index of correct option (e.g., 2 = Option C)
    difficulty: str = "medium"       # easy / medium / hard

class QuizSession(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str                     # No auth, so we generate a random user ID on frontend
    exam_id: str
    subject_id: str
    chapter_id: str
    started_at: datetime = Field(default_factory=datetime.utcnow)
    completed_at: Optional[datetime] = None
    is_completed: bool = False
    score: int = 0
    total_questions: int = 0

class QuestionEvent(BaseModel):
    # Logged every time a question is shown OR answered
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    user_id: str
    question_id: str
    shown_at: datetime               # When the question appeared on screen
    answered_at: Optional[datetime] = None   # When user clicked Next
    response_duration_ms: Optional[int] = None  # answered_at - shown_at in milliseconds
    selected_index: Optional[int] = None     # Which option user picked
    is_correct: Optional[bool] = None
    date: str                        # "YYYY-MM-DD" — used for daily/weekly analytics queries

class SubmitAnswerRequest(BaseModel):
    session_id: str
    question_id: str
    user_id: str
    shown_at: str          # ISO datetime string from frontend
    answered_at: str       # ISO datetime string from frontend
    selected_index: int