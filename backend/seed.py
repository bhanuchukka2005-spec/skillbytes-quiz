# backend/seed.py
# Run this once: python seed.py
# It fills your MongoDB with realistic dummy data

import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime, timedelta
import uuid
import random
from dotenv import load_dotenv
import os
load_dotenv()
client = AsyncIOMotorClient(os.getenv("MONGO_URL"))
db = client["skillbytes"]

# ── Seed Data Definitions ─────────────────────────────────

EXAMS = [
    {"id": "exam_jee", "name": "JEE Main", "description": "Joint Entrance Examination", "icon": "⚗️"},
    {"id": "exam_neet", "name": "NEET", "description": "National Eligibility cum Entrance Test", "icon": "🩺"},
    {"id": "exam_upsc", "name": "UPSC CSE", "description": "Civil Services Examination", "icon": "🏛️"},
]

SUBJECTS = [
    {"id": "sub_phy",  "exam_id": "exam_jee",  "name": "Physics",   "icon": "⚡"},
    {"id": "sub_chem", "exam_id": "exam_jee",  "name": "Chemistry", "icon": "🧪"},
    {"id": "sub_math", "exam_id": "exam_jee",  "name": "Mathematics","icon": "📐"},
    {"id": "sub_bio",  "exam_id": "exam_neet", "name": "Biology",   "icon": "🔬"},
    {"id": "sub_hist", "exam_id": "exam_upsc", "name": "History",   "icon": "📜"},
]

CHAPTERS = [
    {"id": "ch_motion",   "subject_id": "sub_phy",  "exam_id": "exam_jee",  "name": "Laws of Motion",       "order": 1},
    {"id": "ch_thermo",   "subject_id": "sub_phy",  "exam_id": "exam_jee",  "name": "Thermodynamics",       "order": 2},
    {"id": "ch_organic",  "subject_id": "sub_chem", "exam_id": "exam_jee",  "name": "Organic Chemistry",    "order": 1},
    {"id": "ch_calculus", "subject_id": "sub_math", "exam_id": "exam_jee",  "name": "Calculus",             "order": 1},
    {"id": "ch_cell",     "subject_id": "sub_bio",  "exam_id": "exam_neet", "name": "Cell Biology",         "order": 1},
    {"id": "ch_ancient",  "subject_id": "sub_hist", "exam_id": "exam_upsc", "name": "Ancient India",        "order": 1},
]

# Questions per chapter
QUESTIONS = {
    "ch_motion": [
        {
            "text": "A body is moving with uniform velocity. The net force acting on it is:",
            "options": ["Equal to its weight", "Zero", "Equal to ma", "Cannot be determined"],
            "correct_index": 1
        },
        {
            "text": "Newton's third law states that action and reaction are:",
            "options": ["Equal and in same direction", "Equal and opposite, on same body",
                       "Equal and opposite, on different bodies", "Unequal and opposite"],
            "correct_index": 2
        },
        {
            "text": "The SI unit of force is:",
            "options": ["Joule", "Watt", "Newton", "Pascal"],
            "correct_index": 2
        },
        {
            "text": "A 5kg object accelerates at 2 m/s². What is the net force?",
            "options": ["2.5 N", "7 N", "10 N", "3 N"],
            "correct_index": 2
        },
        {
            "text": "Inertia is a property of:",
            "options": ["Only moving objects", "Only stationary objects",
                       "All objects with mass", "Only rigid bodies"],
            "correct_index": 2
        },
    ],
    "ch_thermo": [
        {
            "text": "The first law of thermodynamics is a statement of:",
            "options": ["Conservation of momentum", "Conservation of energy",
                       "Conservation of mass", "Conservation of entropy"],
            "correct_index": 1
        },
        {
            "text": "In an isothermal process, which quantity remains constant?",
            "options": ["Pressure", "Volume", "Temperature", "Entropy"],
            "correct_index": 2
        },
        {
            "text": "Entropy of the universe in a spontaneous process:",
            "options": ["Decreases", "Increases", "Remains constant", "Becomes zero"],
            "correct_index": 1
        },
        {
            "text": "Which process has no heat exchange with surroundings?",
            "options": ["Isothermal", "Isobaric", "Adiabatic", "Isochoric"],
            "correct_index": 2
        },
        {
            "text": "Work done in an isochoric process is:",
            "options": ["Maximum", "Minimum", "Zero", "Negative"],
            "correct_index": 2
        },
    ],
    "ch_organic": [
        {
            "text": "Which of the following is a primary alcohol?",
            "options": ["2-propanol", "2-butanol", "1-butanol", "2-methyl-2-propanol"],
            "correct_index": 2
        },
        {
            "text": "The IUPAC name of CH3-CH2-CHO is:",
            "options": ["Propanal", "Propanone", "Ethanal", "Butanal"],
            "correct_index": 0
        },
        {
            "text": "Which functional group is present in carboxylic acids?",
            "options": ["-OH", "-CHO", "-COOH", "-CO-"],
            "correct_index": 2
        },
        {
            "text": "Benzene undergoes which type of reaction preferentially?",
            "options": ["Addition", "Elimination", "Electrophilic substitution", "Nucleophilic addition"],
            "correct_index": 2
        },
        {
            "text": "The hybridization of carbon in methane is:",
            "options": ["sp", "sp²", "sp³", "sp³d"],
            "correct_index": 2
        },
    ],
    "ch_calculus": [
        {
            "text": "The derivative of sin(x) is:",
            "options": ["-cos(x)", "cos(x)", "tan(x)", "-sin(x)"],
            "correct_index": 1
        },
        {
            "text": "∫e^x dx equals:",
            "options": ["e^x + C", "xe^x + C", "e^(x+1) + C", "1/e^x + C"],
            "correct_index": 0
        },
        {
            "text": "The limit of (sin x)/x as x→0 is:",
            "options": ["0", "∞", "1", "Undefined"],
            "correct_index": 2
        },
        {
            "text": "If f(x) = x³, then f'(x) is:",
            "options": ["x²", "3x²", "3x", "x³/3"],
            "correct_index": 1
        },
        {
            "text": "The integral ∫1/x dx is:",
            "options": ["x + C", "ln|x| + C", "1/x² + C", "-1/x² + C"],
            "correct_index": 1
        },
    ],
    "ch_cell": [
        {
            "text": "The powerhouse of the cell is:",
            "options": ["Nucleus", "Ribosome", "Mitochondria", "Golgi apparatus"],
            "correct_index": 2
        },
        {
            "text": "DNA is found in which cell organelle?",
            "options": ["Ribosome", "Nucleus", "Vacuole", "Lysosome"],
            "correct_index": 1
        },
        {
            "text": "Which organelle is responsible for protein synthesis?",
            "options": ["Mitochondria", "Chloroplast", "Ribosome", "Nucleus"],
            "correct_index": 2
        },
        {
            "text": "The cell membrane is primarily made of:",
            "options": ["Proteins", "Carbohydrates", "Lipids", "Phospholipid bilayer"],
            "correct_index": 3
        },
        {
            "text": "Prokaryotic cells lack a:",
            "options": ["Cell wall", "Cell membrane", "Nucleus", "Ribosome"],
            "correct_index": 2
        },
    ],
    "ch_ancient": [
        {
            "text": "The Indus Valley Civilization was discovered in:",
            "options": ["1820", "1922", "1947", "1905"],
            "correct_index": 1
        },
        {
            "text": "Which Vedic text is the oldest?",
            "options": ["Sama Veda", "Atharva Veda", "Rig Veda", "Yajur Veda"],
            "correct_index": 2
        },
        {
            "text": "The Maurya Empire was founded by:",
            "options": ["Ashoka", "Bindusara", "Chandragupta Maurya", "Chanakya"],
            "correct_index": 2
        },
        {
            "text": "Harappan civilization is also known as:",
            "options": ["Vedic civilization", "Indus Valley civilization",
                       "Dravidian civilization", "Aryan civilization"],
            "correct_index": 1
        },
        {
            "text": "The term 'Aryan' in Vedic context refers to:",
            "options": ["A race", "A language group", "Noble people", "A religion"],
            "correct_index": 2
        },
    ],
}

# ── Seed Function ─────────────────────────────────────────

async def seed():
    print("🌱 Clearing old data...")
    for col in ["exams", "subjects", "chapters", "questions", "quiz_sessions", "analytics"]:
        await db[col].drop()

    print("📚 Inserting exams, subjects, chapters...")
    await db["exams"].insert_many(EXAMS)
    await db["subjects"].insert_many(SUBJECTS)
    await db["chapters"].insert_many(CHAPTERS)

    print("❓ Inserting questions...")
    all_questions = []
    for chapter_id, questions in QUESTIONS.items():
        chapter = next(c for c in CHAPTERS if c["id"] == chapter_id)
        for q in questions:
            all_questions.append({
                "id": str(uuid.uuid4()),
                "chapter_id": chapter_id,
                "subject_id": chapter["subject_id"],
                "exam_id": chapter["exam_id"],
                **q   # Spread operator: unpacks text, options, correct_index
            })
    await db["questions"].insert_many(all_questions)

    print("👥 Generating dummy sessions and analytics...")
    # Create 50 fake users taking quizzes over the past 14 days
    user_ids = [f"user_{i}" for i in range(1, 51)]
    
    sessions = []
    events = []
    
    for day_offset in range(14):
        date = datetime.utcnow() - timedelta(days=day_offset)
        date_str = date.strftime("%Y-%m-%d")
        
        # 3-8 users active per day
        active_users = random.sample(user_ids, random.randint(3, 8))
        
        for user_id in active_users:
            chapter = random.choice(CHAPTERS)
            chapter_questions = [q for q in all_questions if q["chapter_id"] == chapter["id"]]
            
            # Decide if this session will be completed
            will_complete = random.random() > 0.3   # 70% completion rate
            num_to_answer = len(chapter_questions) if will_complete else random.randint(1, len(chapter_questions) - 1)
            
            session_id = str(uuid.uuid4())
            session_start = date.replace(
                hour=random.randint(8, 22),
                minute=random.randint(0, 59)
            )
            
            sessions.append({
                "id": session_id,
                "user_id": user_id,
                "exam_id": chapter["exam_id"],
                "subject_id": chapter["subject_id"],
                "chapter_id": chapter["id"],
                "started_at": session_start,
                "completed_at": session_start + timedelta(minutes=random.randint(5, 20)) if will_complete else None,
                "is_completed": will_complete,
                "score": random.randint(0, num_to_answer),
                "total_questions": len(chapter_questions)
            })
            
            # Generate question events for this session
            q_time = session_start
            for i, q in enumerate(chapter_questions[:num_to_answer]):
                shown_at = q_time
                duration_ms = random.randint(5000, 45000)   # 5-45 seconds per question
                answered_at = shown_at + timedelta(milliseconds=duration_ms)
                
                events.append({
                    "id": str(uuid.uuid4()),
                    "session_id": session_id,
                    "user_id": user_id,
                    "question_id": q["id"],
                    "shown_at": shown_at,
                    "answered_at": answered_at,
                    "response_duration_ms": duration_ms,
                    "selected_index": random.randint(0, 3),
                    "is_correct": random.random() > 0.4,    # 60% correct rate
                    "date": date_str
                })
                
                q_time = answered_at + timedelta(seconds=1)   # 1 second between questions
    
    await db["quiz_sessions"].insert_many(sessions)
    await db["analytics"].insert_many(events)
    
    print(f"✅ Seeded: {len(EXAMS)} exams, {len(SUBJECTS)} subjects, {len(CHAPTERS)} chapters")
    print(f"   {len(all_questions)} questions, {len(sessions)} sessions, {len(events)} events")

asyncio.run(seed())