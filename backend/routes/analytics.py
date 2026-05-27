# backend/routes/analytics.py

from fastapi import APIRouter
from database import analytics_col, sessions_col
from datetime import datetime, timedelta

router = APIRouter()

def get_date_range(days: int):
    # Helper: returns list of date strings for the past N days
    # e.g., get_date_range(7) → ["2024-01-09", "2024-01-10", ..., "2024-01-15"]
    today = datetime.utcnow().date()
    return [(today - timedelta(days=i)).strftime("%Y-%m-%d") for i in range(days)]

@router.get("/daily-active-users")
async def daily_active_users():
    # MongoDB aggregation pipeline — processes data in stages
    pipeline = [
        {
            "$match": {
                "date": {"$in": get_date_range(30)}
                # $in = "where date is in this list"
            }
        },
        {
            "$group": {
                "_id": {"date": "$date"},
                # Group documents by date
                "unique_users": {"$addToSet": "$user_id"}
                # $addToSet collects unique values (like a Set in JS)
            }
        },
        {
            "$project": {
                "date": "$_id.date",
                "count": {"$size": "$unique_users"}
                # $size counts elements in the array
            }
        },
        {"$sort": {"date": 1}}   # Sort ascending by date
    ]
    
    result = await analytics_col.aggregate(pipeline).to_list(30)
    for r in result:
        r.pop("_id", None)   # Remove MongoDB _id from response
    return result

@router.get("/weekly-active-users")
async def weekly_active_users():
    # Similar to DAU but grouped by week number
    pipeline = [
        {
            "$match": {"date": {"$in": get_date_range(56)}}
            # 56 days = 8 weeks of data
        },
        {
            "$group": {
                "_id": {
                    "$week": {"$dateFromString": {"dateString": "$date"}}
                    # $week extracts ISO week number from a date
                    # $dateFromString converts "2024-01-15" string to Date object
                },
                "unique_users": {"$addToSet": "$user_id"},
                "week_start": {"$min": "$date"}
            }
        },
        {
            "$project": {
                "week": "$_id",
                "count": {"$size": "$unique_users"},
                "week_start": 1
            }
        },
        {"$sort": {"week_start": 1}}
    ]
    
    result = await analytics_col.aggregate(pipeline).to_list(8)
    for r in result:
        r.pop("_id", None)
    return result

@router.get("/questions-served")
async def questions_served():
    # Count total analytics events (each event = one question shown to a user)
    total = await analytics_col.count_documents({})
    today = datetime.utcnow().strftime("%Y-%m-%d")
    today_count = await analytics_col.count_documents({"date": today})
    return {"total": total, "today": today_count}

@router.get("/questions-answered")
async def questions_answered():
    # answered_at exists only when user actually submitted an answer
    total = await analytics_col.count_documents({"answered_at": {"$exists": True, "$ne": None}})
    today = datetime.utcnow().strftime("%Y-%m-%d")
    today_count = await analytics_col.count_documents({
        "date": today,
        "answered_at": {"$exists": True, "$ne": None}
    })
    return {"total": total, "today": today_count}

@router.get("/average-response-time")
async def average_response_time():
    pipeline = [
        {"$match": {"response_duration_ms": {"$exists": True, "$gt": 0}}},
        {
            "$group": {
                "_id": None,   # null _id means aggregate ALL documents into one group
                "avg_ms": {"$avg": "$response_duration_ms"},
                # $avg computes the mean
                "avg_by_date": {"$push": {
                    "date": "$date",
                    "duration": "$response_duration_ms"
                }}
            }
        }
    ]
    result = await analytics_col.aggregate(pipeline).to_list(1)
    
    # Also get per-day averages for chart
    daily_pipeline = [
        {"$match": {"response_duration_ms": {"$gt": 0}}},
        {"$group": {
            "_id": "$date",
            "avg_ms": {"$avg": "$response_duration_ms"}
        }},
        {"$sort": {"_id": 1}},
        {"$project": {"date": "$_id", "avg_ms": 1}}
    ]
    daily = await analytics_col.aggregate(daily_pipeline).to_list(30)
    for d in daily:
        d.pop("_id", None)
    
    overall_avg = result[0]["avg_ms"] if result else 0
    return {
        "overall_avg_ms": round(overall_avg),
        "overall_avg_seconds": round(overall_avg / 1000, 1),
        "daily": daily
    }

@router.get("/completion-rate")
async def completion_rate():
    total_sessions = await sessions_col.count_documents({})
    completed = await sessions_col.count_documents({"is_completed": True})
    rate = (completed / total_sessions * 100) if total_sessions > 0 else 0
    return {
        "total_sessions": total_sessions,
        "completed": completed,
        "rate": round(rate, 1)
    }

@router.get("/dropoff-analysis")
async def dropoff_analysis():
    # Find sessions that started but never completed
    pipeline = [
        {
            "$lookup": {
                # JOIN sessions with analytics to see how many questions were answered
                "from": "analytics",
                "localField": "id",
                "foreignField": "session_id",
                "as": "events"
            }
        },
        {
            "$project": {
                "is_completed": 1,
                "total_questions": 1,
                "questions_answered": {"$size": "$events"},
                # How many questions did user answer before dropping off?
                "dropoff_at": {
                    "$cond": {
                        "if": "$is_completed",
                        "then": None,
                        "else": {"$size": "$events"}
                        # If not completed, drop-off = number of questions answered
                    }
                }
            }
        },
        {
            "$group": {
                "_id": "$dropoff_at",
                "count": {"$sum": 1}
            }
        },
        {"$sort": {"_id": 1}}
    ]
    result = await sessions_col.aggregate(pipeline).to_list(50)
    for r in result:
        r["dropoff_question"] = r.pop("_id")
    return result

@router.get("/peak-hours")
async def peak_hours():
    # Find which hours of the day have the most activity
    pipeline = [
        {
            "$group": {
                "_id": {"$hour": "$shown_at"},
                # $hour extracts the hour (0-23) from a datetime
                "count": {"$sum": 1}
            }
        },
        {"$sort": {"_id": 1}},
        {"$project": {"hour": "$_id", "count": 1}}
    ]
    result = await analytics_col.aggregate(pipeline).to_list(24)
    for r in result:
        r.pop("_id", None)
    return result

@router.get("/avg-questions-per-session")
async def avg_questions_per_session():
    pipeline = [
        {
            "$lookup": {
                "from": "analytics",
                "localField": "id",
                "foreignField": "session_id",
                "as": "events"
            }
        },
        {
            "$group": {
                "_id": None,
                "avg_questions": {"$avg": {"$size": "$events"}}
            }
        }
    ]
    result = await sessions_col.aggregate(pipeline).to_list(1)
    avg = result[0]["avg_questions"] if result else 0
    return {"avg_questions_per_session": round(avg, 1)}

@router.get("/summary")
async def analytics_summary():
    # One endpoint that returns all key metrics — used for the dashboard cards
    dau = await analytics_col.distinct(
        "user_id",
        {"date": datetime.utcnow().strftime("%Y-%m-%d")}
    )
    # distinct() returns unique values for a field matching a filter
    
    week_dates = get_date_range(7)
    wau = await analytics_col.distinct("user_id", {"date": {"$in": week_dates}})
    
    total_served = await analytics_col.count_documents({})
    total_answered = await analytics_col.count_documents({"answered_at": {"$ne": None}})
    total_sessions = await sessions_col.count_documents({})
    completed = await sessions_col.count_documents({"is_completed": True})
    
    # Average response time
    pipeline = [
        {"$match": {"response_duration_ms": {"$gt": 0}}},
        {"$group": {"_id": None, "avg": {"$avg": "$response_duration_ms"}}}
    ]
    avg_result = await analytics_col.aggregate(pipeline).to_list(1)
    avg_ms = avg_result[0]["avg"] if avg_result else 0
    
    return {
        "daily_active_users": len(dau),
        "weekly_active_users": len(wau),
        "questions_served": total_served,
        "questions_answered": total_answered,
        "completion_rate": round((completed / total_sessions * 100) if total_sessions else 0, 1),
        "avg_response_time_seconds": round(avg_ms / 1000, 1)
    }