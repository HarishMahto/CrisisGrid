from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from enum import Enum

class TaskPriority(str, Enum):
    low = "low"
    medium = "medium"
    high = "high"
    emergency = "emergency"

class TaskStatus(str, Enum):
    created = "created"
    assigned = "assigned"
    in_progress = "in_progress"
    completed = "completed"
    cancelled = "cancelled"

class TaskType(str, Enum):
    standard = "standard"
    micro = "micro"

class TaskCreate(BaseModel):
    title: str
    description: str
    required_skill_id: Optional[int] = None
    additional_skills: Optional[str] = None
    priority: TaskPriority = TaskPriority.medium
    task_type: TaskType = TaskType.standard
    duration_minutes: Optional[int] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    location_name: Optional[str] = None
    max_volunteers: int = 1
    start_time: Optional[datetime] = None
    deadline: Optional[datetime] = None
    impact_points: int = 10

class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[TaskPriority] = None
    deadline: Optional[datetime] = None
    location_name: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None

class TaskStatusUpdate(BaseModel):
    status: TaskStatus

class TaskOut(BaseModel):
    id: int
    title: str
    description: str
    ngo_id: int
    required_skill_id: Optional[int]
    additional_skills: Optional[str]
    priority: TaskPriority
    status: TaskStatus
    task_type: TaskType
    duration_minutes: Optional[int]
    assigned_volunteer_id: Optional[int]
    latitude: Optional[float]
    longitude: Optional[float]
    location_name: Optional[str]
    max_volunteers: int
    start_time: Optional[datetime]
    deadline: Optional[datetime]
    completed_at: Optional[datetime]
    ai_match_score: Optional[float]
    impact_points: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
