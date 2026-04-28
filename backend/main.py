from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from config import settings
from database import create_tables
from routers import auth, users, tasks, assignments, matching, crisis, survey, analytics, notifications
from routers.admin import router as admin_router, skills_router

# Initialize Firebase on startup
from firebase_admin_init import get_firebase_app

app = FastAPI(
    title="Smart Resource Allocation API",
    description="AI-powered platform for disaster response volunteer coordination and NGO resource management",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup():
    try:
        get_firebase_app()
    except Exception as e:
        print(f"Warning: Firebase init failed: {e}")
    create_tables()

# Mount routers
app.include_router(auth.router)
app.include_router(users.router)
app.include_router(tasks.router)
app.include_router(assignments.router)
app.include_router(matching.router)
app.include_router(crisis.router)
app.include_router(survey.router)
app.include_router(analytics.router)
app.include_router(notifications.router)
app.include_router(admin_router)
app.include_router(skills_router)

@app.get("/")
async def root():
    return {"message": "Smart Resource Allocation API is running", "docs": "/docs"}

@app.get("/health")
async def health():
    return {"status": "healthy"}
