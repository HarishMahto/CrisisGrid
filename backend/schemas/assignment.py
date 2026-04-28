from pydantic import BaseModel
from typing import Optional
from datetime import datetime
from enum import Enum

class AssignmentType(str, Enum):
    manual = "manual"
    ai_suggested = "ai_suggested"
    self_assigned = "self_assigned"

class AssignmentStatus(str, Enum):
    pending = "pending"
    accepted = "accepted"
    rejected = "rejected"
    completed = "completed"
    cancelled = "cancelled"

class AssignmentCreate(BaseModel):
    task_id: int
    volunteer_id: int
    assignment_type: AssignmentType = AssignmentType.manual

class AssignmentSelf(BaseModel):
    task_id: int

class AssignmentRate(BaseModel):
    volunteer_rating: int  # 1-5
    ngo_feedback: Optional[str] = None

class AssignmentOut(BaseModel):
    id: int
    task_id: int
    volunteer_id: int
    assigned_by: Optional[int]
    assignment_type: AssignmentType
    skill_match_score: Optional[float]
    distance_km: Optional[float]
    status: AssignmentStatus
    volunteer_rating: Optional[int]
    ngo_feedback: Optional[str]
    volunteer_notes: Optional[str]
    assigned_at: datetime
    accepted_at: Optional[datetime]
    completed_at: Optional[datetime]

    class Config:
        from_attributes = True
