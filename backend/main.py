# backend/main.py

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
# CORSMiddleware allows the React frontend (localhost:5173) to call this API (localhost:8000)
# Without this, the browser blocks the request for security reasons

from routes.quiz import router as quiz_router
from routes.analytics import router as analytics_router

app = FastAPI(title="SkillBytes Quiz API", version="1.0.0")
# FastAPI automatically generates /docs (Swagger UI) — great for testing!

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],        # In production, replace * with your frontend URL
    allow_credentials=True,
    allow_methods=["*"],        # Allow GET, POST, PUT, DELETE
    allow_headers=["*"],
)

app.include_router(quiz_router, prefix="/api")
app.include_router(analytics_router, prefix="/api/analytics")
# prefix means all quiz routes start with /api/... 
# and all analytics routes start with /api/analytics/...

@app.get("/")
async def root():
    return {"message": "SkillBytes API is running!"}