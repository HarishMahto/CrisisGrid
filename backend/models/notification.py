from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, Enum as SAEnum, Text
from sqlalchemy.orm import relationship
from database import Base
from datetime import datetime
import enum

class NotificationType(str, enum.Enum):
    task_assigned = "task_assigned"
    task_update = "task_update"
    crisis_alert = "crisis_alert"
    system = "system"
    match_suggestion = "match_suggestion"

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), nullable=False)
    body = Column(Text, nullable=False)
    type = Column(SAEnum(NotificationType), default=NotificationType.system)
    related_id = Column(Integer, nullable=True)
    is_read = Column(Boolean, default=False)
    sent_via_fcm = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    user = relationship("User", back_populates="notifications")
