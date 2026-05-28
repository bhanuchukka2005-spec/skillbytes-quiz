from motor.motor_asyncio import AsyncIOMotorClient
import os
from dotenv import load_dotenv

load_dotenv()

MONGO_URL = os.getenv("MONGO_URL")

client = AsyncIOMotorClient(
    MONGO_URL,
    tls=True,
    tlsAllowInvalidCertificates=True
)

db = client["skillbytes"]

exams_col     = db["exams"]
subjects_col  = db["subjects"]
chapters_col  = db["chapters"]
questions_col = db["questions"]
sessions_col  = db["quiz_sessions"]
analytics_col = db["analytics"]