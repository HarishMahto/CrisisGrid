from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Enum as SAEnum, Text
from sqlalchemy.orm import relationship
from database import Base
from datetime import datetime
import enum

class SurveyStatus(str, enum.Enum):
    pending = "pending"
    processing = "processing"
    completed = "completed"
    failed = "failed"

class Survey(Base):
    __tablename__ = "surveys"

    id = Column(Integer, primary_key=True, index=True)
    ngo_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), nullable=True)
    image_url = Column(Text, nullable=True)
    ocr_raw_text = Column(Text, nullable=True)
    clusters = Column(Text, nullable=True)  # JSON: {water:%, healthcare:%, ...}
    location = Column(String(255), nullable=True)
    status = Column(SAEnum(SurveyStatus), default=SurveyStatus.pending)
    uploaded_at = Column(DateTime, default=datetime.utcnow)
    processed_at = Column(DateTime, nullable=True)

    ngo = relationship("User", back_populates="surveys")
