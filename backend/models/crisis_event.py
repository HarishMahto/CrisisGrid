from sqlalchemy import Column, Integer, String, Float, DateTime, Boolean, ForeignKey, Enum as SAEnum, Text
from sqlalchemy.orm import relationship
from database import Base
from datetime import datetime
import enum

class CrisisType(str, enum.Enum):
    flood = "flood"
    earthquake = "earthquake"
    fire = "fire"
    shortage = "shortage"
    health = "health"
    other = "other"

class CrisisSeverity(str, enum.Enum):
    low = "low"
    medium = "medium"
    high = "high"
    critical = "critical"

class CrisisEvent(Base):
    __tablename__ = "crisis_events"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    crisis_type = Column(SAEnum(CrisisType), default=CrisisType.other)
    severity = Column(SAEnum(CrisisSeverity), default=CrisisSeverity.medium)
    latitude = Column(Float, nullable=False)
    longitude = Column(Float, nullable=False)
    radius_km = Column(Float, default=5.0)
    source = Column(String(100), default="manual")
    source_url = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True)
    detected_at = Column(DateTime, default=datetime.utcnow)
    resolved_at = Column(DateTime, nullable=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)

    creator = relationship("User", foreign_keys=[created_by])
