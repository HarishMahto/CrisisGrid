from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Enum as SAEnum, Text
from sqlalchemy.orm import relationship
from database import Base
from datetime import datetime
import enum

class AssignmentType(str, enum.Enum):
    manual = "manual"
    ai_suggested = "ai_suggested"
    self_assigned = "self_assigned"

class AssignmentStatus(str, enum.Enum):
    pending = "pending"
    accepted = "accepted"
    rejected = "rejected"
    completed = "completed"
    cancelled = "cancelled"

class Assignment(Base):
    __tablename__ = "assignments"

    id = Column(Integer, primary_key=True, index=True)
    task_id = Column(Integer, ForeignKey("tasks.id", ondelete="CASCADE"), nullable=False)
    volunteer_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    assigned_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    assignment_type = Column(SAEnum(AssignmentType), default=AssignmentType.manual)
    skill_match_score = Column(Float, nullable=True)
    distance_km = Column(Float, nullable=True)
    status = Column(SAEnum(AssignmentStatus), default=AssignmentStatus.pending)
    volunteer_rating = Column(Integer, nullable=True)  # 1-5
    ngo_feedback = Column(Text, nullable=True)
    volunteer_notes = Column(Text, nullable=True)
    assigned_at = Column(DateTime, default=datetime.utcnow)
    accepted_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)

    task = relationship("Task", back_populates="assignments")
    volunteer = relationship("User", foreign_keys=[volunteer_id], back_populates="assignments")
    assigner = relationship("User", foreign_keys=[assigned_by])
