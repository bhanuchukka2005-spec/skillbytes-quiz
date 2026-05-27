# backend/routes/quiz.py

from fastapi import APIRouter, HTTPException
from database import exams_col, subjects_col, chapters_col, questions_col, sessions_col, analytics_col
from models import QuizSession, QuestionEvent, SubmitAnswerRequest
from datetime import datetime
import uuid

router = APIRouter()

# ── EXAM ROUTES ──────────────────────────────────────────

@router.get("/exams")
async def get_exams():
    # find({}) = "get all documents from this collection"
    # to_list(100) = convert cursor to Python list, max 100 items
    exams = await exams_col.find({}).to_list(100)
    for e in exams:
        e["_id"] = str(e["_id"])   # MongoDB's _id is an ObjectId object; convert to string for JSON
    return exams

@router.get("/exams/{exam_id}/subjects")
async def get_subjects(exam_id: str):
    # FastAPI automatically reads {exam_id} from the URL path
    subjects = await subjects_col.find({"exam_id": exam_id}).to_list(100)
    for s in subjects:
        s["_id"] = str(s["_id"])
    return subjects

@router.get("/subjects/{subject_id}/chapters")
async def get_chapters(subject_id: str):
    chapters = await chapters_col.find({"subject_id": subject_id}).to_list(100)
    for c in chapters:
        c["_id"] = str(c["_id"])
    return chapters

# ── QUIZ SESSION ROUTES ────────────────────────────────────

@router.post("/quiz/start")
async def start_quiz(chapter_id: str, user_id: str, exam_id: str, subject_id: str):
    # Fetch all questions for this chapter
    questions = await questions_col.find({"chapter_id": chapter_id}).to_list(50)
    
    if not questions:
        raise HTTPException(status_code=404, detail="No questions found for this chapter")
    
    # Create a new quiz session document
    session = {
        "id": str(uuid.uuid4()),
        "user_id": user_id,
        "exam_id": exam_id,
        "subject_id": subject_id,
        "chapter_id": chapter_id,
        "started_at": datetime.utcnow(),
        "completed_at": None,
        "is_completed": False,
        "score": 0,
        "total_questions": len(questions)
    }
    
    await sessions_col.insert_one(session)
    session["_id"] = str(session["_id"])    # MongoDB adds _id after insert
    
    # Return session + first question
    q = questions[0]
    q["_id"] = str(q["_id"])
    
    return {
        "session": session,
        "question": q,
        "question_number": 1,
        "total_questions": len(questions),
        "shown_at": datetime.utcnow().isoformat()
        # isoformat() converts datetime to string like "2024-01-15T10:30:00"
    }

@router.get("/quiz/{session_id}/question/{question_number}")
async def get_question(session_id: str, question_number: int):
    # Find the active session
    session = await sessions_col.find_one({"id": session_id})
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")
    
    # Get all questions for this chapter, in consistent order
    questions = await questions_col.find(
        {"chapter_id": session["chapter_id"]}
    ).to_list(50)
    
    # question_number is 1-based, list is 0-based
    index = question_number - 1
    
    if index >= len(questions):
        # No more questions — quiz is over
        return {"done": True, "session_id": session_id}
    
    q = questions[index]
    q["_id"] = str(q["_id"])
    
    return {
        "question": q,
        "question_number": question_number,
        "total_questions": len(questions),
        "shown_at": datetime.utcnow().isoformat()
    }

@router.post("/quiz/answer")
async def submit_answer(req: SubmitAnswerRequest):
    # Parse ISO strings back to datetime objects
    shown_at = datetime.fromisoformat(req.shown_at)
    answered_at = datetime.fromisoformat(req.answered_at)
    
    # Calculate how long user took to answer (in milliseconds)
    duration_ms = int((answered_at - shown_at).total_seconds() * 1000)
    
    # Find the question to check if answer is correct
    question = await questions_col.find_one({"id": req.question_id})
    is_correct = question["correct_index"] == req.selected_index if question else False
    
    # If correct, increment score in session
    if is_correct:
        await sessions_col.update_one(
            {"id": req.session_id},
            {"$inc": {"score": 1}}
            # $inc is MongoDB's increment operator — adds 1 to "score"
        )
    
    # Log this event to analytics collection
    event = {
        "id": str(uuid.uuid4()),
        "session_id": req.session_id,
        "user_id": req.user_id,
        "question_id": req.question_id,
        "shown_at": shown_at,
        "answered_at": answered_at,
        "response_duration_ms": duration_ms,
        "selected_index": req.selected_index,
        "is_correct": is_correct,
        "date": answered_at.strftime("%Y-%m-%d")
        # strftime formats datetime: "%Y-%m-%d" → "2024-01-15"
    }
    await analytics_col.insert_one(event)
    
    return {
        "is_correct": is_correct,
        "correct_index": question["correct_index"] if question else None,
        "duration_ms": duration_ms
    }

@router.post("/quiz/{session_id}/complete")
async def complete_quiz(session_id: str):
    # Mark session as completed and record end time
    result = await sessions_col.find_one_and_update(
        {"id": session_id},
        {
            "$set": {
                "is_completed": True,
                "completed_at": datetime.utcnow()
            }
        },
        return_document=True   # Return the updated document
    )
    
    if not result:
        raise HTTPException(status_code=404, detail="Session not found")
    
    result["_id"] = str(result["_id"])
    # Convert datetime objects to strings for JSON serialization
    if result.get("started_at"):
        result["started_at"] = result["started_at"].isoformat()
    if result.get("completed_at"):
        result["completed_at"] = result["completed_at"].isoformat()
    
    return result