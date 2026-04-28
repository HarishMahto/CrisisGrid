from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Enum as SAEnum, Text, Boolean
from sqlalchemy.orm import relationship
from database import Base
from datetime import datetime
import enum

class TaskPriority(str, enum.Enum):
    low = "low"
    medium = "medium"
    high = "high"
    emergency = "emergency"

class TaskStatus(str, enum.Enum):
    created = "created"
    assigned = "assigned"
    in_progress = "in_progress"
    completed = "completed"
    cancelled = "cancelled"

class TaskType(str, enum.Enum):
    standard = "standard"
    micro = "micro"

class Task(Base):
    __tablename__ = "tasks"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    ngo_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    required_skill_id = Column(Integer, ForeignKey("skills.id"), nullable=True)
    additional_skills = Column(Text, nullable=True)  # JSON array string
    priority = Column(SAEnum(TaskPriority), nullable=False, default=TaskPriority.medium)
    status = Column(SAEnum(TaskStatus), nullable=False, default=TaskStatus.created)
    task_type = Column(SAEnum(TaskType), nullable=False, default=TaskType.standard)
    duration_minutes = Column(Integer, nullable=True)
    assigned_volunteer_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    location_name = Column(String(255), nullable=True)
    max_volunteers = Column(Integer, default=1)
    start_time = Column(DateTime, nullable=True)
    deadline = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    ai_match_score = Column(Float, nullable=True)
    impact_points = Column(Integer, default=10)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    ngo = relationship("User", foreign_keys=[ngo_id], back_populates="created_tasks")
    assigned_volunteer = relationship("User", foreign_keys=[assigned_volunteer_id])
    required_skill_obj = relationship("Skill", back_populates="tasks")
    assignments = relationship("Assignment", back_populates="task", cascade="all, delete-orphan")
