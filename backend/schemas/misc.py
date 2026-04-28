from pydantic import BaseModel
from typing import Optional, List
from datetime import date, datetime

class SkillCreate(BaseModel):
    name: str
    category: Optional[str] = None
    description: Optional[str] = None

class SkillOut(BaseModel):
    id: int
    name: str
    category: Optional[str]
    description: Optional[str]

    class Config:
        from_attributes = True

class NotificationOut(BaseModel):
    id: int
    user_id: int
    title: str
    body: str
    type: str
    related_id: Optional[int]
    is_read: bool
    sent_via_fcm: bool
    created_at: datetime

    class Config:
        from_attributes = True

class ResourceHistoryCreate(BaseModel):
    resource_type: str
    quantity: float
    unit: str
    region: str
    recorded_date: date
    source: Optional[str] = None

class ResourceHistoryOut(BaseModel):
    id: int
    resource_type: str
    quantity: float
    unit: str
    region: str
    recorded_date: date
    source: Optional[str]
    ngo_id: Optional[int]

    class Config:
        from_attributes = True

class PredictionOut(BaseModel):
    id: int
    resource_type: str
    region: str
    forecast_date: date
    predicted_value: float
    confidence_lower: Optional[float]
    confidence_upper: Optional[float]
    generated_at: datetime

    class Config:
        from_attributes = True

class MatchSuggestionRequest(BaseModel):
    task_id: int

class MatchResult(BaseModel):
    volunteer_id: int
    full_name: str
    skill_score: float
    distance_km: Optional[float]
    rating: float
    total_score: float
    explanation: Optional[str] = None  # Gemini-generated match reason

class SendNotificationRequest(BaseModel):
    user_id: int
    title: str
    body: str
    type: Optional[str] = "system"
    related_id: Optional[int] = None
