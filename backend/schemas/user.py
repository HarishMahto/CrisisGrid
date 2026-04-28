from pydantic import BaseModel, EmailStr, Field
from typing import Optional, List
from datetime import datetime
from enum import Enum

class UserRole(str, Enum):
    volunteer = "volunteer"
    ngo = "ngo"
    admin = "admin"

class UserCreate(BaseModel):
    firebase_uid: str
    email: EmailStr
    full_name: str
    role: UserRole = UserRole.volunteer
    phone: Optional[str] = None

class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    bio: Optional[str] = None
    phone: Optional[str] = None
    profile_photo_url: Optional[str] = None
    city: Optional[str] = None
    country: Optional[str] = None
    fcm_token: Optional[str] = None

class UserLocationUpdate(BaseModel):
    latitude: float
    longitude: float
    city: Optional[str] = None

class UserAvailabilityUpdate(BaseModel):
    is_available: bool

class UserSkillAdd(BaseModel):
    skill_id: int
    proficiency_level: str = "intermediate"
    years_experience: int = 0

class UserOut(BaseModel):
    id: int
    firebase_uid: str
    email: str
    full_name: str
    role: UserRole
    phone: Optional[str]
    profile_photo_url: Optional[str]
    bio: Optional[str]
    latitude: Optional[float]
    longitude: Optional[float]
    city: Optional[str]
    country: Optional[str]
    is_available: bool
    is_verified: bool
    rating: float
    total_tasks_completed: int
    impact_points: int
    created_at: datetime

    class Config:
        from_attributes = True

class UserStatsOut(BaseModel):
    total_tasks_completed: int
    rating: float
    impact_points: int
    skills_count: int
    assignments_completed: int
